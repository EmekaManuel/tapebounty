// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITapeOutFactory, ITapeOutCircuits} from "./interfaces/ITapeOut.sol";
import {TableStore} from "./lib/TableStore.sol";

interface IERC20Min {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @notice Escrow, fees and exhaustive circuit checking shared by BountyBoard and RecordRace.
abstract contract BoardBase {
    using TableStore for address;

    uint16 public constant MAX_FEE_BPS = 1_000;
    ITapeOutFactory public immutable factory;
    address public owner;
    address public treasury;
    uint16 public feeBps = 500; // 5%
    uint256 public postingFee; // native OKB, anti-spam
    mapping(address => bool) public tokenAllowed;
    mapping(address => uint256) public feesAccrued; // token => amount
    mapping(address => mapping(address => uint256)) public claimable; // user => token => amount (fallback for failed pushes)
    uint256 private _lock = 1;

    error NotOwner();
    error Reentrancy();
    error BadParams();
    error TokenNotAllowed();
    error BadPayment();
    error TransferFailed();
    error BadEvalOutput();
    error NotPlainNand();

    constructor(ITapeOutFactory factory_, address treasury_, uint256 postingFee_) {
        factory = factory_;
        owner = msg.sender;
        treasury = treasury_;
        postingFee = postingFee_;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier nonReentrant() {
        if (_lock != 1) revert Reentrancy();
        _lock = 2;
        _;
        _lock = 1;
    }

    function claim(address token) external nonReentrant {
        uint256 amt = claimable[msg.sender][token];
        claimable[msg.sender][token] = 0;
        _transferOut(token, msg.sender, amt, true);
    }

    // ================================================================ admin

    function setFeeBps(uint16 bps) external onlyOwner {
        if (bps > MAX_FEE_BPS) revert BadParams();
        feeBps = bps;
    }

    function setPostingFee(uint256 fee) external onlyOwner {
        postingFee = fee;
    }

    function setTreasury(address t) external onlyOwner {
        treasury = t;
    }

    function setTokenAllowed(address token, bool allowed) external onlyOwner {
        tokenAllowed[token] = allowed;
    }

    function transferOwnership(address o) external onlyOwner {
        owner = o;
    }

    function withdrawFees(address token) external nonReentrant {
        uint256 amt = feesAccrued[token];
        feesAccrued[token] = 0;
        _transferOut(token, treasury, amt, true);
    }

    function _escrow(address token, uint96 reward) internal {
        if (token == address(0)) {
            if (msg.value != uint256(reward) + postingFee) revert BadPayment();
        } else {
            if (!tokenAllowed[token]) revert TokenNotAllowed();
            if (msg.value != postingFee) revert BadPayment();
            _pullToken(token, msg.sender, reward);
        }
        feesAccrued[address(0)] += postingFee;
    }

    /// @dev Only plain NAND elements (00 a:u24 b:u24) may be sealed. A REF element points at another circuit by ID, and
    /// IDs are predictable: sealing a REF to a FUTURE circuit would let a thief claim whatever is published next.
    function _requirePlainNand(bytes memory nl, uint32 gates) internal pure {
        uint256 n = nl.length;
        if (n % 7 != 0 || n / 7 != gates) revert NotPlainNand();
        for (uint256 i; i < n; i += 7) {
            if (nl[i] != 0) revert NotPlainNand();
        }
    }

    /// @dev Deliberately no try/catch around eval: the caller picks the gas, so a failed eval proves nothing
    /// about the circuit. Only a complete, wrong output may invalidate a submission.
    function _checkRows(address cpu, uint256 circuitId, address table, uint8 nIn, uint8 nOut, uint256 start, uint256 end)
        internal
        view
        returns (bool, uint256)
    {
        uint256 rowBytes = (uint256(nOut) + 7) / 8;
        uint8 lastMask = uint8((1 << (((uint256(nOut) - 1) % 8) + 1)) - 1);
        bytes memory expected = table.read(start * rowBytes, (end - start) * rowBytes);
        for (uint256 x = start; x < end; x++) {
            bytes memory input = new bytes((uint256(nIn) + 7) / 8);
            for (uint256 j = 0; j < input.length; j++) {
                input[j] = bytes1(uint8(x >> (8 * j)));
            }
            bytes memory out = ITapeOutCircuits(cpu).eval(circuitId, input);
            if (out.length != rowBytes) revert BadEvalOutput();
            if (!_rowMatches(out, expected, (x - start) * rowBytes, rowBytes, lastMask)) return (false, x);
        }
        return (true, end);
    }

    function _rowMatches(bytes memory out, bytes memory expected, uint256 off, uint256 rowBytes, uint8 lastMask)
        internal
        pure
        returns (bool)
    {
        for (uint256 i = 0; i < rowBytes; i++) {
            uint8 o = i < out.length ? uint8(out[i]) : 0;
            uint8 e = uint8(expected[off + i]);
            if (i == rowBytes - 1) {
                o &= lastMask;
                e &= lastMask;
            }
            if (o != e) return false;
        }
        return true;
    }

    function _pullToken(address token, address from, uint256 amt) internal {
        (bool ok, bytes memory ret) =
            token.call(abi.encodeWithSelector(IERC20Min.transferFrom.selector, from, address(this), amt));
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
    }

    /// @dev Push payment, crediting `claimable` if the transfer fails so settlement can never get stuck.
    function _pay(address token, address to, uint256 amt) internal {
        if (!_transferOut(token, to, amt, false)) claimable[to][token] += amt;
    }

    function _transferOut(address token, address to, uint256 amt, bool strict) internal returns (bool ok) {
        if (amt == 0) return true;
        if (token == address(0)) {
            (ok,) = to.call{value: amt}("");
        } else {
            bytes memory ret;
            (ok, ret) = token.call(abi.encodeWithSelector(IERC20Min.transfer.selector, to, amt));
            ok = ok && (ret.length == 0 || abi.decode(ret, (bool)));
        }
        if (strict && !ok) revert TransferFailed();
    }
}
