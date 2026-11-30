// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BountyBoardForkTest} from "./BountyBoard.fork.t.sol";
import {Netlist} from "./utils/Netlist.sol";

/// Record race pays per gate, so REF must not be able to hide gates or state.
contract RefCountForkTest is BountyBoardForkTest {
    function _ref(uint256 id) internal view returns (bytes memory) {
        return abi.encodePacked(uint8(2), address(circ), uint64(id), uint8(2), uint8(1), uint24(2), uint24(3));
    }

    function _tape(bytes memory nl) internal returns (uint256 id) {
        vm.startPrank(alice);
        id = circ.tapeout{value: circ.TAPEOUT_FEE()}(nl, 2, 1);
        vm.stopPrank();
    }

    function test_refFlattensGatesThroughNesting() public {
        uint256 a = _tapeout(alice, Netlist.xor2(), 2, 1);
        uint256 b = _tape(_ref(a));
        uint256 c = _tape(_ref(b));
        (,, uint32 st, uint32 gates) = circ.circuitInfo(c);
        assertEq(gates, 4);
        assertEq(st, 0);
    }

    function test_refFlattensState() public {
        bytes memory nl = abi.encodePacked(uint8(1), uint24(2), uint8(0), uint24(4), uint24(3));
        vm.startPrank(alice);
        tr.mint(0, 1);
        tr.mint(1, 1);
        uint256 a = circ.tapeout{value: circ.TAPEOUT_FEE()}(nl, 2, 1);
        vm.stopPrank();
        (,, uint32 st,) = circ.circuitInfo(_tape(_ref(a)));
        assertEq(st, 1);
    }
}
