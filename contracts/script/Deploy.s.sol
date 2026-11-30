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

/// Deploys the "TapeBounty CPU" (a TapeOut processor), BountyBoard and RecordRace on X Layer.
///
/// Env:
///   PRIVATE_KEY      deployer key (needs OKB for gas and >= 0.1 BEM for the CPU deploy fee)
///   TREASURY         fee recipient (defaults to the deployer)
///   POSTING_FEE      native OKB posting fee in wei (default 0)
///   NAND_PRICE       CPU transistor mint price in BEM base units, 8 decimals (default 1e4 = 0.0001 BEM)
///   SKIP_CPU=1       only deploy the board
///
/// forge script script/Deploy.s.sol --rpc-url xlayer --broadcast
contract Deploy is Script {
    ITapeOutFactory constant FACTORY = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);
    IERC20 constant BEM = IERC20(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);

    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(pk);
        address treasury = vm.envOr("TREASURY", deployer);
        uint256 postingFee = vm.envOr("POSTING_FEE", uint256(0));
        uint256 nandPrice = vm.envOr("NAND_PRICE", uint256(1e4));
        bool skipCpu = vm.envOr("SKIP_CPU", false);

        vm.startBroadcast(pk);

        if (!skipCpu) {
            uint256 fee = FACTORY.deployFee();
            require(BEM.balanceOf(deployer) >= fee, "need BEM for CPU deploy fee");
            BEM.approve(address(FACTORY), fee);
            (address transistors, address circuits) = FACTORY.createCPU(
                "TapeBounty CPU",
                "TBNTY",
                "Processor for TapeBounty solutions: circuits commissioned by bounty and verified on chain.",
                21_000_000,
                nandPrice
            );
            console2.log("CPU circuits   ", circuits);
            console2.log("CPU transistors", transistors);
        }

        BountyBoard board = new BountyBoard(FACTORY, treasury, postingFee);
        console2.log("BountyBoard    ", address(board));
        RecordRace race = new RecordRace(FACTORY, treasury, postingFee);
        console2.log("RecordRace     ", address(race));
        board.setTokenAllowed(address(BEM), true);
        race.setTokenAllowed(address(BEM), true);
        address usdt0 = vm.envOr("USDT0", address(0)); // only if set: verify the address yourself first
        if (usdt0 != address(0)) {
            board.setTokenAllowed(usdt0, true);
            race.setTokenAllowed(usdt0, true);
        }

        vm.stopBroadcast();
    }
}
