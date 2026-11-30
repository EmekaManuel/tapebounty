// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITapeOutFactory, ITapeOutCircuits} from "./interfaces/ITapeOut.sol";
import {TableStore} from "./lib/TableStore.sol";
import {BoardBase} from "./BoardBase.sol";

/// @title TapeBounty BountyBoard
/// @notice Escrowed bounties for TapeOut circuits. A requester posts a truth table and a reward.
/// Solvers commit to a netlist hash, tape the circuit out on any registered TapeOut CPU, reveal it,
/// and the contract checks the circuit on EVERY input row with TapeOut `eval()` before paying.
///
/// Winner rules:
///  - FIRST_VALID: the earliest-committed submission that verifies wins. Copiers cannot win because
///    they can only commit after the original netlist became public.
///  - BEST_GATES: sealed until the deadline. Reveals open after the deadline, and the lowest flattened
///    `gateCount` wins, with ties going to the earliest commit.
contract BountyBoard is BoardBase {
    using TableStore for address;

    // ---------------------------------------------------------------- types

    enum Win {
        FIRST_VALID,
        BEST_GATES
    }

    enum SubStatus {
        NONE,
        COMMITTED,
        REVEALED,
        VALID,
        INVALID
    }

    struct Bounty {
        address requester;
        address token; // address(0) = native OKB
        uint96 reward;
        uint8 nIn;
        uint8 nOut;
        Win win;
        bool settled;
        uint32 maxGates; // 0 = no cap
        uint32 revealWindow; // seconds; also used as the verification grace period
        uint64 deadline; // last moment to commit
        address table; // SSTORE2 pointer, rows of ceil(nOut/8) bytes, LSB-first, row index = input value
        uint32 commitCount;
        uint16 feeBps; // locked in at posting
        uint32 best; // submission index + 1 of current leader (0 = none)
        string metadataURI;
    }

    struct Submission {
        address solver;
        uint64 committedAt;
        SubStatus status;
        bytes32 commitHash;
        address cpu;
        uint256 circuitId;
        uint32 gateCount;
        uint32 checkedUpTo; // number of rows verified so far
    }

    struct BountyParams {
        address token;
        uint96 reward;
        uint8 nIn;
        uint8 nOut;
        Win win;
        uint32 maxGates;
        uint32 revealWindow;
        uint64 deadline;
        string metadataURI;
    }

    // ---------------------------------------------------------------- constants

    uint8 public constant MAX_IN = 12;
    uint8 public constant MAX_OUT = 64;
    uint32 public constant MIN_WINDOW = 5 minutes;
    uint32 public constant MAX_WINDOW = 7 days;
    uint256 public constant MAX_OPEN = 180 days;

    // ---------------------------------------------------------------- storage

    Bounty[] internal _bounties;
    mapping(uint256 => Submission[]) internal _subs;

    // ---------------------------------------------------------------- events

    event BountyCreated(
        uint256 indexed bountyId,
        address indexed requester,
        address token,
        uint96 reward,
        uint8 nIn,
        uint8 nOut,
        Win win,
        uint64 deadline,
        address table,
        string metadataURI
    );
    event Committed(uint256 indexed bountyId, uint256 indexed subIndex, address indexed solver, bytes32 commitHash);
    event Revealed(
        uint256 indexed bountyId, uint256 indexed subIndex, address cpu, uint256 circuitId, uint32 gateCount
    );
    event ChunkVerified(uint256 indexed bountyId, uint256 indexed subIndex, uint32 checkedUpTo, uint32 totalRows);
    event SubmissionValid(uint256 indexed bountyId, uint256 indexed subIndex, uint32 gateCount);
    event SubmissionInvalid(uint256 indexed bountyId, uint256 indexed subIndex, uint32 failedRow);
    event NewLeader(uint256 indexed bountyId, uint256 indexed subIndex, uint32 gateCount);
    event Finalized(uint256 indexed bountyId, uint256 indexed subIndex, address indexed solver, uint256 payout, uint256 fee);
    event Refunded(uint256 indexed bountyId, address indexed requester, uint256 amount);
    event Cancelled(uint256 indexed bountyId);

    // ---------------------------------------------------------------- errors

    error UnknownBounty();
    error UnknownSubmission();
    error Settled();
    error CommitClosed();
    error RevealClosed();
    error RevealNotOpen();
    error NotSolver();
    error WrongStatus();
    error NotCircuitOwner();
    error CommitMismatch();
    error ShapeMismatch();
    error Stateful();
    error TooManyGates();
    error VerifyClosed();
    error TooEarly();
    error HasCommits();
    error NotRequester();

    constructor(ITapeOutFactory f, address cpu, address t, uint256 fee) BoardBase(f, cpu, t, fee) {}

    // ================================================================ requester

    /// @param table Truth table: `2**nIn` rows of `ceil(nOut/8)` bytes. Row `x` holds the expected
    /// output for input `x`, packed LSB-first exactly like TapeOut `eval()` output.
    function createBounty(BountyParams calldata p, bytes calldata table)
        external
        payable
        nonReentrant
        returns (uint256 bountyId)
    {
        if (p.nIn == 0 || p.nIn > MAX_IN || p.nOut == 0 || p.nOut > MAX_OUT) revert BadParams();
        if (p.reward == 0 || p.deadline <= block.timestamp || p.deadline > block.timestamp + MAX_OPEN) revert BadParams();
        _checkMetadata(p.metadataURI);
        if (p.revealWindow < MIN_WINDOW || p.revealWindow > MAX_WINDOW) revert BadParams();
        uint256 rowBytes = (uint256(p.nOut) + 7) / 8;
        uint256 rows = uint256(1) << p.nIn;
        if (table.length != rows * rowBytes || table.length > TableStore.MAX_LEN) revert BadParams();

        // Escrow
        _escrow(p.token, p.reward);

        address pointer = TableStore.write(table);

        bountyId = _bounties.length;
        Bounty storage b = _bounties.push();
        b.requester = msg.sender;
        b.token = p.token;
        b.reward = p.reward;
        b.nIn = p.nIn;
        b.nOut = p.nOut;
        b.win = p.win;
        b.maxGates = p.maxGates;
        b.revealWindow = p.revealWindow;
        b.deadline = p.deadline;
        b.table = pointer;
        b.feeBps = feeBps;
        b.metadataURI = p.metadataURI;

        emit BountyCreated(bountyId, msg.sender, p.token, p.reward, p.nIn, p.nOut, p.win, p.deadline, pointer, p.metadataURI);
    }

    /// @notice Requester can cancel and reclaim the reward while nobody has committed.
    function cancel(uint256 bountyId) external nonReentrant {
        Bounty storage b = _bounty(bountyId);
        if (msg.sender != b.requester) revert NotRequester();
        if (b.settled) revert Settled();
        if (b.commitCount != 0) revert HasCommits();
        b.settled = true;
        emit Cancelled(bountyId);
        _pay(b.token, b.requester, b.reward);
    }

    // ================================================================ solver

    /// @notice Commit before taping out.
    /// commitHash = keccak256(abi.encode(bountyId, solver, keccak256(netlist), salt))
    function commit(uint256 bountyId, bytes32 commitHash) external returns (uint256 subIndex) {
        Bounty storage b = _bounty(bountyId);
        if (b.settled) revert Settled();
        if (block.timestamp > b.deadline) revert CommitClosed();

        subIndex = _subs[bountyId].length;
        _subs[bountyId].push(
            Submission({
                solver: msg.sender,
                committedAt: uint64(block.timestamp),
                status: SubStatus.COMMITTED,
                commitHash: commitHash,
                cpu: address(0),
                circuitId: 0,
                gateCount: 0,
                checkedUpTo: 0
            })
        );
        b.commitCount++;
        emit Committed(bountyId, subIndex, msg.sender, commitHash);
    }

    /// @notice Reveal a taped-out circuit that matches an earlier commit.
    function reveal(uint256 bountyId, uint256 subIndex, address cpu, uint256 circuitId, bytes32 salt) external {
        Bounty storage b = _bounty(bountyId);
        Submission storage s = _sub(bountyId, subIndex);
        if (b.settled) revert Settled();
        if (s.solver != msg.sender) revert NotSolver();
        if (s.status != SubStatus.COMMITTED) revert WrongStatus();

        (uint256 opensAt, uint256 closesAt) = revealWindowOf(bountyId, subIndex);
        if (block.timestamp < opensAt) revert RevealNotOpen();
        if (block.timestamp > closesAt) revert RevealClosed();

        _requireGenuineCpu(cpu);
        ITapeOutCircuits c = ITapeOutCircuits(cpu);
        if (c.ownerOf(circuitId) != msg.sender) revert NotCircuitOwner();

        bytes memory nl = c.netlist(circuitId);
        bytes32 expected = keccak256(abi.encode(bountyId, msg.sender, keccak256(nl), salt));
        if (expected != s.commitHash) revert CommitMismatch();

        (uint32 nIn, uint32 nOut, uint32 nState, uint32 gates) = c.circuitInfo(circuitId);
        if (nIn != b.nIn || nOut != b.nOut) revert ShapeMismatch();
        if (nState != 0) revert Stateful();
        _requirePlainNand(nl, gates);
        if (b.maxGates != 0 && gates > b.maxGates) revert TooManyGates();

        s.cpu = cpu;
        s.circuitId = circuitId;
        s.gateCount = gates;
        s.status = SubStatus.REVEALED;
        emit Revealed(bountyId, subIndex, cpu, circuitId, gates);
    }

    /// @notice Verify the next `count` rows of the truth table. Anyone can call this, usually the solver or a keeper.
    function verifyChunk(uint256 bountyId, uint256 subIndex, uint32 count) external returns (SubStatus) {
        Bounty storage b = _bounty(bountyId);
        Submission storage s = _sub(bountyId, subIndex);
        if (b.settled) revert Settled();
        if (s.status != SubStatus.REVEALED) revert WrongStatus();
        if (block.timestamp > verifyDeadlineOf(bountyId, subIndex)) revert VerifyClosed();

        uint256 rows = uint256(1) << b.nIn;
        uint256 end = uint256(s.checkedUpTo) + count;
        if (end > rows) end = rows;
        (bool ok, uint256 bad) = _checkRows(s.cpu, s.circuitId, b.table, b.nIn, b.nOut, s.checkedUpTo, end);
        if (!ok) {
            s.status = SubStatus.INVALID;
            s.checkedUpTo = uint32(bad);
            emit SubmissionInvalid(bountyId, subIndex, uint32(bad));
            return SubStatus.INVALID;
        }

        s.checkedUpTo = uint32(end);
        emit ChunkVerified(bountyId, subIndex, uint32(end), uint32(rows));

        if (end == rows) {
            s.status = SubStatus.VALID;
            emit SubmissionValid(bountyId, subIndex, s.gateCount);
            _maybeLead(b, bountyId, subIndex, s);
            return SubStatus.VALID;
        }
        return SubStatus.REVEALED;
    }

    // ================================================================ settlement

    /// @notice Pays the winner, or refunds the requester if there is none. Anyone can call this once settlement time has passed.
    function finalize(uint256 bountyId) external nonReentrant {
        Bounty storage b = _bounty(bountyId);
        if (b.settled) revert Settled();
        if (block.timestamp <= settleTimeOf(bountyId)) revert TooEarly();
        b.settled = true;

        if (b.best == 0) {
            emit Refunded(bountyId, b.requester, b.reward);
            _pay(b.token, b.requester, b.reward);
            return;
        }

        uint256 idx = b.best - 1;
        Submission storage s = _subs[bountyId][idx];
        uint256 fee = (uint256(b.reward) * b.feeBps) / 10_000;
        uint256 payout = uint256(b.reward) - fee;
        feesAccrued[b.token] += fee;
        emit Finalized(bountyId, idx, s.solver, payout, fee);
        _pay(b.token, s.solver, payout);
    }

    // ================================================================ views

    function bountyCount() external view returns (uint256) {
        return _bounties.length;
    }

    function getBounty(uint256 bountyId) external view returns (Bounty memory) {
        return _bounty(bountyId);
    }

    function submissionCount(uint256 bountyId) external view returns (uint256) {
        return _subs[bountyId].length;
    }

    function getSubmission(uint256 bountyId, uint256 subIndex) external view returns (Submission memory) {
        return _sub(bountyId, subIndex);
    }

    function getSubmissions(uint256 bountyId) external view returns (Submission[] memory) {
        return _subs[bountyId];
    }

    /// @notice Paged, because anyone can add submissions cheaply.
    function getSubmissionsPage(uint256 id, uint256 start, uint256 n) external view returns (Submission[] memory page) {
        uint256 len = _subs[id].length;
        if (start >= len) return page;
        if (n > len - start) n = len - start;
        page = new Submission[](n);
        for (uint256 i; i < n; i++) page[i] = _subs[id][start + i];
    }

    function getTable(uint256 bountyId) external view returns (bytes memory) {
        Bounty storage b = _bounty(bountyId);
        return b.table.read(0, b.table.length());
    }

    /// @notice The time range in which this submission may be revealed.
    function revealWindowOf(uint256 bountyId, uint256 subIndex) public view returns (uint256 opensAt, uint256 closesAt) {
        Bounty storage b = _bounty(bountyId);
        Submission storage s = _sub(bountyId, subIndex);
        if (b.win == Win.FIRST_VALID) {
            opensAt = s.committedAt;
            closesAt = uint256(s.committedAt) + b.revealWindow;
        } else {
            opensAt = uint256(b.deadline) + 1;
            closesAt = uint256(b.deadline) + b.revealWindow;
        }
    }

    function verifyDeadlineOf(uint256 bountyId, uint256 subIndex) public view returns (uint256) {
        (, uint256 closesAt) = revealWindowOf(bountyId, subIndex);
        return closesAt + _bounty(bountyId).revealWindow;
    }

    /// @notice After this time, `finalize` can be called.
    /// FIRST_VALID with a leader: once the leader's verify deadline passes, every earlier commit has
    /// either been settled or expired, so the leader cannot be beaten.
    function settleTimeOf(uint256 bountyId) public view returns (uint256) {
        Bounty storage b = _bounty(bountyId);
        uint256 w = b.revealWindow;
        if (b.win == Win.FIRST_VALID && b.best != 0) {
            return uint256(_subs[bountyId][b.best - 1].committedAt) + 2 * w;
        }
        return uint256(b.deadline) + 2 * w;
    }

    /// @notice Helper for frontends: the commit hash a solver should submit.
    function commitHashOf(uint256 bountyId, address solver, bytes calldata netlist, bytes32 salt)
        external
        pure
        returns (bytes32)
    {
        return keccak256(abi.encode(bountyId, solver, keccak256(netlist), salt));
    }

    // ================================================================ internal

    function _bounty(uint256 id) internal view returns (Bounty storage) {
        if (id >= _bounties.length) revert UnknownBounty();
        return _bounties[id];
    }

    function _sub(uint256 bountyId, uint256 idx) internal view returns (Submission storage) {
        if (idx >= _subs[bountyId].length) revert UnknownSubmission();
        return _subs[bountyId][idx];
    }

    function _maybeLead(Bounty storage b, uint256 bountyId, uint256 idx, Submission storage s) internal {
        if (b.best == 0) {
            b.best = uint32(idx + 1);
        } else {
            uint256 cur = b.best - 1;
            if (b.win == Win.FIRST_VALID) {
                if (idx >= cur) return; // an earlier commit is already the leader
            } else {
                uint32 curGates = _subs[bountyId][cur].gateCount;
                if (s.gateCount > curGates || (s.gateCount == curGates && idx >= cur)) return;
            }
            b.best = uint32(idx + 1);
        }
        emit NewLeader(bountyId, idx, s.gateCount);
    }
}
