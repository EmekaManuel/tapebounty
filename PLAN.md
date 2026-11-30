# TapeBounty: build plan

> Working name. A bounty market for TapeOut circuits on X Layer.
> Target: X Layer TapeOut Accelerate. Submit by **Mon Dec 7, 2026, 23:59 UTC** (plan to submit by 18:00 UTC).

---

> **Update, Nov 30:** the lead feature is now **Record race** (see README): pay for every verified improvement, with BEM
> rewards, on-chain record history, a leaderboard and an agent CLI. Positioning: *any person, agent or swarm can search;
> TapeBounty verifies and pays.* The "space is empty" claim below is outdated: TapeSwarm and TapeSlop now overlap.

## 1. One-line pitch

**Builders post what a circuit must do, designers compete to tape it out, and an X Layer contract checks the circuit with TapeOut's `eval()` and pays the winner automatically.**

People can now commission logic and verify it on chain. Nobody has to trust a freelancer, and the buyer pays only for a circuit that is proven to work.

## 2. Why this idea

- **The problem is real and close at hand.** All ~40 projects in this hackathon needed custom circuits. Most teams aren't circuit designers, so they write circuits by hand or use trivial ones (BBBFi's circuit #1 only outputs 1 for input `0x0f`).
- **The space is empty.** Hardline compiles circuits and ForgeOut optimizes them, but neither is a *market*. TapeOut's own circuit market (`0xd89f…75DB`, 1% fee) sells circuits that already exist. It doesn't commission new ones.
- **A circuit arena already exists.** `neromtoobad/nand-arena` runs a bot league where bots are NAND/LATCH circuits refereed on chain. That rules out the arena idea and confirms the bounty pivot.
- **It's native to TapeOut.** The verification itself is TapeOut evaluating a circuit. Without TapeOut the product doesn't exist.

## 3. Users, reach, and retention

| Side | Who | How to reach them | Why they keep coming back |
|---|---|---|---|
| **Requesters (demand)** | TapeOut app builders: this hackathon's teams, future teams, Web3 projects that want logic anyone can audit (allowlists, fee tiers, risk rules, game logic) | DM the ~40 teams listed on the hackathon page, TapeOut Telegram/X, ecosystem partnerships (Hardline, ForgeOut, TapeKit) | Each new feature or rule change is another bounty. Paying for verified results costs less than learning NAND design. |
| **Solvers (supply)** | Circuit hobbyists, EE/FPGA students, Hardline/ForgeOut users, competitive programmers | TapeOut community, EE subreddits and Discords, "NAND golf" challenges on X | Bounty income, an on-chain record of wins, a leaderboard |

## 4. Revenue model

1. **Platform fee:** 5% of each paid bounty. Refunds of unclaimed bounties are free.
2. **Posting fee:** a flat ~1 USD₮0 per bounty to deter spam.
3. **Transistor sales:** we run our own TapeOut processor ("TapeBounty CPU"). Solvers mint NAND transistors from it to tape out solutions, and each gate burns one. Mint revenue goes to us as the processor creator through `withdraw()`.
4. **Premium (roadmap, mention in the pitch):** featured or private bounties, a paid **Verified Equivalence** attestation (off-chain SAT check plus a signed on-chain attestation), and a managed "circuit design as a service" tier with curated solvers.

**Why requesters pay:** the escrow pays only for a circuit that passes verification on chain. There's no counterparty risk and no need to hire someone who knows NAND.

---

## 5. Facts about TapeOut this plan relies on

> **Verified 2026-11-29 on a mainnet fork (`contracts/test/Spike.fork.t.sol`, 5/5 passing).** Changes from the third-party docs:
> - The factory was upgraded. `createCPU(...)` is now **nonpayable and charges BEM** (`0x60e62Efa9405d6873C5deaBD4E6CC91c25363952`, 8 decimals). The deploy fee is 0.1 BEM.
> - On new CPUs, `transistors.mint(id, n)` is **nonpayable and charges BEM**: `n × mintPrice + 0.01 BEM` per call. Approve the transistors contract first.
> - `tapeout` still takes exactly 0.0013 OKB (`TAPEOUT_FEE()`).
> - Measured eval gas: 10 gates = 55k, 100 = 257k, 500 = 1.16M, 1,000 = 2.28M, i.e. **about 33k + 2.25k per gate**. Gas price is about 0.02 gwei.
> - eval works when called from a third-party contract, and LSB-first packing is confirmed.
> - **Revenue impact:** our CPU's transistor sales are earned in BEM.

### Original notes (from third-party repos)

