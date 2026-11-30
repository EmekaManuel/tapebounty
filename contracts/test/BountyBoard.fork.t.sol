// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console2} from "forge-std/Test.sol";
import {ITapeOutFactory, ITapeOutTransistors, ITapeOutCircuits} from "../src/interfaces/ITapeOut.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {BoardBase} from "../src/BoardBase.sol";
import {Netlist, NetlistBuilder} from "./utils/Netlist.sol";

interface IERC20 {
    function approve(address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

contract MockUSD {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 a) external { balanceOf[to] += a; }
    function approve(address s, uint256 a) external returns (bool) { allowance[msg.sender][s] = a; return true; }
    function transfer(address to, uint256 a) external returns (bool) {
        balanceOf[msg.sender] -= a; balanceOf[to] += a; return true;
    }
    function transferFrom(address f, address to, uint256 a) external returns (bool) {
        allowance[f][msg.sender] -= a; balanceOf[f] -= a; balanceOf[to] += a; return true;
    }
}

contract BountyBoardForkTest is Test {
    using NetlistBuilder for NetlistBuilder.B;

    ITapeOutFactory constant FACTORY = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);
    IERC20 constant BEM = IERC20(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);
    uint256 constant FORK_BLOCK = 77206000;

    BountyBoard board;
    ITapeOutTransistors tr;
    ITapeOutCircuits circ;

    address requester = makeAddr("requester");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address treasury = makeAddr("treasury");

    uint256 constant POSTING_FEE = 0.001 ether;

    function setUp() public {
        vm.createSelectFork("xlayer", FORK_BLOCK);
        address cpuOwner = makeAddr("cpuOwner");
        deal(address(BEM), cpuOwner, 10e8);
        vm.startPrank(cpuOwner);
        BEM.approve(address(FACTORY), type(uint256).max);
        (address t, address c) = FACTORY.createCPU("TapeBounty CPU", "TBNTY", "bounty solutions", 10_000_000, 1e4);
        vm.stopPrank();
        tr = ITapeOutTransistors(t);
        circ = ITapeOutCircuits(c);

        board = new BountyBoard(FACTORY, address(circ), treasury, POSTING_FEE);

        address[3] memory users = [requester, alice, bob];
        for (uint256 i = 0; i < 3; i++) {
            vm.deal(users[i], 100 ether);
            deal(address(BEM), users[i], 1_000e8);
            vm.prank(users[i]);
            BEM.approve(t, type(uint256).max);
        }
    }

    // ------------------------------------------------------------ helpers

    function _tapeout(address who, bytes memory nl, uint32 nIn, uint32 nOut) internal returns (uint256 id) {
        uint256 gates = nl.length / 7;
        vm.startPrank(who);
        tr.mint(0, gates);
        id = circ.tapeout{value: circ.TAPEOUT_FEE()}(nl, nIn, nOut);
        vm.stopPrank();
    }

    function _xorTable() internal pure returns (bytes memory) {
        return hex"00010100";
    }

    function _majTable() internal pure returns (bytes memory t) {
        t = new bytes(8);
        for (uint256 x = 0; x < 8; x++) {
            uint256 c = (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1);
            t[x] = c >= 2 ? bytes1(0x01) : bytes1(0x00);
        }
    }

    function _parity8Table() internal pure returns (bytes memory t) {
        t = new bytes(256);
        for (uint256 x = 0; x < 256; x++) {
            uint256 p;
            for (uint256 i = 0; i < 8; i++) p ^= (x >> i) & 1;
            t[x] = bytes1(uint8(p));
        }
    }

    /// 6-gate majority of 3
    function _maj6() internal pure returns (bytes memory) {
        NetlistBuilder.B memory b = NetlistBuilder.create(3);
        uint24 n1 = b.nand(2, 3);
        uint24 n2 = b.nand(3, 4);
        uint24 n3 = b.nand(2, 4);
        uint24 t = b.nand(n1, n2);
        uint24 nt = b.not_(t);
        b.nand(nt, n3);
        return b.nl;
    }

    /// 8-gate majority (two redundant inverters)
    function _maj8() internal pure returns (bytes memory) {
        NetlistBuilder.B memory b = NetlistBuilder.create(3);
        uint24 n1 = b.nand(2, 3);
        uint24 n2 = b.nand(3, 4);
        uint24 n3 = b.nand(2, 4);
        uint24 t = b.nand(n1, n2);
        uint24 nt = b.not_(t);
        uint24 m = b.nand(nt, n3);
        b.not_(b.not_(m));
        return b.nl;
    }

