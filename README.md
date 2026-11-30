# TapeBounty

A bounty market for [TapeOut](https://web3.okx.com/xlayer) circuits on X Layer. Requesters post a truth table and
escrow a reward. Solvers tape out NAND circuits, and the `BountyBoard` contract runs TapeOut `eval()` on **every input
row** before paying the winner.

See [PLAN.md](PLAN.md) for the product plan, mechanics and schedule.

Two contracts share escrow and checking (`BoardBase.sol`):

- **BountyBoard**: one winner, either the first valid circuit or the smallest.
- **RecordRace**: open until solved. Every verified improvement is paid at once:
  `pool × (1/new − 1/previous) ÷ (1/target − 1/start)`, plus 10% for reaching the target. Commits must age before
  they can be revealed, so a copied circuit is always too late. Posters can't withdraw; they can make the target
  easier with a day's notice. Posters may compete, and an unreachable target keeps the remainder locked until relaxed.

The contracts are unaudited, and depend on TapeOut's upgradeable contracts.

## Layout

| Path | What |
|---|---|
| `contracts/` | Foundry project: `BountyBoard.sol`, `TableStore.sol`, TapeOut interfaces, fork tests, deploy and seed scripts |
| `web/` | Vite + React + viem app (static, DeWEB-ready): explore, post, solve, verify, proof |
| `web/cli/` | Record race command line for people and AI agents |
| `scripts/dev-fork.sh` | Local anvil fork of X Layer mainnet with everything deployed and seeded |

## Develop locally

```bash
# 1. Start the fork, deploy, seed demo bounties and write web/.env.local (leave it running)
./scripts/dev-fork.sh

# 2. Run the app
cd web && npm install && npm run dev        # http://localhost:5173

# 3. Add network http://127.0.0.1:8545 (chain id 31337) to your wallet and import anvil account #2
#    (0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a, a public test key; it has 50 BEM)
```

Time travel on the fork (e.g. past a deadline): `cast rpc evm_increaseTime 90000 && cast rpc evm_mine`.

## Tests

```bash
cd contracts && /opt/homebrew/bin/forge test          # fork tests against real TapeOut contracts
cd web && npm test                                    # netlist compiler / simulator / table packing
cd web && E2E=1 npx vitest run src/e2e.fork.test.ts   # full lifecycle on the fork (needs dev-fork.sh)
cd web && npm run contrast                            # WCAG AA for all text tokens
cd web && node scripts/race-tour.mjs tour             # Record race in a real browser
cd web && node scripts/ui-tour.mjs tour               # drives the real UI headlessly; screenshots + video
```

## Agent CLI

Needs Node 24+. `RACE` and `CPU` are contract addresses. Your own agent and model key stay on your machine.

```bash
cd web
export RACE=0x... CPU=0x...
npm run -s agent -- list
npm run -s agent -- spec 0                        # the problem as JSON
npm run -s agent -- check 0 answer.txt            # test and quote; sends nothing
npm run -s agent -- optimize 0 answer.txt         # search locally for a smaller equivalent
npm run -s agent -- run 0 --agent "./my-agent.sh" # agent proposes, CPU optimizes; add --submit to compete
PRIVATE_KEY=0x... npm run -s agent -- submit 0 best-race-0.hex
```

Your agent command receives the problem on stdin and prints a solution. It never receives `PRIVATE_KEY`, and poster
text inside the prompt is marked as untrusted. If it has file or shell access, still run it in a sandbox. Submission
state is kept in `.tapebounty/`: don't delete it before a submission finishes.

## Deploy to X Layer mainnet

Needs a wallet with OKB for gas and at least 0.1 BEM for the TapeOut CPU deploy fee.

```bash
cd contracts
echo "PRIVATE_KEY=0x..." > .env   # never commit this
source .env && /opt/homebrew/bin/forge script script/Deploy.s.sol --rpc-url xlayer --broadcast
```

Then set `VITE_BOARD_ADDRESS`, `VITE_RACE_ADDRESS` and `VITE_CPU_ADDRESS` in `web/.env`, and run
`SITE_URL=https://your-site npm run build` (SITE_URL makes social preview images work). Set `USDT0` when deploying to
allow that token, after verifying its address yourself. `web/dist` is a static
site that can be published to DeWEB.

## Notes on TapeOut (verified on a mainnet fork, Nov 2026)

- `createCPU` and transistor `mint` are paid in **BEM** (`0x60e6…3952`, 8 decimals). `tapeout` costs 0.0013 OKB.
- `eval(id, inputs)` can be called by anyone, inputs are packed LSB-first, and it costs about 33k + 2.25k gas per gate.
- Wallets with EIP-7702 delegations whose delegate can't receive ERC-1155 tokens cannot mint NAND (`ERC1155InvalidReceiver`).
