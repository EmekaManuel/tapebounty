// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice SSTORE2-style storage: data is written as the runtime code of a tiny contract.
/// The runtime code is prefixed with a STOP byte (0x00) so the pointer can never be executed.
library TableStore {
    error WriteFailed();
    error ReadOutOfBounds();

    /// Max data length so that 1 + len <= 24_576 (EIP-170).
    uint256 internal constant MAX_LEN = 24_575;

    function write(bytes memory data) internal returns (address pointer) {
        bytes memory runtime = abi.encodePacked(hex"00", data);
        // PUSH2 len | DUP1 | PUSH1 0x0a | RETURNDATASIZE | CODECOPY | RETURNDATASIZE | RETURN
        bytes memory creation = abi.encodePacked(hex"61", uint16(runtime.length), hex"80600a3d393df3", runtime);
        assembly {
            pointer := create(0, add(creation, 0x20), mload(creation))
        }
        if (pointer == address(0)) revert WriteFailed();
    }

    /// @notice Reads `len` bytes starting at data offset `start`.
    function read(address pointer, uint256 start, uint256 len) internal view returns (bytes memory out) {
        uint256 size = pointer.code.length;
        if (size == 0 || start + len > size - 1) revert ReadOutOfBounds();
        out = new bytes(len);
        assembly {
            extcodecopy(pointer, add(out, 0x20), add(start, 1), len)
        }
    }

    function length(address pointer) internal view returns (uint256) {
        uint256 size = pointer.code.length;
        return size == 0 ? 0 : size - 1;
    }
}