    function _parity8() internal pure returns (bytes memory) {
        NetlistBuilder.B memory b = NetlistBuilder.create(8);
        uint24 a = b.xor(2, 3);
        uint24 c = b.xor(4, 5);
        uint24 d = b.xor(6, 7);
        uint24 e = b.xor(8, 9);
        b.xor(b.xor(a, c), b.xor(d, e));
        return b.nl;
    }

    function _create(BountyBoard.Win win, uint8 nIn, uint8 nOut, bytes memory table, uint96 reward)
        internal
        returns (uint256)
    {
        BountyBoard.BountyParams memory p = BountyBoard.BountyParams({
            token: address(0),
            reward: reward,
            nIn: nIn,
            nOut: nOut,
            win: win,
            maxGates: 0,
            revealWindow: 1 hours,
            deadline: uint64(block.timestamp + 1 days),
            metadataURI: "ipfs://spec"
        });
        vm.prank(requester);
        return board.createBounty{value: reward + POSTING_FEE}(p, table);
    }

    function _commit(uint256 bountyId, address who, bytes memory nl, bytes32 salt) internal returns (uint256) {
        bytes32 h = keccak256(abi.encode(bountyId, who, keccak256(nl), salt));
        vm.prank(who);
        return board.commit(bountyId, h);
    }

    // ------------------------------------------------------------ tests

    function test_firstValid_happyPath_paysSolverMinusFee() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        bytes memory nl = Netlist.xor2();
        uint256 s = _commit(id, alice, nl, "salt");
        uint256 cid = _tapeout(alice, nl, 2, 1);
        vm.prank(alice);
        board.reveal(id, s, address(circ), cid, "salt");

        assertEq(uint8(board.verifyChunk(id, s, 100)), uint8(BountyBoard.SubStatus.VALID));
        assertEq(board.getBounty(id).best, 1);

        vm.expectRevert(BountyBoard.TooEarly.selector);
        board.finalize(id);

        vm.warp(block.timestamp + 2 hours + 1);
        uint256 before = alice.balance;
        board.finalize(id);
        assertEq(alice.balance - before, 0.95 ether);
        assertEq(board.feesAccrued(address(0)), 0.05 ether + POSTING_FEE);

