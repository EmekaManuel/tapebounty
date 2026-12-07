// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {BountyBoard} from "../src/BountyBoard.sol";

/// Posts 7 BountyBoard bounties (BEST_GATES, 60-day deadline, 1-day reveal window), 0.0025 OKB
/// reward each, funded in native OKB. Reads postingFee() live -- it is expected to be 0 by the
/// time this runs.
///
/// Resumable: reads board.bountyCount() once at the top and uses it as both "how many of our 7
/// are already posted" and "the index of the next one to post". A rerun after a partial failure
/// skips everything already on chain and posts only what's missing -- it can never post twice,
/// as long as nothing else posts to this board in between.
///
/// Signing: run with --account <keystore> --sender <address> (no PRIVATE_KEY).
/// Env: BOARD
contract SeedMainnet is Script {
    function run() external {
        BountyBoard board = BountyBoard(vm.envAddress("BOARD"));
        uint256 fee = board.postingFee();
        uint256 idx = board.bountyCount();
        console2.log("already posted:", idx);
        console2.log("live postingFee:", fee);

        vm.startBroadcast();

        if (idx == 0) {
            _post(board, fee, 8, 2, 18, _bidSelector(),
                unicode"Agent Intents: pick the winning bid",
                unicode"For Agent Intents (X Layer / TapeOut), which routes work to agents and swarms. Bids A and B each have a price (2 bits, low bit first), a reputable flag, and whether they meet the deadline. A bid that misses the deadline can't win. If both qualify, the lower price wins; if prices tie, the reputable one wins; if still tied, A wins. If neither qualifies, output 0. out0 = A wins, out1 = B wins. maxGates is set one below our own optimizer's best (19 gates), so a valid submission must beat it.",
                "lower price wins; tie -> reputable; still tied -> A; neither qualifies -> 0",
                "aLo,aHi,aRep,aDl,bLo,bHi,bRep,bDl", "aWins,bWins");
            idx++;
        }
        if (idx == 1) {
            _post(board, fee, 4, 1, 7, _prime4(),
                unicode"Is it prime?", unicode"A 4-bit number (0-15). Output 1 when it's prime (2, 3, 5, 7, 11, 13).",
                "[2,3,5,7,11,13].includes(x)", "i0..i3", "isPrime");
            idx++;
        }
        if (idx == 2) {
            _post(board, fee, 5, 1, 23, _exactly2of5(),
                unicode"Exactly 2 of 5", unicode"5 inputs. Output 1 when exactly 2 of them are 1 -- not a majority, an exact count.",
                "popcount(x) === 2", "i0..i4", "exactly2");
            idx++;
        }
        if (idx == 3) {
            _post(board, fee, 6, 1, 36, _exactly3of6(),
                unicode"Exactly 3 of 6", unicode"6 inputs. Output 1 when exactly 3 of them are 1.",
                "popcount(x) === 3", "i0..i5", "exactly3");
            idx++;
        }
        if (idx == 4) {
            _post(board, fee, 7, 1, 31, _onehot7(),
                unicode"Exactly one of 7", unicode"7 inputs. Output 1 when exactly one of them is 1 (a one-hot detector).",
                "popcount(x) === 1", "i0..i6", "onehot");
            idx++;
        }
        if (idx == 5) {
            _post(board, fee, 8, 1, 67, _mod3_8(),
                unicode"Divisible by 3", unicode"An 8-bit number (0-255). Output 1 when it's divisible by 3.",
                "x % 3 === 0", "i0..i7", "div3");
            idx++;
        }
        if (idx == 6) {
            _post(board, fee, 6, 1, 43, _popsquare6(),
                unicode"Popcount is a perfect square", unicode"6 inputs. Output 1 when the number of 1-bits among them is a perfect square (0, 1, or 4).",
                "[0,1,4].includes(popcount(x))", "i0..i5", "square");
            idx++;
        }

        vm.stopBroadcast();
        console2.log("done, bountyCount now:", board.bountyCount());
    }

    function _post(
        BountyBoard board, uint256 fee, uint8 nIn, uint8 nOut, uint32 maxGates, bytes memory table,
        string memory title, string memory desc, string memory src, string memory ins, string memory outs
    ) internal {
        string memory json = string.concat(
            '{"title":"', title, '","description":"', desc, '","spec":{"kind":"js","source":"', src,
            '"},"inputs":"', ins, '","outputs":"', outs, '"}'
        );
        uint256 id = board.createBounty{value: uint256(0.0025 ether) + fee}(
            BountyBoard.BountyParams({
                token: address(0), reward: 0.0025 ether, nIn: nIn, nOut: nOut, win: BountyBoard.Win.BEST_GATES,
                maxGates: maxGates, revealWindow: 1 days, deadline: uint64(block.timestamp + 60 days),
                metadataURI: string.concat("data:application/json;base64,", vm.toBase64(bytes(json)))
            }),
            table
        );
        console2.log("bounty", id, title);
    }

    /// Picks between two bids. Inputs: aLo,aHi (A's price, low bit first), aRep, aDl (A meets deadline),
    /// bLo,bHi,bRep,bDl (same for B). Outputs: out0 = A wins, out1 = B wins.
    ///
    /// A bid that misses its deadline can't win. If both qualify, lower price wins; a price tie goes to the
    /// reputable bid; a full tie goes to A. If neither qualifies, output 0.
    ///
    /// This exact 256-row table was derived from the rule above and cross-checked against an independently
    /// written implementation (bitwise algebra vs. procedural if/else) -- 0 mismatches across all 256 rows --
    /// then round-tripped through this repo's own compiler, optimizer and simulator (web/src/lib/netlist.ts,
    /// optimize.ts) to synthesize a real baseline: naive compile = 44 gates, optimizer's best over ~90s of
    /// search = 19 gates, simulated output matched this table on all 256 rows at every step. maxGates above
    /// is set to 18 (baseline minus 1), so a valid submission must beat our own optimizer's result.
    function _bidSelector() internal pure returns (bytes memory t) {
        t =
            hex"00000000000000000101010101010101000000000000000001010101010101010000000000000000010101010101010100000000000000000101010101010101000000000000000001010101010101010000000000000000010101010101010100000000000000000101010101010101000000000000000001010101010101010202020202020202010202020102020202020202020202020101020201010202020202020202020201010102010101020202020202020202010101010101010102020202020202020202020201020202020202020202020201020202010102020202020202020202010102020101010202020202020202020101010201010101";
    }

    /// Prime check, 4-bit input (0-15). Not a textbook circuit-design primitive, unlike adders/comparators --
    /// its minimal gate count isn't published anywhere. Table and baseline (8 gates) came from this repo's own
    /// compileExpressions + optimize() + simulate(), 0 mismatches against a direct enumeration of the primes.
    function _prime4() internal pure returns (bytes memory t) {
        t = hex"00000101000100010000000100010000";
    }

    /// Exactly 2 of 5 inputs set (an exact count, not a majority threshold). Baseline (24 gates) synthesized
    /// the same way, 0 mismatches.
    function _exactly2of5() internal pure returns (bytes memory t) {
        t = hex"0000000100010100000101000100000000010100010000000100000000000000";
    }

    /// Exactly 3 of 6 inputs set. Baseline (37 gates) synthesized the same way, 0 mismatches.
    function _exactly3of6() internal pure returns (bytes memory t) {
        t =
            hex"00000000000000010000000100010100000000010001010000010100010000000000000100010100000101000100000000010100010000000100000000000000";
    }

    /// Exactly one of 7 inputs set (one-hot detector). Baseline (32 gates) synthesized the same way, 0 mismatches.
    function _onehot7() internal pure returns (bytes memory t) {
        t =
            hex"0001010001000000010000000000000001000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";
    }

    /// 8-bit number divisible by 3. Baseline (68 gates) synthesized the same way, 0 mismatches against x % 3 == 0.
    function _mod3_8() internal pure returns (bytes memory t) {
        t =
            hex"01000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001000001";
    }

    /// Popcount of 6 inputs is a perfect square (0, 1 or 4). Baseline (44 gates) synthesized the same way,
    /// 0 mismatches.
    function _popsquare6() internal pure returns (bytes memory t) {
        t =
            hex"01010100010000000100000000000001010000000000000100000001000101000100000000000001000000010001010000000001000101000001010001000000";
    }
}
