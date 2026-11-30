// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BountyBoardForkTest, MockUSD, IERC20} from "./BountyBoard.fork.t.sol";
import {RecordRace} from "../src/RecordRace.sol";
import {BoardBase} from "../src/BoardBase.sol";
import {NetlistBuilder} from "./utils/Netlist.sol";

contract RaceHarness is RecordRace {
    constructor(address cpu, address t) RecordRace(FACT, cpu, t, 0) {}

    function total(uint96 pool, uint32 ref, uint32 target, uint32[] memory steps) external returns (uint256 sum, uint256[] memory each) {
        Race storage r = _races.push();
        (r.pool, r.ref, r.target) = (pool, ref, target);
        each = new uint256[](steps.length);
        uint32 prev = ref;
        for (uint256 i; i < steps.length; i++) {
            each[i] = _cumulative(r, steps[i]) - _cumulative(r, prev);
            sum += each[i];
            prev = steps[i];
        }
    }
}

import {ITapeOutFactory} from "../src/interfaces/ITapeOut.sol";
ITapeOutFactory constant FACT = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);

contract RecordRaceForkTest is BountyBoardForkTest {
    using NetlistBuilder for NetlistBuilder.B;

    RecordRace race;

    function _deployRace() internal returns (RecordRace) {
        return new RecordRace(FACTORY, address(circ), treasury, 0);
    }

    function _xor(uint256 pairs) internal pure returns (bytes memory) {
        NetlistBuilder.B memory b = NetlistBuilder.create(2);
        uint24 s = b.xor(2, 3);
        for (uint256 i; i < pairs; i++) s = b.not_(b.not_(s));
        return b.nl;
    }

    function _params(address token, uint96 reward, uint32 start, uint32 target) internal pure returns (RecordRace.Params memory) {
        return RecordRace.Params(token, reward, 2, 1, start, target, 10 minutes, "");
    }

    function _new(uint32 start, uint32 target) internal returns (uint256) {
        race = _deployRace();
        vm.prank(requester);
        return race.createRace{value: 1 ether}(_params(address(0), 1 ether, start, target), _xorTable());
    }

    function _commitR(uint256 id, address who, bytes memory nl) internal returns (uint256 e) {
        bytes32 h = race.commitHashOf(id, who, keccak256(nl), "s");
        vm.prank(who);
        e = race.commit(id, h);
    }

    function _revealR(uint256 id, uint256 e, address who, bytes memory nl) internal {
        uint256 cid = _tapeout(who, nl, 2, 1);
        vm.prank(who);
        race.reveal(id, e, address(circ), cid, "s");
    }

    function test_race_paysEachRecordAndSumsExactly() public {
        uint256 id = _new(20, 4);
        uint256 a0 = alice.balance;
        uint256 a = _commitR(id, alice, _xor(4)); // 12 gates
        uint256 b = _commitR(id, bob, _xor(0)); // 4 gates
        skip(10 minutes);
        uint256 q = race.quote(id, 12);
        _revealR(id, a, alice, _xor(4));
        race.verifyChunk(id, a, 3);
        assertEq(race.getRace(id).record, 20, "not paid before the last case");
        race.verifyChunk(id, a, 3);
        assertEq(race.getRecords(id)[0].paid, q);
        assertEq(alice.balance - a0, q - circ.TAPEOUT_FEE());

        _revealR(id, b, bob, _xor(0));
        race.verifyChunk(id, b, 4);
        RecordRace.Race memory r = race.getRace(id);
        assertTrue(r.solved);
        assertEq(r.paidOut, 1 ether);
        RecordRace.Record[] memory recs = race.getRecords(id);
        assertTrue(recs[1].finisher);
        assertEq(uint256(recs[0].paid) + recs[1].paid + race.feesAccrued(address(0)), 1 ether);
        assertEq(address(race).balance, race.feesAccrued(address(0)), "only fees remain");
        vm.expectRevert(RecordRace.AlreadySolved.selector);
        race.commit(id, "x");
    }

    function test_race_copierIsTooLate() public {
        uint256 id = _new(20, 4);
        bytes memory nl = _xor(0);
        uint256 a = _commitR(id, alice, nl);
        skip(10 minutes);
        uint256 aId = _tapeout(alice, nl, 2, 1);
        uint256 b = _commitR(id, bob, nl); // copied as soon as it is public
        uint256 bId = _tapeout(bob, nl, 2, 1);
        vm.prank(bob);
        vm.expectRevert(RecordRace.CommitTooFresh.selector);
        race.reveal(id, b, address(circ), bId, "s");
        vm.prank(alice);
        race.reveal(id, a, address(circ), aId, "s");
        race.verifyChunk(id, a, 4);
        assertEq(race.getRecords(id)[0].solver, alice);
    }

    function test_race_rejectsNonImprovementAndMarksStale() public {
        uint256 id = _new(20, 2);
        uint256 a = _commitR(id, alice, _xor(0));
        uint256 b = _commitR(id, bob, _xor(1));
        uint256 c = _commitR(id, bob, _xor(8)); // 20 gates = the record
        skip(10 minutes);
        uint256 cid = _tapeout(bob, _xor(8), 2, 1);
        vm.prank(bob);
        vm.expectRevert(RecordRace.NotAnImprovement.selector);
        race.reveal(id, c, address(circ), cid, "s");
        _revealR(id, b, bob, _xor(1));
        _revealR(id, a, alice, _xor(0));
        race.verifyChunk(id, a, 4);
        assertEq(uint8(race.verifyChunk(id, b, 4)), uint8(RecordRace.Status.STALE));
        assertEq(race.getRecords(id).length, 1);
    }

    function test_race_equalSizedPendingEntryIsStaleAndUnpaid() public {
        uint256 id = _new(20, 2);
        uint256 a = _commitR(id, alice, _xor(1));
        uint256 b = _commitR(id, bob, _xor(1));
        skip(10 minutes);
        _revealR(id, a, alice, _xor(1));
        _revealR(id, b, bob, _xor(1));
        race.verifyChunk(id, a, 4);
        uint256 before = bob.balance;
        assertEq(uint8(race.verifyChunk(id, b, 4)), uint8(RecordRace.Status.STALE));
        assertEq(race.getRecords(id).length, 1);
        assertEq(bob.balance, before);
    }

    function test_race_wrongCircuitEarnsNothing() public {
        uint256 id = _new(20, 2);
        bytes memory nl = abi.encodePacked(uint8(0), uint24(2), uint24(3));
        uint256 a = _commitR(id, alice, nl);
        skip(10 minutes);
        _revealR(id, a, alice, nl);
        assertEq(uint8(race.verifyChunk(id, a, 4)), uint8(RecordRace.Status.INVALID));
        assertEq(address(race).balance, 1 ether);
    }

    function test_race_lowGasNeverInvalidates() public {
        uint256 id = _new(900, 4);
        bytes memory nl = _xor(400);
        uint256 a = _commitR(id, alice, nl);
        skip(10 minutes);
        _revealR(id, a, alice, nl);
        for (uint256 g = 100_000; g < 2_600_000; g += 100_000) {
            uint256 snap = vm.snapshotState();
            (bool ok,) = address(race).call{gas: g}(abi.encodeCall(race.verifyChunk, (id, a, uint32(1))));
            ok;
            assertTrue(race.getEntries(id)[a].status != RecordRace.Status.INVALID);
            vm.revertToState(snap);
        }
    }

    function test_race_relaxKeepsEveryTokenAccountedFor() public {
        uint256 id = _new(20, 2);
        vm.expectRevert(RecordRace.NotPoster.selector);
        race.announceRelax(id, 4);
        uint256 a = _commitR(id, alice, _xor(4));
        uint256 b = _commitR(id, bob, _xor(0));
        skip(10 minutes);
        _revealR(id, a, alice, _xor(4));
        race.verifyChunk(id, a, 4);
        vm.startPrank(requester);
        vm.expectRevert(BoardBase.BadParams.selector);
        race.announceRelax(id, 12); // not below the record
        vm.expectRevert(BoardBase.BadParams.selector);
        race.announceRelax(id, 1); // harder
        race.announceRelax(id, 4);
        vm.stopPrank();
        vm.expectRevert(RecordRace.TooEarly.selector);
        race.applyRelax(id);
        skip(1 days);
        race.applyRelax(id);
        _revealR(id, b, bob, _xor(0));
        race.verifyChunk(id, b, 4);
        assertTrue(race.getRace(id).solved);
        assertEq(race.getRace(id).paidOut, 1 ether);
        assertEq(address(race).balance, race.feesAccrued(address(0)));
    }

    function test_race_bemReward() public {
        race = _deployRace();
        race.setTokenAllowed(address(BEM), true);
        vm.startPrank(requester);
        BEM.approve(address(race), 100e8);
        uint256 id = race.createRace(_params(address(BEM), 100e8, 20, 4), _xorTable());
        vm.stopPrank();
        assertEq(BEM.balanceOf(address(race)), 100e8, "BEM must not be fee-on-transfer");
        uint256 a = _commitR(id, alice, _xor(0));
        skip(10 minutes);
        _revealR(id, a, alice, _xor(0));
        uint256 before = BEM.balanceOf(alice);
        race.verifyChunk(id, a, 4);
        assertEq(BEM.balanceOf(alice) - before, 95e8);
    }

    function test_race_badParams() public {
        race = _deployRace();
        vm.startPrank(requester);
        vm.expectRevert(BoardBase.BadParams.selector);
        race.createRace{value: 1 ether}(_params(address(0), 1 ether, 4, 4), _xorTable());
        vm.expectRevert(BoardBase.BadParams.selector);
        race.createRace{value: 1 ether}(_params(address(0), 1 ether, 4, 0), _xorTable());
        vm.expectRevert(BoardBase.TokenNotAllowed.selector);
        race.createRace(_params(address(0xbeef), 1 ether, 5, 4), _xorTable());
        vm.stopPrank();
    }

    /// Any path from ref to target pays exactly the pool, and the worked example has the expected shape.
    function test_race_payoutExample() public {
        RaceHarness h = new RaceHarness(address(circ), treasury);
        uint32[] memory s = new uint32[](4);
        (s[0], s[1], s[2], s[3]) = (150, 60, 41, 39);
        (uint256 sum, uint256[] memory e) = h.total(100e8, 258, 40, s);
        assertEq(sum, 100e8);
        assertApproxEqAbs(e[0], 13.21e8, 0.01e8);
        assertApproxEqAbs(e[1], 47.34e8, 0.01e8);
        assertApproxEqAbs(e[2], 36.56e8, 0.01e8);
        assertApproxEqAbs(e[3], 2.89e8, 0.01e8);
    }

    function testFuzz_race_pathIndependent(uint96 pool, uint32 ref, uint32 target, uint32 mid) public {
        target = uint32(bound(target, 1, 1e6));
        ref = uint32(bound(ref, uint256(target) + 2, 2e6));
        mid = uint32(bound(mid, uint256(target) + 1, uint256(ref) - 1));
        uint32[] memory s = new uint32[](2);
        (s[0], s[1]) = (mid, target);
        (uint256 sum,) = new RaceHarness(address(circ), treasury).total(pool, ref, target, s);
        assertEq(sum, pool);
    }
}
