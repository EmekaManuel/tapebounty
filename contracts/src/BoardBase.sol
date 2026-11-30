// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITapeOutFactory, ITapeOutCircuits} from "./interfaces/ITapeOut.sol";
import {TableStore} from "./lib/TableStore.sol";

interface IERC20Min {
    function balanceOf(address) external view returns (uint256);
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/// @notice Escrow, fees and exhaustive circuit checking shared by BountyBoard and RecordRace.
abstract contract BoardBase {
    using TableStore for address;

    uint16 public constant MAX_FEE_BPS = 1_000;
    uint256 public constant MAX_METADATA = 8_192;
    uint256 internal constant PUSH_GAS = 200_000;

    /// @notice Runtime code a processor must have. TapeOut processors embed their beacon in this code, and that
    /// beacon has no owner, so matching code means the frozen evaluator. The upgradeable factory alone is not
    /// trusted: it could register a contract that returns any answer it likes.
    bytes32 public immutable cpuCodehash;
    address public pendingOwner;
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
    error NotCpu();
    error NotPendingOwner();
    error MoreGas();

    event OwnershipOffered(address indexed to);
    event OwnershipTransferred(address indexed from, address indexed to);

    constructor(ITapeOutFactory factory_, address referenceCpu, address treasury_, uint256 postingFee_) {
        if (treasury_ == address(0) || !factory_.isCPU(referenceCpu)) revert BadParams();
        cpuCodehash = referenceCpu.codehash;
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
        if (t == address(0)) revert BadParams();
        treasury = t;
    }

    function setTokenAllowed(address token, bool allowed) external onlyOwner {
        if (allowed && token.code.length == 0) revert BadParams();
        tokenAllowed[token] = allowed;
    }

    /// @notice Two steps, so a mistyped address can't lose control.
    function transferOwnership(address o) external onlyOwner {
        pendingOwner = o;
        emit OwnershipOffered(o);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        emit OwnershipTransferred(owner, msg.sender);
        owner = msg.sender;
        pendingOwner = address(0);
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

    function _requireGenuineCpu(address cpu) internal view {
        if (cpu.codehash != cpuCodehash || !factory.isCPU(cpu)) revert NotCpu();
    }

    function _checkMetadata(string calldata m) internal pure {
        if (bytes(m).length > MAX_METADATA) revert BadParams();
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

    /// @dev Requires the full amount to arrive: fee-on-transfer tokens would leave escrow short for everyone.
    function _pullToken(address token, address from, uint256 amt) internal {
        uint256 before = IERC20Min(token).balanceOf(address(this));
        (bool ok, bytes memory ret) =
            token.call(abi.encodeWithSelector(IERC20Min.transferFrom.selector, from, address(this), amt));
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TransferFailed();
        if (IERC20Min(token).balanceOf(address(this)) != before + amt) revert TransferFailed();
    }

    /// @dev Push payment, crediting `claimable` if the transfer fails so settlement can never get stuck.
    function _pay(address token, address to, uint256 amt) internal {
        // Settlement is callable by anyone, who must not be able to starve the push into a manual claim.
        if (gasleft() < PUSH_GAS + 60_000) revert MoreGas();
        if (!_transferOut(token, to, amt, false)) claimable[to][token] += amt;
    }

    function _transferOut(address token, address to, uint256 amt, bool strict) internal returns (bool ok) {
        if (amt == 0) return true;
        if (token == address(0)) {
            // Capped gas for pushes, and no return data copied, so a hostile payee can't burn the caller's gas.
            uint256 g = strict ? gasleft() : PUSH_GAS;
            assembly {
                ok := call(g, to, amt, 0, 0, 0, 0)
            }
        } else {
            bytes memory ret;
            (ok, ret) = token.call(abi.encodeWithSelector(IERC20Min.transfer.selector, to, amt));
            ok = ok && (ret.length == 0 || abi.decode(ret, (bool)));
        }
        if (strict && !ok) revert TransferFailed();
    }
}
