// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {ITapeOutFactory} from "../src/interfaces/ITapeOut.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {RecordRace} from "../src/RecordRace.sol";

/// A processor whose circuits are XOR (kind 0) or wrong (kind 1), with any gate count. Offline, so fuzzing is deep.
contract ToyCpu {
    struct C { address owner; uint32 gates; bool wrong; }
    C[] public cs;
    function make(uint32 gates, bool wrong) external returns (uint256 id) { cs.push(C(msg.sender, gates, wrong)); return cs.length - 1; }
    function isCPU(address a) external view returns (bool) { return a == address(this); }
    function ownerOf(uint256 i) external view returns (address) { return cs[i].owner; }
    function netlist(uint256 i) external view returns (bytes memory) { return new bytes(uint256(cs[i].gates) * 7); }
    function circuitInfo(uint256 i) external view returns (uint32, uint32, uint32, uint32) { return (2, 1, 0, cs[i].gates); }
    function eval(uint256 i, bytes calldata x) external view returns (bytes memory) {
        uint8 v = uint8(x[0]);
        return abi.encodePacked(uint8(((v & 1) ^ (v >> 1)) ^ (cs[i].wrong && v == 3 ? 1 : 0)));
    }
}

contract Usd {
    mapping(address => uint256) public balanceOf;
    mapping(address => bool) public blocked;
    function mint(address a, uint256 v) external { balanceOf[a] += v; }
    function block_(address a, bool b) external { blocked[a] = b; }
    function transfer(address t, uint256 v) external returns (bool) { require(!blocked[t]); balanceOf[msg.sender] -= v; balanceOf[t] += v; return true; }
    function transferFrom(address f, address t, uint256 v) external returns (bool) { balanceOf[f] -= v; balanceOf[t] += v; return true; }
}

contract Handler is Test {
    BountyBoard public board;
    RecordRace public race;
    ToyCpu public cpu;
    Usd public usd;
    address[4] public who = [address(0x1001), address(0x1002), address(0x1003), address(0x1004)];
    mapping(bytes32 => uint256) circuitOf;
    uint256 public payouts;
    uint256 public solvedRaces;

    constructor() {
        cpu = new ToyCpu();
        usd = new Usd();
        board = new BountyBoard(ITapeOutFactory(address(cpu)), address(cpu), address(0x7EA5), 3);
        race = new RecordRace(ITapeOutFactory(address(cpu)), address(cpu), address(0x7EA5), 3);
        board.setTokenAllowed(address(usd), true);
        race.setTokenAllowed(address(usd), true);
    }

    function _p(uint256 s, bool token, uint96 reward, address to) internal returns (uint256 v) {
        v = 3 + (token ? 0 : reward);
        address a = who[s % 4];
        vm.deal(a, v);
        if (token) usd.mint(a, reward);
        to;
        vm.prank(a);
    }

    function newRace(uint256 s, bool token, uint96 reward, uint32 start, uint32 target) external {
        if (race.raceCount() >= 6) return;
        reward = uint96(bound(reward, 1, 1e27));
        target = uint32(bound(target, 1, 40));
        start = uint32(bound(start, target + 1, 120));
        uint256 v = _p(s, token, reward, address(race));
        race.createRace{value: v}(RecordRace.Params(token ? address(usd) : address(0), reward, 2, 1, start, target, 5 minutes, ""), hex"00010100");
    }

    function newBounty(uint256 s, bool token, uint96 reward, bool best) external {
        if (board.bountyCount() >= 6) return;
        reward = uint96(bound(reward, 1, 1e27));
        uint256 v = _p(s, token, reward, address(board));
        board.createBounty{value: v}(BountyBoard.BountyParams(token ? address(usd) : address(0), reward, 2, 1, best ? BountyBoard.Win.BEST_GATES : BountyBoard.Win.FIRST_VALID, 0, 1 hours, uint64(block.timestamp + 1 days), ""), hex"00010100");
    }

    function enterRace(uint256 s, uint256 r, uint32 gates, bool wrong) external {
        if (race.raceCount() == 0) return;
        r %= race.raceCount();
        address a = who[s % 4];
        gates = uint32(bound(gates, 0, 11)) * 10; // few sizes, so equal-sized entries are often pending together
        bytes32 h = race.commitHashOf(r, a, keccak256(new bytes(uint256(gates) * 7)), "s");
        vm.startPrank(a);
        uint256 cid = cpu.make(gates, wrong && s % 3 == 0);
        try race.commit(r, h) returns (uint256 e) { circuitOf[keccak256(abi.encode(1, r, e))] = cid; } catch {}
        vm.stopPrank();
    }

    function finishRace(uint256 r, uint256 e, uint32 chunk) external {
        if (race.raceCount() == 0) return;
        r %= race.raceCount();
        uint256 n = race.entryCount(r);
        if (n == 0) return;
        e %= n;
        bool was = race.getRace(r).solved;
        vm.prank(race.getEntry(r, e).solver);
        try race.reveal(r, e, address(cpu), circuitOf[keccak256(abi.encode(1, r, e))], "s") {} catch {}
        for (uint256 k; k < uint256(chunk) % 5; k++) { try race.verifyChunk(r, e, uint32(bound(chunk, 1, 4))) { payouts++; } catch {} }
        if (!was && race.getRace(r).solved) solvedRaces++;
    }

    function relax(uint256 r, uint32 t, bool apply_) external {
        if (race.raceCount() == 0) return;
        r %= race.raceCount();
        if (apply_) { try race.applyRelax(r) {} catch {} }
        else { vm.prank(race.getRace(r).poster); try race.announceRelax(r, uint32(bound(t, 1, 110))) {} catch {} }
    }

    function enterBounty(uint256 s, uint256 b, uint32 gates, bool wrong) external {
        if (board.bountyCount() == 0) return;
        b %= board.bountyCount();
        address a = who[s % 4];
        gates = uint32(bound(gates, 0, 60));
        bytes32 h = keccak256(abi.encode(b, a, keccak256(new bytes(uint256(gates) * 7)), bytes32("s")));
        vm.startPrank(a);
        uint256 cid = cpu.make(gates, wrong);
        try board.commit(b, h) returns (uint256 i) { circuitOf[keccak256(abi.encode(2, b, i))] = cid; } catch {}
        vm.stopPrank();
    }

    function finishBounty(uint256 b, uint256 i) external {
        if (board.bountyCount() == 0) return;
        b %= board.bountyCount();
        uint256 n = board.submissionCount(b);
        if (n == 0) return;
        i %= n;
        vm.prank(board.getSubmission(b, i).solver);
        try board.reveal(b, i, address(cpu), circuitOf[keccak256(abi.encode(2, b, i))], "s") {} catch {}
        try board.verifyChunk(b, i, 4) {} catch {}
    }

    function settle(uint256 b, bool cancel) external {
        if (board.bountyCount() == 0) return;
        b %= board.bountyCount();
        if (cancel) { vm.prank(board.getBounty(b).requester); try board.cancel(b) {} catch {} }
        else { try board.finalize(b) {} catch {} }
    }

    function misc(uint256 s, bool b, uint16 fee) external {
        usd.block_(who[s % 4], b);
        vm.prank(board.owner());
        board.setFeeBps(uint16(bound(fee, 0, 1000)));
        vm.prank(race.owner());
        race.setFeeBps(uint16(bound(fee, 0, 1000)));
        vm.prank(who[s % 4]);
        try race.claim(address(usd)) {} catch {}
        if (s % 5 == 0) { try race.withdrawFees(address(usd)) {} catch {} try board.withdrawFees(address(0)) {} catch {} }
    }

    function warp(uint32 t) external { vm.warp(block.timestamp + bound(t, 1 minutes, 12 hours)); }
}

