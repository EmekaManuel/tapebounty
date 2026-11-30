// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Deploy} from "../script/Deploy.s.sol";

/// Runs the real deploy script against current mainnet state, so it fails if TapeOut changes underneath us.
contract DeployForkTest is Test {
    function test_deployScript() public {
        vm.createSelectFork("xlayer");
        uint256 pk = 0xA11CE5EED;
        vm.setEnv("PRIVATE_KEY", vm.toString(pk));
        vm.deal(vm.addr(pk), 1 ether);
        deal(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952, vm.addr(pk), 1e8);
        new Deploy().run();
    }

    function test_refusesUnfrozenEvaluator() public {
        vm.createSelectFork("xlayer");
        vm.mockCall(0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C, abi.encodeWithSignature("owner()"), abi.encode(address(1)));
        Deploy d = new Deploy();
        vm.expectRevert("evaluator is not frozen");
        d.run();
    }
}