        board.withdrawFees(address(0));
        assertEq(treasury.balance, 0.05 ether + POSTING_FEE);
    }

    function test_copyAttack_earlierCommitWins() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        bytes memory nl = Netlist.xor2();

        uint256 sa = _commit(id, alice, nl, "a");
        uint256 cid = _tapeout(alice, nl, 2, 1); // netlist now public

        // Bob copies the public netlist and commits after Alice
        uint256 sb = _commit(id, bob, circ.netlist(cid), "b");

        // Bob cannot reveal Alice's circuit
        vm.prank(bob);
        vm.expectRevert(BountyBoard.NotCircuitOwner.selector);
        board.reveal(id, sb, address(circ), cid, "b");

        // Bob tapes out his own copy and is faster to reveal and verify
        uint256 bobCid = _tapeout(bob, nl, 2, 1);
        vm.prank(bob);
        board.reveal(id, sb, address(circ), bobCid, "b");
        board.verifyChunk(id, sb, 4);
        assertEq(board.getBounty(id).best, sb + 1);

        // Alice reveals later and still takes the lead because she committed earlier
        vm.prank(alice);
        board.reveal(id, sa, address(circ), cid, "a");
        board.verifyChunk(id, sa, 4);
        assertEq(board.getBounty(id).best, sa + 1);

        vm.warp(block.timestamp + 3 hours);
        uint256 before = alice.balance;
        board.finalize(id);
        assertEq(alice.balance - before, 0.95 ether);
    }

    function test_wrongCircuit_marksInvalid_thenRefund() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        // AND instead of XOR: NAND(a,b) then NOT
        bytes memory nl = bytes.concat(Netlist.nand(2, 3), Netlist.nand(4, 4));
        uint256 s = _commit(id, alice, nl, "x");
        uint256 cid = _tapeout(alice, nl, 2, 1);
        vm.prank(alice);
        board.reveal(id, s, address(circ), cid, "x");
        assertEq(uint8(board.verifyChunk(id, s, 4)), uint8(BountyBoard.SubStatus.INVALID));
        assertEq(board.getSubmission(id, s).checkedUpTo, 1, "fails on row 1 (a=1,b=0)");

        vm.warp(block.timestamp + 1 days + 2 hours + 1);
        uint256 before = requester.balance;
        board.finalize(id);
        assertEq(requester.balance - before, 1 ether, "full refund, posting fee kept");
    }

    function test_bestGates_sealedUntilDeadline_lowestWins() public {
        uint256 id = _create(BountyBoard.Win.BEST_GATES, 3, 1, _majTable(), 1 ether);
        bytes memory big = _maj8();
        bytes memory small = _maj6();

        uint256 sa = _commit(id, alice, big, "a"); // earlier, but bigger
        uint256 sb = _commit(id, bob, small, "b");
        uint256 ca = _tapeout(alice, big, 3, 1);
        uint256 cb = _tapeout(bob, small, 3, 1);

        vm.prank(alice);
        vm.expectRevert(BountyBoard.RevealNotOpen.selector);
        board.reveal(id, sa, address(circ), ca, "a");

        vm.warp(block.timestamp + 1 days + 1);
        vm.prank(alice);
        board.reveal(id, sa, address(circ), ca, "a");
        vm.prank(bob);
        board.reveal(id, sb, address(circ), cb, "b");
        assertEq(board.getSubmission(id, sa).gateCount, 8);
        assertEq(board.getSubmission(id, sb).gateCount, 6);

        board.verifyChunk(id, sa, 8);
        board.verifyChunk(id, sb, 8);
        assertEq(board.getBounty(id).best, sb + 1);

        vm.expectRevert(BountyBoard.CommitClosed.selector);
        _commit(id, alice, small, "late");

        vm.warp(block.timestamp + 2 hours);
        uint256 before = bob.balance;
        board.finalize(id);
        assertEq(bob.balance - before, 0.95 ether);
    }

    function test_revealChecks() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        bytes memory nl = Netlist.xor2();
        uint256 s = _commit(id, alice, nl, "salt");
        uint256 cid = _tapeout(alice, nl, 2, 1);

        vm.startPrank(alice);
        vm.expectRevert(BountyBoard.CommitMismatch.selector);
        board.reveal(id, s, address(circ), cid, "wrong-salt");

        vm.expectRevert(BoardBase.NotCpu.selector);
        board.reveal(id, s, address(0xdead), cid, "salt");
        vm.stopPrank();

        // Same netlist taped out with the wrong output count
        uint256 s2 = _commit(id, alice, nl, "s2");
        uint256 cid2 = _tapeout(alice, nl, 2, 2);
        vm.prank(alice);
        vm.expectRevert(BountyBoard.ShapeMismatch.selector);
        board.reveal(id, s2, address(circ), cid2, "s2");

        vm.prank(bob);
        vm.expectRevert(BountyBoard.NotSolver.selector);
        board.reveal(id, s, address(circ), cid, "salt");

        // Reveal window expiry
        vm.warp(block.timestamp + 1 hours + 1);
        vm.prank(alice);
        vm.expectRevert(BountyBoard.RevealClosed.selector);
        board.reveal(id, s, address(circ), cid, "salt");
    }

    function test_statefulCircuitRejected() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        // LATCH(d=2) then NAND(latch, 3)
        bytes memory nl = abi.encodePacked(uint8(1), uint24(2), uint8(0), uint24(4), uint24(3));
        uint256 s = _commit(id, alice, nl, "l");
        vm.startPrank(alice);
        tr.mint(0, 1);
        tr.mint(1, 1);
        uint256 cid = circ.tapeout{value: circ.TAPEOUT_FEE()}(nl, 2, 1);
        vm.expectRevert(BountyBoard.Stateful.selector);
        board.reveal(id, s, address(circ), cid, "l");
        vm.stopPrank();
    }

    function test_maxGatesCap() public {
        BountyBoard.BountyParams memory p = BountyBoard.BountyParams({
            token: address(0), reward: 1 ether, nIn: 3, nOut: 1, win: BountyBoard.Win.FIRST_VALID,
            maxGates: 6, revealWindow: 1 hours, deadline: uint64(block.timestamp + 1 days), metadataURI: ""
        });
        vm.prank(requester);
        uint256 id = board.createBounty{value: 1 ether + POSTING_FEE}(p, _majTable());
        bytes memory big = _maj8();
        uint256 s = _commit(id, alice, big, "a");
        uint256 cid = _tapeout(alice, big, 3, 1);
        vm.prank(alice);
        vm.expectRevert(BountyBoard.TooManyGates.selector);
        board.reveal(id, s, address(circ), cid, "a");
    }

    function test_cancelOnlyWithoutCommits() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        uint256 before = requester.balance;
        vm.prank(requester);
        board.cancel(id);
        assertEq(requester.balance - before, 1 ether);

        uint256 id2 = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        _commit(id2, alice, Netlist.xor2(), "a");
        vm.prank(requester);
        vm.expectRevert(BountyBoard.HasCommits.selector);
        board.cancel(id2);
    }

    function test_badParams() public {
        BountyBoard.BountyParams memory p = BountyBoard.BountyParams({
            token: address(0), reward: 1 ether, nIn: 2, nOut: 1, win: BountyBoard.Win.FIRST_VALID,
            maxGates: 0, revealWindow: 1 hours, deadline: uint64(block.timestamp + 1 days), metadataURI: ""
        });
        vm.startPrank(requester);
        vm.expectRevert(BoardBase.BadParams.selector);
        board.createBounty{value: 1 ether + POSTING_FEE}(p, hex"000101"); // wrong table length

        vm.expectRevert(BoardBase.BadPayment.selector);
        board.createBounty{value: 1 ether}(p, _xorTable()); // missing posting fee

        p.nIn = 13;
        vm.expectRevert(BoardBase.BadParams.selector);
        board.createBounty{value: 1 ether + POSTING_FEE}(p, _xorTable());
        vm.stopPrank();
    }

    function test_erc20Reward() public {
        MockUSD usd = new MockUSD();
        usd.mint(requester, 100e6);
        board.setTokenAllowed(address(usd), true);

        BountyBoard.BountyParams memory p = BountyBoard.BountyParams({
            token: address(usd), reward: 50e6, nIn: 2, nOut: 1, win: BountyBoard.Win.FIRST_VALID,
            maxGates: 0, revealWindow: 1 hours, deadline: uint64(block.timestamp + 1 days), metadataURI: ""
        });
        vm.startPrank(requester);
        usd.approve(address(board), 50e6);
        uint256 id = board.createBounty{value: POSTING_FEE}(p, _xorTable());
        vm.stopPrank();

        bytes memory nl = Netlist.xor2();
        uint256 s = _commit(id, alice, nl, "a");
        uint256 cid = _tapeout(alice, nl, 2, 1);
        vm.prank(alice);
        board.reveal(id, s, address(circ), cid, "a");
        board.verifyChunk(id, s, 4);
        vm.warp(block.timestamp + 2 hours + 1);
        board.finalize(id);
        assertEq(usd.balanceOf(alice), 47.5e6);
        assertEq(board.feesAccrued(address(usd)), 2.5e6);
    }

    function test_parity8_chunkedVerification_gas() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 8, 1, _parity8Table(), 1 ether);
        bytes memory nl = _parity8();
        uint256 s = _commit(id, alice, nl, "p");
        uint256 cid = _tapeout(alice, nl, 8, 1);
        vm.prank(alice);
        board.reveal(id, s, address(circ), cid, "p");
        assertEq(board.getSubmission(id, s).gateCount, 28);

        uint256 g = gasleft();
        board.verifyChunk(id, s, 100);
        console2.log("parity8 (28 gates): 100 rows gas", g - gasleft());
        board.verifyChunk(id, s, 100);
        g = gasleft();
        BountyBoard.SubStatus st = board.verifyChunk(id, s, 100);
        console2.log("parity8: final 56 rows gas", g - gasleft());
        assertEq(uint8(st), uint8(BountyBoard.SubStatus.VALID));
        assertEq(board.getSubmission(id, s).checkedUpTo, 256);
    }

    function test_getTableRoundTrip() public {
        bytes memory t = _parity8Table();
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 8, 1, t, 1 ether);
        assertEq(keccak256(board.getTable(id)), keccak256(t));
    }
}