Source: third-party repos, mainly `NetLayerLabs/Cerebr/TAPEOUT.md`, plus nand-arena, bbbfi-tapeguard and opengate. **All of it is self-reported, so re-verify on day 1.**

- **Chain:** X Layer mainnet, chain 196. **No TapeOut testnet was found**, so we build against a mainnet fork in Foundry and then deploy to mainnet with small amounts.
- **Factory (UUPS proxy):** `0x1f09daefa827f02cbb40967cc91b259763760761`
  - `createCPU(string name, string symbol, string story, uint256 transistorSupply, uint256 mintPrice) payable returns (address transistors, address circuits)`
  - Deploy fee is 0.0066 OKB (excess is not refunded). `isCPU(address circuits)` checks whether a circuits contract is registered.
- **Transistors (ERC-1155):** `mint(uint256 id, uint256 amount) payable`, with NAND = 0 and LATCH = 1. Cost is `amount * mintPrice + 0.00066 OKB` per call.
- **Circuits (ERC-721, one contract per CPU):**
  - `tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256 id)`. The fee must be exactly 0.0013 OKB, and it burns one NAND per gate.
  - `eval(uint256 id, bytes inputs) returns (bytes)` is a **view function anyone can call** (no access control). Bits are packed LSB-first: `bit i = (b[i>>3] >> (i&7)) & 1`. It reverts with "has latch: use step" if the circuit has state.
  - `circuitInfo(id) returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount)`. **The gate count is flattened through REFs**, so it can be trusted for optimization bounties.
  - `netlist(id) returns (bytes)`, which is the raw netlist as submitted.
- **Netlist encoding:**
  - NAND is `00 a:u24 b:u24`, LATCH is `01 d:u24`, REF is `02 cpu:20B id:u64 nIns:u8 nOut:u8 ins:u24*n`.
  - Signals 0 and 1 are constants and inputs start at 2. The circuit's outputs are the last `nOut` signals.
- **Gas:**
  - eval costs roughly **50k + 2.5k per gate** (100 gates ≈ 274k, 1,000 gates ≈ 2.33M).
  - Tape-out costs about 210k + 2.9k per gate.
  - The block gas limit is about 210M.

---

## 6. Product mechanics

### 6.1 Bounty modes

Every bounty fixes `nIn` and `nOut`, and solutions must be **combinational**, meaning `nState == 0` (stateful LATCH specs are on the roadmap).

**Mode T: truth table (MVP, deterministic).** Supports `nIn ≤ 12`, i.e. up to 4,096 rows.
- The spec is the full truth table, stored on chain using SSTORE2.
- Verification runs **every input** through `eval()`, split into chunks across several transactions. The check is exhaustive, so the result is deterministic.
- The requester never writes a table by hand. The UI builds it from one of three sources:
  1. a JS reference function, e.g. `(x) => popcount(x) >= 3 ? 1 : 0`;
  2. an editable grid;
  3. an existing reference circuit, by evaluating it on every input.

**Mode R: reference circuit, any width (stretch goal; cut first if behind).**
- The spec is a reference circuit `(cpu, id)`, usually a large unoptimized one. The goal is a smaller equivalent.
- At reveal, the circuit is checked against 32 pseudo-random vectors seeded by `blockhash`.
- A **48-hour challenge window** follows. Anyone can submit an input `x` where `eval(ref, x) != eval(sol, x)`. The contract checks it on chain, rejects the submission, and pays the challenger the solver's bond.
- This is a complete fraud proof: the contract can check any claimed counterexample itself, so no oracle is needed.

### 6.2 How winners are chosen

- **FIRST_VALID:** the earliest-committed submission that passes verification wins.
- **BEST_GATES:** submissions are sealed until the deadline. After it, the lowest `gateCount` wins, with ties going to the earliest commit. A gate cap is optional.

### 6.3 Stopping copied solutions (commit → tape out → reveal)

A taped-out netlist is public, so the order of steps matters:

1. **Commit before taping out.** The solver submits `commitHash = keccak256(netlistBytes, solver, salt)`.
2. **Tape out**, then **reveal** `(cpu, circuitId, salt)`. The contract checks that:
   - `factory.isCPU(cpu)`;
   - `keccak256(netlist(circuitId), msg.sender, salt) == commitHash`;
   - `nState == 0`, and `nIn` and `nOut` match the spec.
3. **Results by mode:**
   - In FIRST_VALID, a copier can only commit *after* the original netlist became public, so the copier always loses on commit time.
   - In BEST_GATES, reveals are only allowed after the deadline, so nobody can tweak someone else's solution before the deadline.