contract SolvencyInvariant is Test {
    Handler h;

    function setUp() public {
        h = new Handler();
        targetContract(address(h));
    }

    function _claims(address c, address t) internal view returns (uint256 s) {
        for (uint256 i; i < 4; i++) s += RecordRace(c).claimable(h.who(i), t);
        s += RecordRace(c).feesAccrued(t);
    }

    /// Escrow equals exactly what is owed: not a unit short, not a unit stranded.
    /// forge-config: default.invariant.runs = 300
    /// forge-config: default.invariant.depth = 120
    function invariant_escrowEqualsLiabilities() public view {
        RecordRace r = h.race();
        BountyBoard b = h.board();
        address usd = address(h.usd());
        uint256 rOkb = _claims(address(r), address(0));
        uint256 rUsd = _claims(address(r), usd);
        for (uint256 i; i < r.raceCount(); i++) {
            RecordRace.Race memory x = r.getRace(i);
            assertLe(x.paidOut, x.reward);
            if (x.solved) assertEq(x.paidOut, x.reward, "solved race must pay out in full");
            if (x.token == usd) rUsd += x.reward - x.paidOut;
            else rOkb += x.reward - x.paidOut;
        }
        uint256 bOkb = _claims(address(b), address(0));
        uint256 bUsd = _claims(address(b), usd);
        for (uint256 i; i < b.bountyCount(); i++) {
            BountyBoard.Bounty memory x = b.getBounty(i);
            if (!x.settled) { if (x.token == usd) bUsd += x.reward; else bOkb += x.reward; }
        }
        assertEq(address(r).balance, rOkb, "race OKB");
        assertEq(h.usd().balanceOf(address(r)), rUsd, "race token");
        assertEq(address(b).balance, bOkb, "board OKB");
        assertEq(h.usd().balanceOf(address(b)), bUsd, "board token");
    }

    /// Records only ever shrink, and each names a correct circuit.
    /// forge-config: default.invariant.runs = 100
    /// forge-config: default.invariant.depth = 120
    function invariant_recordsShrinkAndAreCorrect() public view {
        RecordRace r = h.race();
        for (uint256 i; i < r.raceCount(); i++) {
            RecordRace.Record[] memory recs = r.getRecords(i);
            uint32 prev = r.getRace(i).startGates;
            for (uint256 k; k < recs.length; k++) {
                assertEq(recs[k].previous, prev);
                assertLt(recs[k].gates, prev);
                (,, bool wrong) = h.cpu().cs(recs[k].circuitId);
                assertFalse(wrong, "a wrong circuit was paid");
                prev = recs[k].gates;
            }
            assertEq(r.getRace(i).record, prev);
        }
    }

    /// Guards against a vacuous suite: the handler must actually reach payouts and solved races.
    function afterInvariant() public {
        vm.writeLine("cache/invariant-reach.txt", string.concat(vm.toString(h.payouts()), " ", vm.toString(h.solvedRaces())));
    }
}
