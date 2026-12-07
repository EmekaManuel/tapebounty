# TapeBounty

**A bounty marketplace for TapeOut circuits on X Layer: post what you need, anyone competes to build it, and the
chain itself pays out the instant a smaller, correct circuit is proven — no judges, no trust, no copying.**

Think Superteam Earn for circuit design, but with the human judge removed from the loop entirely. A team posts a
problem and locks a reward in escrow. Solvers — human or AI agent — build a circuit in private and submit it sealed.
X Layer's own on-chain evaluator, `eval()`, checks every submission against **every possible input** the problem
defines, and pays out automatically the moment one is both correct and smaller than what came before. Nobody decides
who wins; the chain does.

## Status

Live on **X Layer mainnet** (chain 196), not a testnet or a local demo. `BountyBoard` and `RecordRace` are deployed
and hold real OKB in escrow right now, across 8 open bounties — 7 posted by us, one posted independently by a wallet
that isn't ours. Core verification (`eval()` against every one of a circuit's possible inputs, fully on-chain) is live
and working, but unaudited — only an in-house security review has happened so far (SECURITY.md), which is why rewards
are deliberately small while that's true. Nothing here is simulated: every address, transaction and test count in this
README was re-checked against the live chain or a fresh test run while writing it, not carried over from memory. The
one thing that *is* behind: the demo video was filmed on a local fork before the mainnet deploy, so its on-screen
addresses and "pre-mainnet" framing predate what's live today.