4. **Reveal windows:**
   - FIRST_VALID: a commit expires if it isn't revealed within 24 hours.
   - BEST_GATES: there is a 24-hour reveal window after the deadline.

### 6.4 Finishing a bounty

- **FIRST_VALID:** once a submission is verified, payout waits until every earlier commit's reveal window has closed. Then `finalize()` pays the earliest-committed valid submission.
- **BEST_GATES:** after the reveal window closes, `finalize()` pays the best verified submission.
- **No winner by the deadline:** the requester calls `refund()`. The posting fee is kept.
- **Payout:** reward minus the 5% fee goes to the solver, and the fee goes to the treasury.

---

## 7. Smart contracts (Foundry, Solidity ^0.8.24)

```
contracts/
  src/
    ITapeOut.sol          // ICircuits: eval, circuitInfo, netlist, ownerOf; IFactory: isCPU
    BountyBoard.sol       // core
    TableStore.sol        // SSTORE2 write/read of truth tables
    lib/BitPack.sol       // LSB-first pack/unpack helpers
  test/
    BountyBoard.fork.t.sol  // fork X Layer mainnet, real factory + real eval
  script/
    DeployCPU.s.sol       // createCPU for "TapeBounty CPU"
    DeployBoard.s.sol
```

### 7.1 BountyBoard interface (draft)

```solidity
enum Mode { TRUTH_TABLE, REFERENCE }
enum Win  { FIRST_VALID, BEST_GATES }

struct Bounty {
  address requester; address token;   // token = address(0) for OKB
  uint96  reward;    uint32 nIn; uint32 nOut;
  Mode mode; Win win;
  uint32 maxGates;                     // 0 = no cap
  uint64 deadline;
  address table;                       // SSTORE2 pointer (Mode T)
  address refCpu; uint256 refId;       // Mode R
  string  metadataURI;                 // title/description JSON (DeWEB or IPFS)
  uint256 winner;                      // submission id
  bool    settled;
}

struct Submission {
  uint256 bountyId; address solver; bytes32 commit; uint64 committedAt;
  address cpu; uint256 circuitId; uint32 gateCount;
  uint32  checkedUpTo;                 // chunked verification progress
  bool    revealed; bool valid; bool rejected;
}

function createBounty(BountyParams calldata p, bytes calldata table) external payable returns (uint256);
function commit(uint256 bountyId, bytes32 commitHash) external returns (uint256 subId);
function reveal(uint256 subId, address cpu, uint256 circuitId, bytes32 salt) external payable; // bond for Mode R
function verifyChunk(uint256 subId, uint32 count) external;  // anyone can call; Mode T exhaustive
function challenge(uint256 subId, bytes calldata input) external; // Mode R fraud proof
function finalize(uint256 bountyId) external;
function refund(uint256 bountyId) external;

event BountyCreated(uint256 indexed id, address indexed requester, uint96 reward, Mode mode, Win win);
event Committed(uint256 indexed bountyId, uint256 indexed subId, address solver);
event Revealed(uint256 indexed subId, address cpu, uint256 circuitId, uint32 gateCount);
event ChunkVerified(uint256 indexed subId, uint32 upTo, bool ok);
event Finalized(uint256 indexed bountyId, uint256 indexed subId, address solver, uint256 payout);
```

### 7.2 Verification gas budget

`gas ≈ rows × (50k + 2.5k × gates)`. Measure the real numbers on day 1.

| Spec | Gates | Rows | Gas (est.) | Transactions at 30M gas each |
|---|---|---|---|---|
| 6-in rule | 40 | 64 | ~9.6M | 1 |
| 8-in rule | 80 | 256 | ~64M | 3 |
| 12-in rule | 200 | 4,096 | ~2.2B | ~75 (keeper needed, or use Mode R) |

- **MVP limit:** cap Mode T at `nIn ≤ 10` in the UI, and send wider specs to Mode R.
- **Who pays for verification:** a keeper script calls `verifyChunk` until verification completes. A 0.5% verification fee from the reward can refund it later.

### 7.3 Contract tests (fork)

- [ ] Create a CPU, mint NAND, tape out a known circuit (XOR made of 4 NANDs), and check `eval` against a truth table.
- [ ] The happy path for FIRST_VALID and BEST_GATES.
- [ ] Copy attack: a later commit with the same netlist loses.
- [ ] Wrong `nIn`/`nOut`, a circuit with LATCH, a CPU that isn't registered, and a hash mismatch all revert.
- [ ] Chunked verification stops at the first mismatch and marks the submission invalid.
- [ ] Refund after the deadline with no valid submission. A double finalize reverts.
- [ ] The fee split is exact for both OKB and USD₮0.

---

## 8. Frontend

