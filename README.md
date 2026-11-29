# TapeBounty

A bounty market for [TapeOut](https://web3.okx.com/xlayer) circuits on X Layer. Requesters post a truth table and
escrow a reward. Solvers tape out NAND circuits, and the `BountyBoard` contract runs TapeOut `eval()` on **every input
row** before paying the winner.

See [PLAN.md](PLAN.md) for the product plan, mechanics and schedule.

## Layout

| Path | What |
|---|---|
| `contracts/` | Foundry project: `BountyBoard.sol`, `TableStore.sol`, TapeOut interfaces, fork tests, deploy and seed scripts |
| `web/` | Vite + React + viem app (static, DeWEB-ready): explore, post, solve, verify, proof |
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
cd web && node scripts/ui-tour.mjs tour               # drives the real UI headlessly; screenshots + video
```

## Deploy to X Layer mainnet

Needs a wallet with OKB for gas and at least 0.1 BEM for the TapeOut CPU deploy fee.

```bash
cd contracts
echo "PRIVATE_KEY=0x..." > .env   # never commit this
source .env && /opt/homebrew/bin/forge script script/Deploy.s.sol --rpc-url xlayer --broadcast
```

Then set `VITE_BOARD_ADDRESS` and `VITE_CPU_ADDRESS` in `web/.env` and run `npm run build`. `web/dist` is a static
site that can be published to DeWEB.

## Notes on TapeOut (verified on a mainnet fork, Nov 2026)

- `createCPU` and transistor `mint` are paid in **BEM** (`0x60e6…3952`, 8 decimals). `tapeout` costs 0.0013 OKB.
- `eval(id, inputs)` can be called by anyone, inputs are packed LSB-first, and it costs about 33k + 2.25k gas per gate.
- Wallets with EIP-7702 delegations whose delegate can't receive ERC-1155 tokens cannot mint NAND (`ERC1155InvalidReceiver`).