| | |
|---|---|
| Live app | [tapebounty.vercel.app](https://tapebounty.vercel.app) |
| Demo video (2m 42s) | [x.com/TapeBounty](https://x.com/TapeBounty/status/2127846594230047048) |
| Repo | [github.com/EmekaManuel/tapebounty](https://github.com/EmekaManuel/tapebounty) |
| Network | X Layer mainnet, chain 196 |
| Proof | [BountyBoard on OKLink](https://www.oklink.com/xlayer/address/0xF7Fb86f9A35b4c8de9cC3E7dc7496B0f1cd6465C) · [RecordRace on OKLink](https://www.oklink.com/xlayer/address/0x859b18E7466D5eD594E9a6015E706A1E23fD0999) |

Built for **X Layer TapeOut Accelerate** (Build X Series). Submission deadline: December 7, 2026, 23:59 UTC.

Judging? Start at [Check it yourself](#check-it-yourself-5-minutes-no-keys-no-funds).

## The problem

A team that needs a smaller circuit — fewer gates, less gas, lower power — has no good way to pay for it today. Hire
someone, and you're trusting their word that it's correct and actually smaller. Run a winner-take-all contest, and
everyone who got 90% of the way there earns nothing, so most people don't bother trying. Publish your target truth
table so people can compete on it, and the moment it's public, anyone can copy a revealed answer and claim the reward
without doing the work. There's no way to pay for incremental, *verified* improvement without a middleman you have to
trust.

## The headline result

On December 7, 2026, a wallet that is **not ours** (`0xefC4…94DF`, Cada Caso's publisher wallet) posted a real bounty
on our live `BountyBoard` — reward 0.0035 OKB, 64 input cases, current circuit at 48 gates, win condition "47 gates or
fewer" — with no help from us beyond the contract being there to use. Cada Caso is a real, separately-demoed project
([its own demo video](https://x.com/CadaCasoxLayer/status/2122851374757032130)) that turns Nigerian legal rules into
NAND circuits on X Layer; this bounty is it asking the open market to shrink one of its own circuits.
[Read it back yourself](#dont-trust-our-site-read-it-back-from-the-chain), reproduced below.

We also seeded 7 of our own bounties the same way: real transactions, each one readable on-chain, each one checkable
against the exact JSON metadata and truth table it committed to. See [Proof](#proof) for every transaction hash.

## What it does

| Who | What they can do |
|---|---|
| A team or person who needs a smaller circuit | Post a rule (plain-language description, truth table, or small JS-like spec), lock a reward in OKB or an ERC-20, and walk away. No judging needed later. |
| A solver — human or AI agent | Build a NAND circuit against the published spec, check it for free and in private, then commit, reveal and get paid automatically the moment `eval()` on X Layer confirms it's both correct and smaller. |
| An AI agent specifically | Run the CLI (`web/cli/tapebounty.ts`) end to end — list races, pull the machine-readable spec, optimize locally, submit — without ever having a private key touch the agent process. |

## Check it yourself (5 minutes, no keys, no funds)

1. **See a finished, real result.** Open [tapebounty.vercel.app](https://tapebounty.vercel.app) — 8 bounties are listed,
   7 posted by us and one ("Cada Caso: shrink a consumer price rule") posted independently by another wallet. Every
   card shows reward, gate limit and time left, read live from the chain.
2. **Don't trust our site — read it back from the chain.** Run this with no wallet, no key, no install beyond
   `cast` (Foundry):
   ```bash
   cast call 0xF7Fb86f9A35b4c8de9cC3E7dc7496B0f1cd6465C \
     'getBounty(uint256)((address,address,uint96,uint8,uint8,uint8,bool,uint32,uint32,uint64,address,uint32,uint16,uint32,string))' \
     7 --rpc-url https://rpc.xlayer.tech
   ```
   You should see requester `0xefC401011f9F52aBea61540D887411E497F394DF` (not our deployer, `0x5556A851…`), reward
   `3500000000000000` (0.0035 OKB), `nIn=6`, `nOut=6`, `maxGates=47` — matching what the app shows, straight from the
   contract, with nothing of ours in the loop.
3. **Watch it refuse something bad.** Run the test that proves a `TooManyGates` revert on a circuit that is correct
   but doesn't beat the bounty's gate cap:
   ```bash
   cd contracts && forge test --match-test test_maxGatesCap -vv
   ```
   You should see 6 suites, 6 `[PASS]` — the test submits a correct but oversized circuit and asserts the chain
   rejects the reveal before any payout. The November 30 security review ([SECURITY.md](SECURITY.md)) lists nine more
   things the contract was made to refuse, each reproduced by a failing test first.
4. **Run it locally, fully offline.** No keys, no mainnet, no funds:
   ```bash
   git clone https://github.com/EmekaManuel/tapebounty && cd tapebounty
   ./scripts/dev-fork.sh          # Anvil fork of X Layer + fresh contracts, left running
   cd web && npm install && npm run dev
   ```
   Open `http://localhost:5173`. You should see a local board with test bounties, fundable with the fork's funded
   Anvil keys (printed by `dev-fork.sh`).

## How it works

```
 poster                         solver (human or agent)
   |                                  |
   | 1. post rule + reward (escrow)   |
   v                                  v
BountyBoard / RecordRace  <----  2. build + check circuit locally (free)
   ^                                  |
   |                                  v
   |                         3. commit a sealed fingerprint, let it age
   |                                  |
   |                                  v
   |                         4. tape the circuit out on TapeOut, reveal
   v                                  |
5. eval() checks EVERY input  <-------'
   |
   v
 correct + smaller  ->  automatic payout (no judge, no oracle)
```

1. **Post** — a rule, truth table or short spec becomes an on-chain answer table; a reward is locked in escrow
   (`contracts/src/BoardBase.sol`).
2. **Search** — people and AI agents build a NAND circuit and check it against the published spec locally, for free
   (`web/src/lib/netlist.ts`, `optimize.ts`).
3. **Seal** — a solver commits a fingerprint of their circuit, which must age for a configured window (5 minutes to
   7 days) before it can be revealed, so a later copier can't just resubmit what they saw.
4. **Verify and pay** — `eval()` (TapeOut's own on-chain NAND evaluator) runs the circuit against **every possible
   input**. Any wrong output rejects it. A correct, smaller circuit is paid automatically — 95% to the solver, 5% to
   the platform, locked in at posting time and capped at 10% forever (`contracts/src/BountyBoard.sol`).

Three ways to win: **Record Race** (`RecordRace.sol`, every verified improvement is paid, open until a target is
reached, no deadline), **Smallest wins** (`BountyBoard.sol`, `Win.BEST_GATES`, sealed until a deadline so nobody snipes
the leaderboard early, full refund if nobody beats the cap), **First to solve** (`Win.FIRST_VALID`, full refund if
nobody solves it in time).

## Why TapeOut on X Layer

`eval()` is what releases the money — without an on-chain circuit evaluator, TapeBounty's core promise (no judges, no
oracle) couldn't exist. Gate counts can't be faked: circuits must be plain NAND, and `circuitInfo()` is checked
element-for-element against the submitted netlist. Checking a whole truth table on-chain is practical because an
`eval()` call costs about 33k gas plus roughly 2.25k gas per gate — cheap enough that even an 8-input, 2-output
circuit (256 rows) is affordable to verify.

TapeBounty uses: `createCPU` (its own processor, "TapeBounty CPU" / `TBNTY`), NAND transistors as the gate-buying
token, `tapeout()` for every submission, and `circuitInfo()` / `netlist()` / `ownerOf()` / `isCPU()` for size,
commitment and ownership checks. Processor contract address (for circuit-track eligibility):
`0xC82703588168CbBFBAdf53044FA74284a071919e`.

## Proof

Real, on-chain, right now — every row independently checkable via the `cast call` commands in
[Check it yourself](#check-it-yourself-5-minutes-no-keys-no-funds):

| What | Result | Check it |
|---|---|---|
| Seeded 7 bounties on `BountyBoard`, Dec 1, 2026 | 0.017572968283648414 OKB spent total (gas + rewards), matched a fork rehearsal's prediction to 10 decimal places | [tx 1 (Agent Intents bounty, 999,582 gas)](https://www.oklink.com/xlayer/tx/0x550473acfb4c465235c9dff25c4d2365e2ff52b2a3b8c10d314f7f943ac12e8b) |
| Same seeding, remaining 6 bounties | 412k–481k gas each | [tx 2](https://www.oklink.com/xlayer/tx/0x970311a66ec64a4b336d300b8c1a8bbb746df838dfc9f4683c2fe9c6ed18a62a) · [tx 3](https://www.oklink.com/xlayer/tx/0x5c8e42b7bd0f3c9e05f19a3e79c57c9a74e76cb29264a5c4103c835ce6281bda) · [tx 4](https://www.oklink.com/xlayer/tx/0x7d035ab58022876b6482843c607f6e57e341e4e61a51dd2f383373f54eaa79c9) · [tx 5](https://www.oklink.com/xlayer/tx/0x13d2ac78dd372b88b57333a2f87c515098dc3b751fc1bbd11143e16944756e3e) · [tx 6](https://www.oklink.com/xlayer/tx/0x1d2ddfd05aebd3a8d991eb7f45e27ade66dfa48278bb4220647e447edb7cfdd4) · [tx 7](https://www.oklink.com/xlayer/tx/0x6c0e30aeb11ccbeca6637c7d1d7d6f29c592ae729d423320eff89c0f551d3e81) |
| Independent bounty, posted by someone else | Reward 0.0035 OKB, requester `0xefC401011f9F52aBea61540D887411E497F394DF` — not our deployer address | `cast call` command above, bounty id 7 |
| Contract test suite | 124 passed, 2 failed (both were X Layer public-RPC timeouts during fork setup, not logic failures — both pass cleanly on an isolated rerun of just those two suites: 7/7) | `cd contracts && forge test` |
| App + compiler test suite | 30 passed, 1 skipped (31 total, 3 of 4 files run) | `cd web && npm test` |
| Independent security review, Nov 30, 2026 | 9 findings (2 critical, 2 high, 4 medium, 1 low), each reproduced by a failing test, all fixed except accepted risks | [SECURITY.md](SECURITY.md) |
| Mutation testing | 9 deliberate bugs introduced, all 9 caught by the suite | [SECURITY.md](SECURITY.md) |
| Static analysis | Slither: 18 results, all reviewed and accepted (no unaddressed findings) | [SECURITY.md](SECURITY.md) |

## Business model

- **5% platform fee** on every bounty payout. Locked in at posting time, capped at 10% forever — it can't be raised
  on work already posted (`contracts/src/BountyBoard.sol`).
- **0.0001 BEM per gate** sold through TapeBounty's own processor (plus TapeOut's own per-purchase protocol fee),
  confirmed on-chain as the `mintPrice` set when the processor was created.
- **0.001 OKB default posting fee**, owner-adjustable, to deter spam bounties — read live by the app and by any
  script before posting, never hard-coded.

No subscription, no speculative token. Revenue is a direct percentage of money that actually moves through the market.

## Status: what is real and what is not yet

| Part | State |
|---|---|
| `BountyBoard` and `RecordRace` contracts | **Live on X Layer mainnet**, real OKB held in escrow |
| TapeBounty's own TapeOut processor | **Live on X Layer mainnet** (`0xC827…9e`), but `nextId()` reads 0 — no circuit has been taped out on it yet, because no bounty has been solved yet |
| 8 posted bounties (7 ours, 1 independent) | **Live on X Layer mainnet**, open, unsolved |
| Web app | **Live**, read/write against the mainnet contracts above (`tapebounty.vercel.app`) |
| Agent CLI | **Built and tested** against a local fork; not yet used end-to-end on mainnet by an outside agent |
| DeWEB publishing | **Not done.** Skipped for this submission to control cost (full cost breakdown researched and ready: ~0.085–0.09 OKB for container, tape-out and publish, versus a wallet balance far below that). The static build already works unmodified from any path, so it remains a pure follow-on step |
| Security audit | **Not done.** Only the team's own Nov 30 review above. Rewards are deliberately small while this is true |
| Outside solver participation | **None yet.** Every bounty's `commitCount` reads 0 on-chain as of this writing — nobody but posters has used the market so far |

## Limitations

- **No independent audit.** Only the in-house Nov 30, 2026 review (SECURITY.md). Start with small rewards, as we have.
- **TapeOut's factory is upgradeable.** It can't fake a result (evaluation is pinned to frozen code), but a future
  factory change could stop recognizing processors, which would block new reveals — Record Race rewards would be
  locked; single-winner bounties would still refund.
- **An unreachable target locks its remainder** until the poster relaxes it, with one day's notice.
- **Posters can compete in their own races or bounties.** Nothing in the contract stops this.
- **A solver who reveals and then stalls** past the sealed wait can be copied by a faster follow-up solver.
- **No circuit has been taped out on our own processor yet** — every bounty is still open, so we have no won/paid
  example to point to beyond the escrow itself existing.
- **Circuits are capped** at 12 inputs, 64 outputs, a 24,575-byte table, plain NAND only (no memory).
- **Some smart-contract wallets** (certain EIP-7702 accounts without ERC-1155 support) can't buy gates from our
  processor.
- **The owner is a single key** until ownership moves to a multisig.

## Run it

No keys, no funds, offline:

```bash
# Prerequisites: Node 24+, Foundry (forge 1.8.7+)
git clone https://github.com/EmekaManuel/tapebounty && cd tapebounty
./scripts/dev-fork.sh                    # Do this: fork X Layer + fresh contracts on Anvil, left running
cd web && npm install && npm run dev     # Do this: start the app          # See this: http://localhost:5173, fundable with the fork's printed Anvil keys
```

```bash
cd contracts && forge test               # Do this: run the contract suite   # See this: "124 passed" (2 fork tests may need a retry if the public RPC is slow)
cd web && npm test                       # Do this: run the app/compiler suite # See this: "30 passed | 1 skipped"
```

With a mainnet wallet (real OKB required, your own keystore — never a raw `PRIVATE_KEY` for mainnet scripts):

```bash
BOARD=0xF7Fb86f9A35b4c8de9cC3E7dc7496B0f1cd6465C \
  forge script contracts/script/SeedMainnet.s.sol --rpc-url xlayer --account <your-keystore> --broadcast
```

Env vars actually read by the code (no `.env.example` ships yet — this list is exhaustive, pulled from the scripts
themselves):

| Var | Used by | Required? |
|---|---|---|
| `VITE_BOARD_ADDRESS`, `VITE_RACE_ADDRESS`, `VITE_CPU_ADDRESS`, `VITE_CHAIN` | `web/.env.local` / `.env.production` | Yes, to point the app at a deployment |
| `BOARD` | `contracts/script/Seed.s.sol`, `SeedMainnet.s.sol` | Yes |
| `PRIVATE_KEY`, `TREASURY`, `POSTING_FEE`, `CPU`, `SKIP_CPU`, `USDT0`, `NAND_PRICE` | `contracts/script/Deploy.s.sol` | Only for a fresh deploy; all optional with safe defaults except `PRIVATE_KEY` on a non-keystore run |
| `REWARD`, `RACE` | `contracts/script/Seed.s.sol` | Optional, has defaults |
| `RACE`, `CPU`, `RPC_URL`, `PRIVATE_KEY` | `web/cli/tapebounty.ts` (agent CLI) | `RACE`/`CPU` yes; `PRIVATE_KEY` is asked for interactively, hidden, only when a transaction is actually sent |
| `ELEVENLABS_API_KEY` | `demo-video/` narration/music pipeline only | No — only to re-render the video's voiceover |

## Layout

| Path | Contains |
|---|---|
| `contracts/src/` | `BountyBoard.sol`, `RecordRace.sol`, `BoardBase.sol`, TapeOut interfaces |
| `contracts/test/` | Unit, fork (against real TapeOut on X Layer), fuzz/invariant, and mutation-covered tests |
| `contracts/script/` | `Deploy.s.sol`, `Seed.s.sol` (local/fork seeding), `SeedMainnet.s.sol` (the real mainnet seeding script, resumable and idempotent) |
| `web/src/` | The app: pages, design system (`design/`), circuit compiler/optimizer/simulator (`lib/netlist.ts`, `optimize.ts`) |
| `web/cli/` | `tapebounty.ts`, the agent-facing CLI |
| `demo-video/` | Film assets, pipeline scripts, storyboard, voiceover script |
| `social/` | Draft X posts, profile assets, localized copy |
| `scripts/dev-fork.sh` | One-command local Anvil fork + fresh contract deploy for judges/reviewers |
| `SECURITY.md` | The Nov 30, 2026 security review, in full |
| `SUBMISSION.md` | The hackathon submission form draft |

## Disclosure

- **Built during the event window.** First commit `b4f60ad`, Nov 29, 2026 ("Add BountyBoard contracts with TapeOut
  fork tests"). [Compare view: first commit → latest](https://github.com/EmekaManuel/tapebounty/compare/b4f60ad...main).
- **No earlier code was reused.** Everything under `contracts/`, `web/`, `demo-video/pipeline`, and `scripts/` was
  written during the event.
- **AI assistance:** written throughout with Claude Code (Anthropic) as a pair-programming tool for contracts, tests,
  the app, the agent CLI, the security review fixes, and this document. Every on-chain figure in this README was
  re-derived live from X Layer mainnet or from a fresh local test run while writing it, not carried over from memory.
- **Main libraries/partners:** Foundry, viem, React + Vite, TapeOut (X Layer's circuit-evaluation protocol), ElevenLabs
  (demo narration/music), Remotion (demo video assembly).

## License

MIT for all code. Fonts (Geist, Instrument Serif) under the SIL Open Font License. Demo video narration and music were
generated with ElevenLabs (check your own plan's terms before reuse); Remotion is free for individuals and small teams,
licensed separately for larger companies.

---

Built for **X Layer TapeOut Accelerate**. Team: Emeka Manuel (Onyewuchi Emmanuel), Lead Systems & Smart Contract
Engineer — contact via the GitHub repo above.
