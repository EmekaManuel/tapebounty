// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ITapeOutFactory, ITapeOutCircuits} from "./interfaces/ITapeOut.sol";
import {TableStore} from "./lib/TableStore.sol";
import {BoardBase} from "./BoardBase.sol";

/// @title TapeBounty RecordRace
/// @notice One circuit, one target, open until solved. Every verified circuit smaller than the record is paid
/// immediately for the improvement.
///
/// Payout: cumulative(g) = pool * (1/g - 1/ref) / (1/target - 1/ref). Each record earns the difference between
/// its cumulative value and the previous one. Later gates earn more, and splitting an improvement into small
/// steps earns exactly the same total. A further 10% goes to whoever reaches the target.
///
/// Copying: a commit must be `minAge` old before it is revealed. Solvers wait, THEN tape out and reveal, so
/// anyone copying the newly public netlist is at least `minAge` behind.
///
/// Limits: posters can compete in their own race, and an unreachable target locks the remaining reward until
/// the poster relaxes it (one day's notice, and only to a target still below the record).
contract RecordRace is BoardBase {
    using TableStore for address;

    enum Status { NONE, COMMITTED, REVEALED, RECORD, STALE, INVALID }

    struct Race {
        address poster;
        address token;
        uint96 reward;
        uint96 pool; // paid for improvements between `ref` and `target`
        uint96 bonus; // paid for reaching the target
        uint96 paidOut; // gross, including fees
        uint8 nIn;
        uint8 nOut;
        uint16 feeBps;
        bool solved;
        uint32 ref;
        uint32 target;
        uint32 record;
        uint32 startGates;
        uint32 minAge;
        uint64 createdAt;
        uint32 pendingTarget;
        uint64 relaxAt;
        address table;
        string metadataURI;
    }

    struct Entry {
        address solver;
        uint64 committedAt;
        Status status;
        uint32 gates;
        uint32 checkedUpTo;
        bytes32 commitHash;
        address cpu;
        uint256 circuitId;
    }

    /// @dev Kept on chain because X Layer's public RPC limits log queries to 100 blocks.
    struct Record {
        address solver;
        uint64 at;
        uint32 gates;
        uint32 previous;
        uint96 paid; // after fee
        bool finisher;
        address cpu;
        uint256 circuitId;
    }

    struct Params {
        address token;
        uint96 reward;
        uint8 nIn;
        uint8 nOut;
        uint32 startGates;
        uint32 target;
        uint32 minAge;
        string metadataURI;
    }

    uint256 public constant BONUS_BPS = 1_000;
    uint32 public constant MIN_AGE = 5 minutes;
    uint32 public constant MAX_AGE = 1 days;
    uint64 public constant RELAX_NOTICE = 1 days;

    Race[] internal _races;
    mapping(uint256 => Entry[]) internal _entries;
    mapping(uint256 => Record[]) internal _records;

    event RaceCreated(uint256 indexed raceId, address indexed poster, address token, uint96 reward, uint32 start, uint32 target);
    event Committed(uint256 indexed raceId, uint256 indexed entry, address indexed solver);
    event Revealed(uint256 indexed raceId, uint256 indexed entry, uint32 gates);
    event Checked(uint256 indexed raceId, uint256 indexed entry, uint32 checkedUpTo);
    event Invalid(uint256 indexed raceId, uint256 indexed entry, uint32 row);
    event Stale(uint256 indexed raceId, uint256 indexed entry);
    event NewRecord(uint256 indexed raceId, uint256 indexed entry, address indexed solver, uint32 gates, uint256 paid);
    event Solved(uint256 indexed raceId, address indexed solver);
    event RelaxAnnounced(uint256 indexed raceId, uint32 target, uint64 at);
    event Relaxed(uint256 indexed raceId, uint32 target);

    error UnknownRace();
    error UnknownEntry();
    error AlreadySolved();
    error NotPoster();
    error NotSolver();
    error WrongStatus();
    error CommitTooFresh();
    error NotCircuitOwner();
    error CommitMismatch();
    error ShapeMismatch();
    error Stateful();
    error NotAnImprovement();
    error TooEarly();

    constructor(ITapeOutFactory f, address cpu, address t, uint256 fee) BoardBase(f, cpu, t, fee) {}

    function createRace(Params calldata p, bytes calldata table) external payable nonReentrant returns (uint256 id) {
        if (p.nIn == 0 || p.nIn > 12 || p.nOut == 0 || p.nOut > 64 || p.reward == 0) revert BadParams();
        if (p.target == 0 || p.startGates <= p.target) revert BadParams();
        if (p.minAge < MIN_AGE || p.minAge > MAX_AGE) revert BadParams();
        _checkMetadata(p.metadataURI);
        uint256 size = (uint256(1) << p.nIn) * ((uint256(p.nOut) + 7) / 8);
        if (table.length != size || size > TableStore.MAX_LEN) revert BadParams();
        _escrow(p.token, p.reward);

        id = _races.length;
        Race storage r = _races.push();
        r.poster = msg.sender;
        r.token = p.token;
        r.reward = p.reward;
        r.bonus = uint96((uint256(p.reward) * BONUS_BPS) / 10_000);
        r.pool = p.reward - r.bonus;
        r.nIn = p.nIn;
        r.nOut = p.nOut;
        r.feeBps = feeBps;
        r.ref = p.startGates;
        r.record = p.startGates;
        r.startGates = p.startGates;
        r.target = p.target;
        r.minAge = p.minAge;
        r.createdAt = uint64(block.timestamp);
        r.table = TableStore.write(table);
        r.metadataURI = p.metadataURI;
        emit RaceCreated(id, msg.sender, p.token, p.reward, p.startGates, p.target);
    }

    function commit(uint256 id, bytes32 hash) external returns (uint256 entry) {
        if (_race(id).solved) revert AlreadySolved();
        entry = _entries[id].length;
        Entry storage e = _entries[id].push();
        e.solver = msg.sender;
        e.committedAt = uint64(block.timestamp);
        e.status = Status.COMMITTED;
        e.commitHash = hash;
        emit Committed(id, entry, msg.sender);
    }

    function reveal(uint256 id, uint256 entry, address cpu, uint256 circuitId, bytes32 salt) external {
        Race storage r = _race(id);
        Entry storage e = _entry(id, entry);
        if (r.solved) revert AlreadySolved();
        if (e.solver != msg.sender) revert NotSolver();
        if (e.status != Status.COMMITTED) revert WrongStatus();
        if (block.timestamp < uint256(e.committedAt) + r.minAge) revert CommitTooFresh();
        _requireGenuineCpu(cpu);
        ITapeOutCircuits c = ITapeOutCircuits(cpu);
        if (c.ownerOf(circuitId) != msg.sender) revert NotCircuitOwner();
        bytes memory nl = c.netlist(circuitId);
        if (commitHashOf(id, msg.sender, keccak256(nl), salt) != e.commitHash) revert CommitMismatch();
        (uint32 nIn, uint32 nOut, uint32 nState, uint32 gates) = c.circuitInfo(circuitId);
        if (nIn != r.nIn || nOut != r.nOut) revert ShapeMismatch();
        if (nState != 0) revert Stateful();
        _requirePlainNand(nl, gates);
        if (gates >= r.record) revert NotAnImprovement();
        e.cpu = cpu;
        e.circuitId = circuitId;
        e.gates = gates;
        e.status = Status.REVEALED;
        emit Revealed(id, entry, gates);
    }

    /// @notice Checks the next `count` cases. Anyone may call. Completing the last case pays the solver.
    function verifyChunk(uint256 id, uint256 entry, uint32 count) external nonReentrant returns (Status) {
        Race storage r = _race(id);
        Entry storage e = _entry(id, entry);
        if (e.status != Status.REVEALED) revert WrongStatus();
        if (r.solved || e.gates >= r.record) {
            e.status = Status.STALE;
            emit Stale(id, entry);
            return Status.STALE;
        }
        uint256 rows = uint256(1) << r.nIn;
        uint256 end = uint256(e.checkedUpTo) + count;
        if (end > rows) end = rows;
        (bool ok, uint256 at) = _checkRows(e.cpu, e.circuitId, r.table, r.nIn, r.nOut, e.checkedUpTo, end);
        e.checkedUpTo = uint32(at);
        if (!ok) {
            e.status = Status.INVALID;
            emit Invalid(id, entry, uint32(at));
        } else {
            emit Checked(id, entry, uint32(at));
            if (at == rows) _newRecord(r, id, e, entry);
        }
        return e.status;
    }

    function _newRecord(Race storage r, uint256 id, Entry storage e, uint256 entry) internal {
        uint32 prev = r.record;
        bool done = e.gates <= r.target;
        uint256 gross = _cumulative(r, e.gates) - _cumulative(r, prev);
        if (done) gross += r.bonus;
        uint256 fee = (gross * r.feeBps) / 10_000;
        r.record = e.gates;
        r.paidOut += uint96(gross);
        r.solved = done;
        e.status = Status.RECORD;
        feesAccrued[r.token] += fee;
        _records[id].push(
            Record(e.solver, uint64(block.timestamp), e.gates, prev, uint96(gross - fee), done, e.cpu, e.circuitId)
        );
        emit NewRecord(id, entry, e.solver, e.gates, gross - fee);
        if (done) emit Solved(id, e.solver);
        _pay(r.token, e.solver, gross - fee);
    }

    /// @dev pool * (1/g - 1/ref) / (1/target - 1/ref) in integers. Exactly `pool` at the target, so no dust.
    function _cumulative(Race storage r, uint32 g) internal view returns (uint256) {
        uint256 x = g < r.target ? r.target : g;
        return (uint256(r.pool) * (r.ref - x) * r.target) / (x * (r.ref - r.target));
    }

    /// @notice What a verified circuit with `gates` gates would be paid right now, after the fee.
    function quote(uint256 id, uint32 gates) external view returns (uint256) {
        Race storage r = _race(id);
        if (r.solved || gates >= r.record) return 0;
        uint256 gross = _cumulative(r, gates) - _cumulative(r, r.record);
        if (gates <= r.target) gross += r.bonus;
        return gross - (gross * r.feeBps) / 10_000;
    }

    /// @notice The poster may make the target easier, never harder, and never withdraw.
    function announceRelax(uint256 id, uint32 target) external {
        Race storage r = _race(id);
        if (msg.sender != r.poster) revert NotPoster();
        if (r.solved) revert AlreadySolved();
        if (target <= r.target || target >= r.record) revert BadParams();
        r.pendingTarget = target;
        r.relaxAt = uint64(block.timestamp) + RELAX_NOTICE;
        emit RelaxAnnounced(id, target, r.relaxAt);
    }

    function applyRelax(uint256 id) external {
        Race storage r = _race(id);
        if (r.solved) revert AlreadySolved();
        if (r.relaxAt == 0 || block.timestamp < r.relaxAt) revert TooEarly();
        uint32 target = r.pendingTarget;
        r.pendingTarget = 0;
        r.relaxAt = 0;
        if (target >= r.record) return; // the record already passed it, so keep the original target
        // Restart the curve from the current record with exactly the money that is left.
        r.pool = r.reward - r.paidOut - r.bonus;
        r.ref = r.record;
        r.target = target;
        emit Relaxed(id, target);
    }

    function commitHashOf(uint256 id, address solver, bytes32 netlistHash, bytes32 salt) public view returns (bytes32) {
        return keccak256(abi.encode(address(this), id, solver, netlistHash, salt));
    }

    function raceCount() external view returns (uint256) {
        return _races.length;
    }

    function getRace(uint256 id) external view returns (Race memory) {
        return _race(id);
    }

    function getEntries(uint256 id) external view returns (Entry[] memory) {
        return _entries[id];
    }

    function getEntry(uint256 id, uint256 i) external view returns (Entry memory) {
        return _entry(id, i);
    }

    function entryCount(uint256 id) external view returns (uint256) {
        return _entries[id].length;
    }

    /// @notice Paged, because anyone can add entries cheaply.
    function getEntriesPage(uint256 id, uint256 start, uint256 n) external view returns (Entry[] memory page) {
        uint256 len = _entries[id].length;
        if (start >= len) return page;
        if (n > len - start) n = len - start;
        page = new Entry[](n);
        for (uint256 i; i < n; i++) page[i] = _entries[id][start + i];
    }

    function getRecords(uint256 id) external view returns (Record[] memory) {
        return _records[id];
    }

    function getTable(uint256 id) external view returns (bytes memory) {
        address t = _race(id).table;
        return t.read(0, t.length());
    }

    function _race(uint256 id) internal view returns (Race storage) {
        if (id >= _races.length) revert UnknownRace();
        return _races[id];
    }

    function _entry(uint256 id, uint256 i) internal view returns (Entry storage) {
        if (i >= _entries[id].length) revert UnknownEntry();
        return _entries[id][i];
    }
}
