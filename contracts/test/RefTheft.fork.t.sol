// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {RecordRaceForkTest} from "./RecordRace.fork.t.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {RecordRace} from "../src/RecordRace.sol";

/// A seal must bind to a circuit the solver already has. A REF to a FUTURE circuit ID would let a thief seal
/// "whatever the victim publishes next", beating every copy protection that relies on commit order or age.
contract RefTheftForkTest is RecordRaceForkTest {
    address thief = bob;

    function _refTo(uint256 id) internal view returns (bytes memory) {
        return abi.encodePacked(uint8(2), address(circ), uint64(id), uint8(2), uint8(1), uint24(2), uint24(3));
    }

    function _tapeRef(uint256 id) internal returns (uint256 cid) {
        vm.startPrank(thief);
        cid = circ.tapeout{value: circ.TAPEOUT_FEE()}(_refTo(id), 2, 1);
        vm.stopPrank();
    }

    function test_theft_recordRace() public {
        uint256 id = _new(20, 4);
        uint256 future = circ.nextId() + 1;
        uint256 t = _commitR(id, thief, _refTo(future)); // sealed before the victim's circuit exists
        uint256 v = _commitR(id, alice, _xor(0));
        skip(10 minutes);
        uint256 aId = _tapeout(alice, _xor(0), 2, 1);
        assertEq(aId, future);
        uint256 tId = _tapeRef(aId);
        vm.prank(thief);
        try race.reveal(id, t, address(circ), tId, "s") {
            race.verifyChunk(id, t, 4);
        } catch {}
        assertEq(race.getRecords(id).length, 0, "thief took the record");
        vm.prank(alice);
        race.reveal(id, v, address(circ), aId, "s");
        race.verifyChunk(id, v, 4);
        assertEq(race.getRecords(id)[0].solver, alice);
    }

    function _theftOnBoard(BountyBoard.Win win) internal {
        uint256 id = _create(win, 2, 1, _xorTable(), 1 ether);
        uint256 future = circ.nextId() + 1;
        uint256 t = _commit(id, thief, _refTo(future), "s");
        uint256 v = _commit(id, alice, _xor(0), "s");
        if (win == BountyBoard.Win.BEST_GATES) skip(1 days + 1);
        uint256 aId = _tapeout(alice, _xor(0), 2, 1);
        vm.prank(alice);
        board.reveal(id, v, address(circ), aId, "s");
        board.verifyChunk(id, v, 4);
        uint256 tId = _tapeRef(aId);
        vm.prank(thief);
        try board.reveal(id, t, address(circ), tId, "s") {
            board.verifyChunk(id, t, 4);
        } catch {}
        assertEq(board.getBounty(id).best, v + 1, "thief took the lead");
    }

    function test_theft_firstValid() public {
        _theftOnBoard(BountyBoard.Win.FIRST_VALID);
    }

    function test_theft_bestGates() public {
        _theftOnBoard(BountyBoard.Win.BEST_GATES);
    }
}