A static Vite + React + viem/wagmi app with OKX Wallet first. It must be a pure static build so it can be **published to DeWEB**.

| Page | What it does |
|---|---|
| **Explore** | List open bounties with reward, mode, deadline and number of solvers. Filter by status. |
| **Post bounty** | The spec builder: choose `nIn`/`nOut`, then define behavior with a JS function, a grid, or a reference circuit ID. Shows a preview of the generated truth table, then reward, token, mode and deadline, then a single transaction to create the bounty. *Optional:* an LLM assistant turns plain English into a JS reference function, which the user confirms against the table. |
| **Bounty detail** | Spec, truth table viewer, submissions with their status (committed, revealed, verifying, valid or invalid), and a countdown. |
| **Solve** | Paste or upload a netlist, or build one in a minimal gate editor. **A local simulator checks it against the truth table before spending gas.** Then a guided 3-step flow: commit → mint NAND and tape out → reveal. Accepts netlists exported from Hardline and ForgeOut. |
| **Proof page** | For each settled bounty: spec hash, circuit ID, netlist, transaction links, and a "re-verify in browser" button that re-runs every row through `eval` over RPC. |
| **Leaderboard / profile** | Solvers ranked by bounties won, total earned and gates saved. |

**Off-chain scripts (Node):**
- `keeper.ts`: watches `Revealed` events and drives `verifyChunk`.
- `watchtower.ts` (Mode R): checks submissions for equivalence by random simulation, or a SAT check for small widths, and auto-calls `challenge()` when it finds a counterexample.
- `notify.ts`: sends alerts through TapeSend, falling back to a Telegram bot.

**Indexing:** for the MVP, read events directly over RPC from the client. Add a lightweight indexer later.

---

## 9. Ecosystem integration (historical plan, not a list of what is built)

> **Do not copy this table into the submission.** As of Nov 30, DeWEB and TapeSend are not integrated, REF circuits are
> rejected for security, and Hardline and ForgeOut have no integration. The README's table is accurate.


| TapeOut feature | How we use it |
|---|---|
| Factory `createCPU` | Our own processor, "TapeBounty CPU", which also earns revenue from transistor sales |
| Transistors + `tapeout` | Every solution is a real taped-out circuit |
| `eval()` called from a contract | The verifier at the core of the product. It is what moves the money. |
| `circuitInfo().gateCount` | Trusted gate counts for optimization bounties |
| REF elements | Solvers can build on existing circuits, and gate counts stay honest because they're flattened |
| Circuit market | Roadmap: winning circuits can be listed for resale or licensing |
| DeWEB | The frontend is published as a DeWEB site |
| TapeSend | Notifications for new bounties and payouts *(confirm the API on day 1)* |
| Hardline / ForgeOut | Accepted as solver toolchains, which helps us recruit solvers |

---

## 10. Day-by-day schedule

| Day | Date | Goal | Done when |
|---|---|---|---|
| 1 | Sun Nov 29 | **De-risk.** Fork chain 196 in Foundry, create a test CPU, mint NAND, tape out XOR, call `eval` from a contract, measure gas. Find the USD₮0 address on X Layer, the DeWEB publishing steps and the TapeSend docs. | `forge test` passes against the real factory, and the gas numbers are written into §7.2 |
| 2 | Mon Nov 30 | BountyBoard: create, TableStore, commit and reveal with all checks | Unit and fork tests for those pass |
| 3 | Tue Dec 1 | verifyChunk, finalize (both win types), refund, fees. Deploy TapeBounty CPU and BountyBoard to **mainnet**. | The contracts are live, and a hand-run bounty pays out on mainnet |
| 4 | Wed Dec 2 | Frontend scaffold, wallet connection, Explore, Bounty detail, Post bounty with the JS-function spec builder | A bounty can be posted from the UI |
| 5 | Thu Dec 3 | Solve flow (netlist import, local simulator, commit → tape out → reveal), keeper script, proof page | **The whole journey works in the UI end to end.** If behind schedule, cut Mode R here. |
| 6 | Fri Dec 4 | Publish to DeWEB. Seed 4–5 real bounties, budget ~150–300 USD₮0. DM 10+ hackathon teams to post their real circuit needs. Optionally Mode R and challenge. | The DeWEB URL is live, and at least one bounty was posted by someone other than us |
| 7 | Sat Dec 5 | Real solvers attempt bounties. Fix bugs. TapeSend or Telegram notifications, leaderboard, UI polish. | At least 2 bounties paid out on mainnet to solvers other than us |
| 8 | Sun Dec 6 | Record and edit the demo video, write the submission text, write the README | The video is under 3:00 and the description is final |
| 9 | Mon Dec 7 | Buffer. Final checks of every link and address. **Submit by 18:00 UTC.** | The form is submitted |

