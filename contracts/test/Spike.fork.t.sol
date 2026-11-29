// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, console2} from "forge-std/Test.sol";
import {ITapeOutFactory, ITapeOutTransistors, ITapeOutCircuits} from "../src/interfaces/ITapeOut.sol";
import {Netlist} from "./utils/Netlist.sol";

interface IERC20 {
    function approve(address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

contract EvalCaller {
    function check(ITapeOutCircuits c, uint256 id, bytes calldata input) external view returns (bytes memory) {
        return c.eval(id, input);
    }
}

/// Day-1 de-risking: validates the TapeOut facts PLAN.md depends on, against a mainnet fork.
contract SpikeForkTest is Test {
    ITapeOutFactory constant FACTORY = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);

    IERC20 constant BEM = IERC20(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);

    ITapeOutTransistors tr;
    ITapeOutCircuits circ;
    address me = makeAddr("me");

    function setUp() public {
        vm.createSelectFork("xlayer");
        vm.deal(me, 100 ether);
        deal(address(BEM), me, 1_000_000e8);
        vm.startPrank(me);
        BEM.approve(address(FACTORY), type(uint256).max);
        (address t, address c) = FACTORY.createCPU("Spike CPU", "SPK", "spike", 1_000_000, 1e4);
        tr = ITapeOutTransistors(t);
        circ = ITapeOutCircuits(c);
        BEM.approve(t, type(uint256).max);
        vm.stopPrank();
    }

    function _mint(uint256 n) internal {
        uint256 before = BEM.balanceOf(me);
        vm.prank(me);
        tr.mint(0, n);
        console2.log("mint NAND x", n, "BEM cost", before - BEM.balanceOf(me));
    }

    function _tapeout(bytes memory nl, uint32 nIn, uint32 nOut) internal returns (uint256 id) {
        uint256 fee = circ.TAPEOUT_FEE();
        vm.prank(me);
        id = circ.tapeout{value: fee}(nl, nIn, nOut);
    }

    function test_createCpuRegistered() public view {
        assertTrue(FACTORY.isCPU(address(circ)));
        assertEq(circ.transistors(), address(tr));
    }

    function test_xorTruthTableAndPacking() public {
        _mint(4);
        uint256 id = _tapeout(Netlist.xor2(), 2, 1);
        (uint32 nIn, uint32 nOut, uint32 nState, uint32 gates) = circ.circuitInfo(id);
        assertEq(nIn, 2); assertEq(nOut, 1); assertEq(nState, 0); assertEq(gates, 4);
        assertEq(tr.balanceOf(me, 0), 0, "4 NAND burned");
        assertEq(circ.ownerOf(id), me);
        assertEq(keccak256(circ.netlist(id)), keccak256(Netlist.xor2()));

        EvalCaller caller = new EvalCaller();
        // LSB-first: bit0 = input A (signal 2), bit1 = input B (signal 3)
        for (uint8 x = 0; x < 4; x++) {
            bytes memory out = caller.check(circ, id, abi.encodePacked(x));
            uint8 expected = ((x & 1) ^ ((x >> 1) & 1));
            assertEq(uint8(out[0]) & 1, expected, "xor");
        }
    }

    function test_asymmetricPacking() public {
        // out = NOT(A) AND B ... implemented as: n1 = NAND(A,A) = !A (sig4); n2 = NAND(n1,B) (sig5); n3 = NAND(n2,n2) (sig6)
        bytes memory nl = bytes.concat(Netlist.nand(2, 2), Netlist.nand(4, 3), Netlist.nand(5, 5));
        _mint(3);
        uint256 id = _tapeout(nl, 2, 1);
        assertEq(uint8(circ.eval(id, hex"02")[0]) & 1, 1, "A=0,B=1 -> 1"); // bit1 set = B
        assertEq(uint8(circ.eval(id, hex"01")[0]) & 1, 0, "A=1,B=0 -> 0");
    }

    function test_gasPerGate() public {
        uint256[4] memory sizes = [uint256(10), 100, 500, 1000];
        _mint(1610);
        EvalCaller caller = new EvalCaller();
        for (uint256 i = 0; i < sizes.length; i++) {
            uint256 id = _tapeout(Netlist.chain(sizes[i]), 2, 1);
            uint256 g = gasleft();
            caller.check(circ, id, hex"03");
            console2.log("gates", sizes[i], "eval gas", g - gasleft());
        }
    }

    function test_existingCircuitFromOtherCpu() public view {
        // BBBFi processor #340 circuit #1: only 0x0f -> 0x01
        ITapeOutCircuits bbb = ITapeOutCircuits(0x9de448A1CE9537d24199B3b5355239d73aA6F591);
        assertEq(uint8(bbb.eval(1, hex"0f")[0]), 1);
        assertEq(uint8(bbb.eval(1, hex"0e")[0]), 0);
    }
}
