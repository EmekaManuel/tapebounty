// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {ITapeOutFactory} from "../src/interfaces/ITapeOut.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {RecordRace} from "../src/RecordRace.sol";

interface IERC20 {
    function approve(address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

interface IBeacon {
    function implementation() external view returns (address);
    function owner() external view returns (address);
}

/// Deploys the "TapeBounty CPU" (a TapeOut processor), BountyBoard and RecordRace on X Layer.
///
///   forge script script/Deploy.s.sol --rpc-url xlayer --account tapebounty --sender 0xYourDeployer
///   (add --broadcast to send; PRIVATE_KEY is accepted instead of --account for local forks)
///
/// Env: TREASURY (default deployer), POSTING_FEE (wei of OKB, default 0.001 OKB), NAND_PRICE (BEM base units,
/// default 1e4), USDT0 (extra reward token), SKIP_CPU=true with CPU=<circuits address> to reuse a processor.
contract Deploy is Script {
    ITapeOutFactory constant FACTORY = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);
    IERC20 constant BEM = IERC20(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);
    IBeacon constant BEACON = IBeacon(0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C);
    /// Code of processors created since index 387, reviewed on X Layer mainnet. It embeds BEACON.
    bytes32 constant CPU_CODEHASH = 0x8c799a18cd8e0d5f5f3c0cec4fbc145e2daf79f70c2b131c09d0f380921db545;

    function run() external {
        require(block.chainid == 196 || block.chainid == 31337, "wrong chain");
        // The security model rests on this: nobody can change how circuits are evaluated.
        require(BEACON.owner() == address(0), "evaluator is not frozen");

        uint256 pk = vm.envOr("PRIVATE_KEY", uint256(0));
        address deployer = pk == 0 ? msg.sender : vm.addr(pk);
        address treasury = vm.envOr("TREASURY", deployer);
        uint256 postingFee = vm.envOr("POSTING_FEE", uint256(0.001 ether));
        address cpu = vm.envOr("CPU", address(0));
        bool skipCpu = vm.envOr("SKIP_CPU", false);
        address usdt0 = vm.envOr("USDT0", address(0)); // only if set: verify the address yourself first
        console2.log("deployer       ", deployer);
        console2.log("treasury       ", treasury);

        if (pk == 0) vm.startBroadcast();
        else vm.startBroadcast(pk);

        if (!skipCpu) {
            uint256 fee = FACTORY.deployFee();
            require(fee <= 1e8, "TapeOut's processor fee is above 1 BEM: check before paying");
            require(BEM.balanceOf(deployer) >= fee, "need BEM for CPU deploy fee");
            BEM.approve(address(FACTORY), fee);
            (, cpu) = FACTORY.createCPU(
                "TapeBounty CPU",
                "TBNTY",
                "Processor for TapeBounty solutions: circuits commissioned by bounty and verified on chain.",
                21_000_000,
                vm.envOr("NAND_PRICE", uint256(1e4))
            );
        }
        require(cpu.codehash == CPU_CODEHASH, "unreviewed processor code");

        BountyBoard board = new BountyBoard(FACTORY, cpu, treasury, postingFee);
        RecordRace race = new RecordRace(FACTORY, cpu, treasury, postingFee);
        board.setTokenAllowed(address(BEM), true);
        race.setTokenAllowed(address(BEM), true);
        if (usdt0 != address(0)) {
            board.setTokenAllowed(usdt0, true);
            race.setTokenAllowed(usdt0, true);
        }
        vm.stopBroadcast();

        require(board.owner() == deployer && race.owner() == deployer, "owner");
        require(board.treasury() == treasury && race.treasury() == treasury, "treasury");
        require(board.cpuCodehash() == CPU_CODEHASH && race.cpuCodehash() == CPU_CODEHASH, "codehash");
        console2.log("CPU circuits   ", cpu);
        console2.log("BountyBoard    ", address(board));
        console2.log("RecordRace     ", address(race));
    }
}
