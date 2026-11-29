// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Minimal interfaces for the TapeOut protocol on X Layer (chain 196).
/// Factory: 0x1f09daefa827f02cbb40967cc91b259763760761
interface ITapeOutFactory {
    function createCPU(
        string calldata name,
        string calldata symbol,
        string calldata story,
        uint256 transistorSupply,
        uint256 mintPrice
    ) external returns (address transistors, address circuits);

    function deployFee() external view returns (uint256);
    function protocolFee() external view returns (uint256);
    function isCPU(address circuits) external view returns (bool);
    function cpuCount() external view returns (uint256);
}

/// @notice ERC-1155 transistor contract (NAND = 0, LATCH = 1).
interface ITapeOutTransistors {
    function mint(uint256 id, uint256 amount) external; // paid in BEM (approve first) on current impl
    function mintPrice() external view returns (uint256);
    function protocolFee() external view returns (uint256);
    function supplyCap() external view returns (uint256);
    function balanceOf(address account, uint256 id) external view returns (uint256);
    function withdraw() external;
}

/// @notice ERC-721 circuit contract (one per CPU).
interface ITapeOutCircuits {
    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256 id);
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory);
    function step(uint256 id, bytes calldata state, bytes calldata inputs)
        external
        view
        returns (bytes memory newState, bytes memory outputs);
    function circuitInfo(uint256 id)
        external
        view
        returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount);
    function netlist(uint256 id) external view returns (bytes memory);
    function nextId() external view returns (uint256);
    function ownerOf(uint256 id) external view returns (address);
    function transistors() external view returns (address);
    function TAPEOUT_FEE() external view returns (uint256);
}