**What to cut, in order, if behind:** Mode R/challenge → LLM spec assistant → gate editor (keep netlist paste) → TapeSend (use Telegram) → leaderboard.
**Never cut:** Mode T, commit/reveal, payout on mainnet, the proof page, the DeWEB deploy.

---

## 11. Demo video (≤ 3:00)

| Time | Shot |
|---|---|
| 0:00–0:20 | **Problem.** "Every TapeOut app needs custom circuits, and most builders can't design NAND logic." Show the hackathon project list. |
| 0:20–0:50 | **Post.** A requester types `fee tier = 3 if volume ≥ 200 and holder, …` as a JS function. The truth table appears and 50 USD₮0 goes into escrow. |
| 0:50–1:40 | **Solve.** A solver pastes a netlist from Hardline/ForgeOut and the local simulator shows all rows passing. Then commit → tape out → reveal. |
| 1:40–2:10 | **Verify and pay.** Chunked `eval` verification runs on chain, a progress bar fills, and the payout lands. Open the proof page and re-verify in the browser. |
| 2:10–2:35 | **Business.** Users on both sides, the 5% fee, transistor revenue, premium attestations. Real numbers: bounties posted and paid, number of solvers. |
| 2:35–3:00 | **TapeOut usage.** Our own CPU, `eval` as the arbiter, `gateCount`, DeWEB, TapeSend. Roadmap: Mode R fraud proofs, stateful specs, a circuit-licensing market. |

---

## 12. Submission form answers (draft)

- **Product:** TapeBounty is a bounty market for TapeOut circuits. Requesters escrow a reward against a spec. Solvers tape out circuits, and an X Layer contract verifies them on every input using TapeOut `eval()` before paying out automatically.
- **Target users and reach:** TapeOut and X Layer app builders who need logic anyone can audit, and circuit designers or EE students who want paid work. Reach builders through ecosystem channels and direct outreach to hackathon teams, and solvers through Hardline/ForgeOut and EE communities.
- **Revenue:** a 5% fee on paid bounties, posting fees, NAND sales from our processor, and premium attestations and private bounties.
- **Why users pay and stay:** requesters pay only for circuits proven correct on chain, with no hiring and no trust needed. Each new rule is a new bounty. Solvers earn money and build an on-chain record of wins.
- **TapeOut features used:** see the README, not §9.
- **Contracts:** TapeBounty CPU circuits `0x…`, transistors `0x…`, BountyBoard `0x…`, plus example winning circuit IDs. *Fill these in after the day 3 deploy.*
- **Access link:** the DeWEB URL plus a web mirror.

---

## 13. Risks and open questions

| Risk | Mitigation |
|---|---|
| The TapeOut facts are third-party claims | Day 1 fork tests against the real factory before any other work |
| Gas per eval is higher than estimated | Lower the `nIn` cap for Mode T, chunk verification more finely, use Mode R for wide specs |
| Few requesters during the event | Seed our own bounties, offer to fund other teams' first bounty, turn TapeOut's own example circuits into bounties |
| Few solvers | Ship starter bounties that are easy (XOR, majority, comparator) plus a "NAND golf" bounty with a gate-count leaderboard. Post on X. |
| Protocol fees are upgradeable and owner-controlled | Read `readFees()` live in the UI and never hard-code fees |
| The bit packing doesn't match | Shared `BitPack` lib, a JS mirror, and a fork test with an asymmetric circuit |
| The DeWEB or TapeSend workflow is unclear | Ask in the TapeOut Telegram on day 1. Fall back to a web mirror plus a Telegram bot. |

**Open questions to answer on day 1:**
1. The USD₮0 token address on X Layer, and whether TapeOut has a testnet deployment (chain 1952?).
2. The DeWEB publishing flow and cost: container creation, domain binding.
3. Whether TapeSend has an API that contracts or scripts can use.
4. The actual X Layer gas price, to turn the §7.2 gas numbers into a cost in dollars.

---

## 14. Roadmap (for the pitch's "long-term growth" story)

1. **Mode R** fraud-proof bounties for circuits of any width.
2. **Stateful specs:** LATCH circuits verified with `step()` over sequences of inputs.
3. **Licensing:** winning circuits listed on the TapeOut circuit market, plus royalties when other circuits REF them.
4. **Tournament bounties:** circuits compete against each other, and the reward goes to the best performer.
5. **Private bounties** for companies, verified equivalence attestations, and an SDK so other apps can open bounties programmatically.
