// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Test helper for building TapeOut netlists.
/// Signals: 0,1 constants; inputs start at 2; each NAND appends one signal.
library Netlist {
    function nand(uint24 a, uint24 b) internal pure returns (bytes memory) {
        return abi.encodePacked(uint8(0), a, b);
    }

    /// 2-in XOR from 4 NANDs. Inputs at signals 2,3. Output is signal 7.
    function xor2() internal pure returns (bytes memory) {
        return bytes.concat(nand(2, 3), nand(2, 4), nand(3, 4), nand(5, 6));
    }

    /// Chain of `n` NANDs (n >= 1) on a 2-in circuit, for gas measurement. Output = last signal.
    function chain(uint256 n) internal pure returns (bytes memory nl) {
        nl = nand(2, 3);
        for (uint256 i = 1; i < n; i++) {
            nl = bytes.concat(nl, nand(uint24(3 + i), uint24(2 + (i % 2))));
        }
    }
}

/// @notice Sequential netlist builder for tests.
library NetlistBuilder {
    struct B {
        bytes nl;
        uint24 next; // next signal id
    }

    function create(uint24 nIn) internal pure returns (B memory b) {
        b.next = 2 + nIn;
    }

    function nand(B memory b, uint24 x, uint24 y) internal pure returns (uint24 out) {
        b.nl = bytes.concat(b.nl, abi.encodePacked(uint8(0), x, y));
        out = b.next++;
    }

    function xor(B memory b, uint24 x, uint24 y) internal pure returns (uint24) {
        uint24 n1 = nand(b, x, y);
        uint24 n2 = nand(b, x, n1);
        uint24 n3 = nand(b, y, n1);
        return nand(b, n2, n3);
    }

    function not_(B memory b, uint24 x) internal pure returns (uint24) {
        return nand(b, x, x);
    }
}
