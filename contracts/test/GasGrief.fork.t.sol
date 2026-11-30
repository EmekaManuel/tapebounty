// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BountyBoardForkTest} from "./BountyBoard.fork.t.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {NetlistBuilder} from "./utils/Netlist.sol";

/// Anyone may call verifyChunk and chooses its gas. Starving eval() must never condemn a correct answer.
contract GasGriefForkTest is BountyBoardForkTest {
    using NetlistBuilder for NetlistBuilder.B;

    /// Correct XOR padded with inverter pairs, so eval() is expensive.
    function _bigXor(uint256 pairs) internal pure returns (bytes memory) {
        NetlistBuilder.B memory b = NetlistBuilder.create(2);
        uint24 s = b.xor(2, 3);
        for (uint256 i; i < pairs; i++) s = b.not_(b.not_(s));
        return b.nl;
    }

    function test_lowGasNeverInvalidatesCorrectAnswer() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        bytes memory nl = _bigXor(400);
        uint256 s = _commit(id, alice, nl, "g");
        uint256 cid = _tapeout(alice, nl, 2, 1);
        vm.prank(alice);
        board.reveal(id, s, address(circ), cid, "g");

        for (uint256 g = 100_000; g <= 2_600_000; g += 50_000) {
            uint256 snap = vm.snapshotState();
            vm.prank(bob);
            (bool ok,) = address(board).call{gas: g}(abi.encodeCall(board.verifyChunk, (id, s, uint32(1))));
            ok;
            assertTrue(
                board.getSubmission(id, s).status != BountyBoard.SubStatus.INVALID, "low gas condemned a correct answer"
            );
            vm.revertToState(snap);
        }
        assertEq(uint8(board.verifyChunk(id, s, 4)), uint8(BountyBoard.SubStatus.VALID));
    }

    /// Same attack through a REF, where eval() makes a nested call into another circuit.
    function test_lowGasNeverInvalidatesRefCircuit() public {
        uint256 inner = _tapeout(bob, _bigXor(400), 2, 1);
        bytes memory nl =
            abi.encodePacked(uint8(2), address(circ), uint64(inner), uint8(2), uint8(1), uint24(2), uint24(3));
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        uint256 s = _commit(id, alice, nl, "r");
        vm.startPrank(alice);
        uint256 cid = circ.tapeout{value: circ.TAPEOUT_FEE()}(nl, 2, 1);
        board.reveal(id, s, address(circ), cid, "r");
        vm.stopPrank();
        for (uint256 g = 100_000; g <= 2_800_000; g += 50_000) {
            uint256 snap = vm.snapshotState();
            (bool ok,) = address(board).call{gas: g}(abi.encodeCall(board.verifyChunk, (id, s, uint32(1))));
            ok;
            assertTrue(board.getSubmission(id, s).status != BountyBoard.SubStatus.INVALID, "nested low gas");
            vm.revertToState(snap);
        }
        assertEq(uint8(board.verifyChunk(id, s, 4)), uint8(BountyBoard.SubStatus.VALID));
    }

    function test_feeIsLockedAtPosting() public {
        uint256 id = _create(BountyBoard.Win.FIRST_VALID, 2, 1, _xorTable(), 1 ether);
        board.setFeeBps(1000);
        assertEq(board.getBounty(id).feeBps, 500);
    }
}
