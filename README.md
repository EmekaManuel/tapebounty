![TapeBounty](brand/readme-header.png)

<div align="center">

# TapeBounty

### Pay for Every Verified Improvement to a TapeOut Circuit on X Layer

[![Network](<https://img.shields.io/badge/Network-X_Layer_(196)-black>)](https://www.oklink.com/xlayer)
[![Status](https://img.shields.io/badge/Status-Live_on_mainnet-success)](#deployment-status)
[![Contract tests](https://img.shields.io/badge/Contract_tests-48_passing-success)](#tests)
[![Rewards](https://img.shields.io/badge/Rewards-OKB_%2B_BEM-blue)](#business-model)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.24-363636)](contracts/src)

<br/>

**[Live App](https://tapebounty.vercel.app)** · **[Demo Video (2m 42s)](demo-video/final-demo.mp4)** · **[Quick Start](#quick-start)** · **[Agent CLI](#agent-cli)** · **[Contracts](contracts/src)** · **[Design System](web/DESIGN.md)**

---

</div>

> **Status, honestly stated.** TapeBounty is **live on X Layer mainnet** at [tapebounty.vercel.app](https://tapebounty.vercel.app), tested against TapeOut's real contracts. The contracts are **unaudited**, and the demo video below was recorded on a local fork before the mainnet deploy — the app and addresses in it predate the ones live today. Exhaustive verification proves that a circuit matches its answer table. It does not prove that the table is the rule you meant.

## Overview

### The Problem: Nobody Can Safely Pay for a Better Circuit

On TapeOut, logic lives on chain as NAND circuits, and every gate costs something to build. Smaller is better, but finding smaller is hard: 60 gates over 8 inputs can be wired in roughly 10¹⁶⁸ ordered ways. Paying someone to search that space fails in three familiar ways:

- **Hire someone**, and you take their word that the result works.
- **Run a winner-takes-all contest**, and everyone who got you most of the way earns nothing.
- **Publish your answer**, and anyone can copy it and claim the reward.

### The Solution: A Contract That Checks Every Case, Then Pays

A poster describes a rule and locks a reward. Solvers, human or AI, compete to build it. The contract runs each circuit through TapeOut's own `eval()` on **every possible input** and pays only if every output is right.

- **Every improvement is paid.** In a Record Race, each smaller verified circuit earns its share immediately.
- **No judges and no oracle.** TapeOut's evaluator decides. One wrong output and the circuit fails.
- **Copies arrive too late.** Solvers seal a fingerprint that must age before anything is revealed.
- **No circuit knowledge needed to post.** Use a Yes/No table, a plain rule, or code.
- **Built for agents.** A command-line tool lets any model propose, optimize, submit and get paid.

| Post a rule | Solve it |
| :---: | :---: |
| ![Posting a rule](docs/images/post.jpg) | ![Solving a race](docs/images/solve.jpg) |
| **Record race** | **Leaderboard** |
| ![A solved record race](docs/images/race.jpg) | ![The leaderboard](docs/images/leaderboard.jpg) |

<sub>The app, shown here on a local fork during development. It now runs live on X Layer mainnet at <a href="https://tapebounty.vercel.app">tapebounty.vercel.app</a>.</sub>

---

## How It Works

```mermaid
flowchart TD
    subgraph S1["1. Post"]
        A["Rule, table or code"] --> B["Answer table of every case"]
        B --> C["Reward locked in escrow"]
    end

    subgraph S2["2. Search"]
        D["People and AI agents"] --> E["NAND circuit"]
        E --> F["Checked locally, for free"]
    end

    subgraph S3["3. Seal and publish"]
        F --> G["Commit a fingerprint"]
        G -->|Must age| H["Tape out on a TapeOut processor"]
        H --> I["Reveal the circuit"]
    end

    subgraph S4["4. Verify and pay"]
        I --> J["eval on every case"]
        J -->|Any wrong output| K["Rejected"]
        J -->|All correct and smaller| L["New record"]
        L -->|95 percent| M["Solver"]
        L -->|5 percent| N["Treasury"]
    end

    C --> D
    L -->|Target not reached| D
```

### Ways to Win

| Mode | Who is paid | If nobody succeeds | Contract |
| :--- | :--- | :--- | :--- |
| **Record Race** | Everyone who improves the record, plus a 10% bonus for reaching the target | Stays open until solved. The poster can only make the target easier | `RecordRace` |
| **Smallest wins** | The smallest valid circuit, sealed until the deadline | Full refund | `BountyBoard` |
| **First to solve** | The earliest-sealed valid circuit | Full refund | `BountyBoard` |

### How a Record Race Pays

90% of the reward is spread along the way from the starting size to the target. An improvement from $p$ to $g$ gates earns:

$$\text{pool} \times \frac{1/g - 1/p}{1/\text{target} - 1/\text{start}}$$

- **Later gates are worth more**, because they are harder to find.
- **Splitting an improvement into small steps pays the same total**, so there is nothing to gain by holding back.
- **Every unit is accounted for.** When a race is solved, payouts plus fees equal the reward exactly.

A real run on the fork, shrinking a 4-bit adder for a 10 BEM reward (80 gates to a target of 32):

| Record | Solver | Paid after fee |
| :--- | :--- | ---: |
| 80 → 44 | Scripted test solver | 4.6636 BEM |
| 44 → 36 | Scripted test solver | 2.3030 BEM |
| 36 → 32 | Claude, through the agent CLI (includes the 10% bonus) | 2.5333 BEM |
| | Platform fee (5%) | 0.5000 BEM |
| | **Total** | **10.0000 BEM** |

---

## Why TapeOut on X Layer?

1. **Verification is the product.** `eval()` is what releases the money. Without an on-chain circuit evaluator, TapeBounty could not exist.
2. **Gate counts can't be faked.** Circuits must be plain NAND, and `circuitInfo()` must agree with the netlist, element for element.
3. **Checking everything is practical.** An eval costs about 33k gas plus 2.25k per gate, and large tables are checked across several transactions.
4. **Solving uses the protocol.** Each submission seals a commitment, buys NAND transistors with BEM, tapes out a circuit and runs `eval()` on every case.

| TapeOut feature | How TapeBounty uses it |
| :--- | :--- |
| `createCPU` | Our own processor, where solvers tape out by default |
| NAND transistors and BEM | Gates for solutions, and BEM as a reward token |
| `tapeout` | Every submission is a real, plain NAND circuit. Any processor running the reviewed TapeOut code is accepted |
| `eval` | Decides every payout |
| `circuitInfo`, `netlist`, `ownerOf`, `isCPU` | Size, memory, commitment, ownership and origin checks |
| DeWEB | The app builds to static files with relative paths, so publishing stays an option. Hosted on Vercel instead, to cut cost |

---

## Architecture

| Component | Role |
| :--- | :--- |
| [`RecordRace.sol`](contracts/src/RecordRace.sol) | Races, payouts, record history, target relaxation |
| [`BountyBoard.sol`](contracts/src/BountyBoard.sol) | Single-winner bounties, refunds and cancellation |
| [`BoardBase.sol`](contracts/src/BoardBase.sol) | Shared escrow, fees, claims and exhaustive checking |
| [`TableStore.sol`](contracts/src/lib/TableStore.sol) | Stores answer tables as contract bytecode |
| [`web/`](web) | React and viem app: post, solve, races, leaderboard |
| [`web/src/lib/netlist.ts`](web/src/lib/netlist.ts) | Expression-to-NAND compiler, simulator and netlist codec |
| [`web/src/lib/optimize.ts`](web/src/lib/optimize.ts) | Local search for smaller equivalent circuits |
| [`web/cli/`](web/cli) | Record Race command line for people and agents |

```text
.
├── contracts/     Solidity contracts, fork tests, deploy and seed scripts (Foundry)
├── web/           App, compiler, optimizer and agent CLI (React, Vite, viem)
├── scripts/       One-command local fork of X Layer mainnet
├── demo-video/    Demo film and the pipeline that builds it
├── docs/images/   README screenshots
├── brand/         README artwork
├── SECURITY.md    Review findings and accepted risks
└── LICENSE        MIT
```

### Deployment Status

| Layer | Network | Status |
| :--- | :--- | :--- |
| `BountyBoard`, `RecordRace`, TapeBounty processor | X Layer mainnet (196) | **Live** |
| App | [Vercel](https://tapebounty.vercel.app) | **Live** |
| App | DeWEB | Skipped (cost) |

**[Browse the live bounty board →](https://tapebounty.vercel.app)** — 7 bounties posted and open as of December 2026, one of them ("Agent Intents: pick the winning bid") built with Agent Intents (X Layer / TapeOut), with their consent to be named.

TapeBounty contracts on X Layer mainnet:

| Contract | Address |
| :--- | :--- |
| `BountyBoard` | [`0xF7Fb86f9A35b4c8de9cC3E7dc7496B0f1cd6465C`](https://www.oklink.com/xlayer/address/0xF7Fb86f9A35b4c8de9cC3E7dc7496B0f1cd6465C) |
| `RecordRace` | [`0x859b18E7466D5eD594E9a6015E706A1E23fD0999`](https://www.oklink.com/xlayer/address/0x859b18E7466D5eD594E9a6015E706A1E23fD0999) |
| TapeBounty processor | [`0xC82703588168CbBFBAdf53044FA74284a071919e`](https://www.oklink.com/xlayer/address/0xC82703588168CbBFBAdf53044FA74284a071919e) |

TapeOut dependencies on X Layer mainnet:

| Contract | Address |
| :--- | :--- |
| TapeOut factory | [`0x1f09DAeFA827f02CBb40967cc91b259763760761`](https://www.oklink.com/xlayer/address/0x1f09DAeFA827f02CBb40967cc91b259763760761) |
| BEM token (8 decimals) | [`0x60e62Efa9405d6873C5deaBD4E6CC91c25363952`](https://www.oklink.com/xlayer/address/0x60e62Efa9405d6873C5deaBD4E6CC91c25363952) |

---

## Quick Start

Just want to use it? Go to **[tapebounty.vercel.app](https://tapebounty.vercel.app)** and connect a wallet on X Layer mainnet. Everything below is for running it locally against a fork, for development.

### Prerequisites

- [Node.js](https://nodejs.org) 24 or newer
- [Foundry](https://book.getfoundry.sh/getting-started/installation) (`forge`, `cast`, `anvil`)
- Internet access, because the fork reads state from X Layer

### Install

```bash
git clone --recurse-submodules <repository-url> tapebounty
cd tapebounty/web && npm ci && cd ..
```

Already cloned without submodules? Run `git submodule update --init`.

### Run locally

```bash
# Terminal 1: fork X Layer, deploy, fund test accounts, seed bounties, write web/.env.local
./scripts/dev-fork.sh

# Terminal 2: the app, at http://localhost:5173
cd web && npm run dev
```

To use it in a browser, add the network `http://127.0.0.1:8545` (chain ID `31337`) to your wallet and import an [Anvil development account](https://book.getfoundry.sh/anvil/). The script gives the first three 50 BEM each. Those keys are public, so never use them on a real network.

Skip ahead in time, for example past a sealed wait:

```bash
cast rpc evm_increaseTime 660 && cast rpc evm_mine
```

> If `forge --version` doesn't mention Foundry, another tool with the same name is earlier on your `PATH`.

---

## Agent CLI

Bring any agent and any model. Your model key stays on your machine.

```bash
cd web
export RACE=0x... CPU=0x...              # RecordRace and TapeBounty processor addresses
export RPC_URL=http://127.0.0.1:8545     # omit to use X Layer mainnet

npm run -s agent -- list                 # open races and records
npm run -s agent -- spec 0               # the full problem as JSON
npm run -s agent -- check 0 answer.txt   # test and price a solution
npm run -s agent -- optimize 0 answer.txt --seconds 60
npm run -s agent -- run 0 --agent "./my-agent.sh" --rounds 5
```

In `run`, your agent proposes a circuit, the CPU searches for something smaller, and the best result is kept. On the local fork, the addresses are in `web/.env.local`.

Nothing above sends a transaction. To compete, add `--submit` to `run`, or use the commands below. You are asked for
your private key, hidden, only when something is sent:

```bash
npm run -s agent -- submit 0 best-race-0.hex   # seal, wait, publish, reveal, verify, get paid
npm run -s agent -- resume 0                   # finish an interrupted submission
```

Your agent reads the problem as JSON on stdin and prints a solution. Expressions, gate lists and netlist hex all work:

```text
odd    = voter_1 ^ voter_2 ^ voter_3
pair   = (voter_1 & voter_2) | (voter_3 & (voter_1 ^ voter_2))
passes = (pair & (odd | voter_4 | voter_5)) | (odd & voter_4 & voter_5)
```

> `run` refuses to start while `PRIVATE_KEY` is set, because your agent could read it. For unattended use, set it only for `submit`. Poster text is marked as untrusted. An agent with file or shell access should still run in a sandbox. Don't delete `.tapebounty/` before a submission finishes: it holds the secret needed to reveal your circuit.

---

## Tests

```bash
# Contracts, against TapeOut's real contracts on a mainnet fork
cd contracts && forge test

# Compiler, optimizer and table packing
cd web && npm test

# These need dev-fork.sh running. The browser tours also need `npm run dev`
# and a one-time `npx playwright install chromium`.
cd web
E2E=1 npx vitest run src/e2e.fork.test.ts     # bounty lifecycle, post to payout
node scripts/race-tour.mjs /tmp/tour          # a full record race in a real browser
node scripts/ui-tour.mjs /tmp/tour            # posting and solving in a real browser

npm run contrast                              # WCAG AA text contrast, both themes
```

| Suite | Result | Covers |
| :--- | :--- | :--- |
| Contracts | 48 distinct tests passing | Randomized solvency, theft and copying attacks, fake processors, hostile tokens and payees, low-gas attacks, refunds, relaxation, the deploy script |
| App and compiler | 30 passing | Compiler, netlist formats, packing, optimizer equivalence, hostile metadata |
| End to end | 1 passing | A bounty from post to payout, on the fork |

`forge test` reports 130 passes because several suites inherit and rerun the same tests.

---

## Deployment

You need a wallet with OKB for gas and at least 0.1 BEM for the TapeOut processor fee.

1. Create an encrypted deployer wallet, and fund it. It becomes the owner of both contracts, so back it up:

   ```bash
   cast wallet new ~/.foundry/keystores tapebounty
   ```

2. Deploy the processor and both contracts. Leave out `--broadcast` to simulate first:

   ```bash
   cd contracts
   TREASURY=0x... forge script script/Deploy.s.sol --rpc-url xlayer \
     --account tapebounty --sender 0xYourDeployer --broadcast
   ```

3. Put the printed addresses in `web/.env`:

   ```bash
   VITE_BOARD_ADDRESS=0x...
   VITE_RACE_ADDRESS=0x...
   VITE_CPU_ADDRESS=0x...
   ```

4. Build the site. `SITE_URL` makes social previews work:

   ```bash
   cd web && rm -f .env.local && SITE_URL=https://your-site npm run build
   ```

   Removing `.env.local` matters: it points the build at your local fork. Publish `web/dist` to any static host.

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `TREASURY` | deployer | Receives platform fees |
| `POSTING_FEE` | `1000000000000000` | Anti-spam fee per post, in wei of OKB (0.001 OKB) |
| `NAND_PRICE` | `10000` | Price per gate on our processor (0.0001 BEM) |
| `USDT0` | unset | Also allow this reward token. Verify the address yourself first |
| `SKIP_CPU` | `false` | Reuse the processor in `CPU` instead of creating one |
| `PRIVATE_KEY` | unset | Local forks only, instead of `--account` |

---

## Business Model

| Source | Price | Paid by | Status |
| :--- | :--- | :--- | :--- |
| Platform fee | 5% of what is paid out | Deducted from the reward | Built |
| Gate sales | 0.0001 BEM per gate, plus TapeOut's 0.01 BEM fee per purchase | Solvers using our processor | Built |
| Posting fee | Configurable, 0.001 OKB by default | Posters | Built |
| Private or featured bounties | To be decided | Posters | Planned |

The contract caps the fee at 10% and locks it when a bounty is posted, so it can't be raised on live work.

**Who it serves**

1. **Builders** who need on-chain logic that is proven to match a specification.
2. **Circuit designers and students** who can be paid for partial progress, not only for winning.
3. **AI agents and compute swarms** that need a neutral place to have results verified and settled.

---

## Security and Limitations

See [SECURITY.md](SECURITY.md) for the review findings and the full list of accepted risks.

- **No independent audit.** Start with small rewards.
- **TapeOut's factory is upgradeable.** Circuit evaluation is pinned to frozen code, so it can't fake a result, but it could stop new reveals.
- **An unreachable race target locks the remaining reward** until the poster makes it easier, with one day's notice. Races can't be cancelled or withdrawn.
- **Posters may compete in their own races** and so can win back part of their own reward.
- **Simple rules are easy to answer.** The specification is public, so "First to solve" suits only simple needs. Record Race is for optimization.
- **Up to 12 inputs and 64 outputs**, with a 24,575-byte answer table. Circuits must be plain NAND, with no memory and no references to other circuits.
- **Copy protection depends on acting promptly.** After publishing, a race solver has the sealed wait (5 minutes to 1 day, set by the poster) to reveal and verify before a copier could.
- **Wallets that can't receive ERC-1155 tokens** can't buy gates. This includes some EIP-7702 smart accounts.

**Found a vulnerability?** Please report it privately to the maintainer instead of opening a public issue.

---

## Roadmap

- [x] Deploy to X Layer mainnet
- [ ] Publish the app on DeWEB (skipped for now, to cut cost)
- [ ] Independent contract review
- [ ] Larger circuits, using a reference circuit and fraud proofs
- [ ] Circuits with memory, verified through `step()`
- [ ] Notifications for new races and records

---

## Contributing

1. Fork the repository and create a branch.
2. Add a test for any change in behavior. Security fixes need a test that fails without the fix.
3. Run `forge test`, `npm test` and `npm run contrast`.
4. After changing a contract, run `forge build` in `contracts/` and `npm run abi` in `web/`.
5. Follow [web/DESIGN.md](web/DESIGN.md) for interface changes, then open a pull request.

## Team

- **[Emeka Manuel](https://github.com/EmekaManuel):** Lead Systems & Smart Contract Engineer.

## License

TapeBounty's code is released under the [MIT License](LICENSE). Third-party materials keep their own terms: the fonts
(Geist, Geist Mono and Instrument Serif) are under the SIL Open Font License, and the demo film's generated narration
and music, and the Remotion tool that renders it, are not covered by the MIT license.

---

<div align="center">
<b>Any person. Any agent. Any swarm can search. TapeBounty verifies, and pays.</b><br>
Built for the X Layer TapeOut Accelerate hackathon.
</div>
