// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {BountyBoard} from "../src/BountyBoard.sol";
import {RecordRace} from "../src/RecordRace.sol";

interface IERC20 {
    function approve(address, uint256) external returns (bool);
}

/// Seeds demo bounties. Env: PRIVATE_KEY, BOARD, REWARD (wei, default 0.01 OKB)
contract Seed is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        BountyBoard board = BountyBoard(vm.envAddress("BOARD"));
        uint96 reward = uint96(vm.envOr("REWARD", uint256(0.01 ether)));
        uint256 fee = board.postingFee();

        vm.startBroadcast(pk);
        _post(board, reward, fee, BountyBoard.Win.FIRST_VALID, 3, 1, _maj3(), 48 hours,
            unicode"3-voter majority", unicode"Output 1 when at least 2 of the 3 inputs are 1. A good first bounty.",
            "bits[0] + bits[1] + bits[2] >= 2", "three votes", "majority");
        _post(board, reward * 3, fee, BountyBoard.Win.BEST_GATES, 8, 1, _parity8(), 72 hours,
            unicode"NAND golf: 8-bit parity", unicode"Output the XOR of all 8 inputs. Fewest gates wins. The naive XOR tree is 28.",
            "bits.reduce((a, b) => a ^ b, 0)", "i0..i7", "parity");
        _post(board, reward * 2, fee, BountyBoard.Win.FIRST_VALID, 8, 5, _add4(), 48 hours,
            unicode"4-bit adder with carry", unicode"a = i0..i3, b = i4..i7. Output a + b as 5 bits.",
            "(x & 15) + (x >> 4)", "a = i0..i3, b = i4..i7", "sum o0..o4");
        address raceAddr = vm.envOr("RACE", address(0));
        if (raceAddr != address(0)) {
            IERC20 bem = IERC20(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952);
            bem.approve(raceAddr, 10e8);
            string memory j = '{"title":"Shrink the 4-bit adder","description":"Add two 4-bit numbers. Every smaller circuit is paid for the gates it saves.","inputLabels":["a0","a1","a2","a3","b0","b1","b2","b3"],"outputLabels":["s0","s1","s2","s3","carry"],"spec":{"kind":"js","source":"(x & 15) + (x >> 4)"}}';
            RecordRace(raceAddr).createRace{value: RecordRace(raceAddr).postingFee()}(
                RecordRace.Params(0x60e62Efa9405d6873C5deaBD4E6CC91c25363952, 10e8, 8, 5, 80, 32, 5 minutes,
                    string.concat("data:application/json;base64,", vm.toBase64(bytes(j)))),
                _add4()
            );
        }
        vm.stopBroadcast();
    }

    function _post(
        BountyBoard board, uint96 reward, uint256 fee, BountyBoard.Win win, uint8 nIn, uint8 nOut, bytes memory table,
        uint64 openFor, string memory title, string memory desc, string memory src, string memory ins, string memory outs
    ) internal {
        string memory json = string.concat(
            '{"title":"', title, '","description":"', desc, '","spec":{"kind":"js","source":"', src,
            '"},"inputs":"', ins, '","outputs":"', outs, '"}'
        );
        uint256 id = board.createBounty{value: reward + fee}(
            BountyBoard.BountyParams({
                token: address(0), reward: reward, nIn: nIn, nOut: nOut, win: win, maxGates: 0,
                revealWindow: 1 hours, deadline: uint64(block.timestamp + openFor),
                metadataURI: string.concat("data:application/json;base64,", vm.toBase64(bytes(json)))
            }),
            table
        );
        console2.log("bounty", id, title);
    }

    function _maj3() internal pure returns (bytes memory t) {
        t = new bytes(8);
        for (uint256 x; x < 8; x++) t[x] = ((x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1)) >= 2 ? bytes1(0x01) : bytes1(0);
    }

    function _parity8() internal pure returns (bytes memory t) {
        t = new bytes(256);
        for (uint256 x; x < 256; x++) {
            uint256 p;
            for (uint256 i; i < 8; i++) p ^= (x >> i) & 1;
            t[x] = bytes1(uint8(p));
        }
    }

    function _add4() internal pure returns (bytes memory t) {
        t = new bytes(256);
        for (uint256 x; x < 256; x++) t[x] = bytes1(uint8((x & 15) + (x >> 4)));
    }
}
