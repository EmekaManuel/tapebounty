#!/usr/bin/env bash
# Local dev environment: anvil fork of X Layer mainnet with TapeBounty deployed and seeded.
#   ./scripts/dev-fork.sh          start anvil (foreground), deploy, seed, write web/.env.local
# Then in another terminal:  cd web && npm run dev
# Import anvil account #0/#1/#2 into your wallet and add network http://127.0.0.1:8545 (chain id 31337).
# Time travel (e.g. past a deadline):  cast rpc evm_increaseTime 90000 && cast rpc evm_mine
set -euo pipefail
export PATH=/opt/homebrew/bin:$PATH
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RPC=http://127.0.0.1:8545
BEM=0x60e62Efa9405d6873C5deaBD4E6CC91c25363952
BEM_HOLDER=0x571d447f4f24688eC35Ccf07f1D6993655F6aF15 # TapeOut protocol wallet, holds BEM
PK0=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 # anvil default #0 (public test key)
ACCOUNTS=(0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC)

anvil --fork-url https://rpc.xlayer.tech --chain-id 31337 --gas-limit 200000000 --silent &
ANVIL=$!
trap 'kill $ANVIL' EXIT
until cast block-number --rpc-url $RPC >/dev/null 2>&1; do sleep 0.5; done
echo "anvil up (pid $ANVIL)"

# The public anvil test accounts carry EIP-7702 delegations on X Layer mainnet (sweeper bots). Clear them on the
# fork so they behave as plain EOAs (otherwise ERC-1155 NAND mints to them revert with ERC1155InvalidReceiver).
for a in "${ACCOUNTS[@]}"; do cast rpc anvil_setCode "$a" 0x --rpc-url $RPC >/dev/null; done

cast rpc anvil_impersonateAccount $BEM_HOLDER --rpc-url $RPC >/dev/null
cast rpc anvil_setBalance $BEM_HOLDER 0x56BC75E2D63100000 --rpc-url $RPC >/dev/null
for a in "${ACCOUNTS[@]}"; do
  cast send $BEM "transfer(address,uint256)" "$a" 5000000000 --from $BEM_HOLDER --unlocked --rpc-url $RPC >/dev/null
done
echo "funded ${#ACCOUNTS[@]} accounts with 50 BEM each"

cd "$ROOT/contracts"
OUT=$(POSTING_FEE=0 PRIVATE_KEY=$PK0 forge script script/Deploy.s.sol --rpc-url $RPC --broadcast 2>&1)
CPU=$(echo "$OUT" | awk '/CPU circuits/ {print $NF}')
BOARD=$(echo "$OUT" | awk '/BountyBoard / {print $NF}')
RACE=$(echo "$OUT" | awk '/RecordRace / {print $NF}')
[ -n "$BOARD" ] || { echo "$OUT"; exit 1; }
echo "CPU $CPU  BOARD $BOARD"

PRIVATE_KEY=$PK0 BOARD=$BOARD RACE=$RACE forge script script/Seed.s.sol --rpc-url $RPC --broadcast 2>&1 | grep "bounty" || true

cat > "$ROOT/web/.env.local" <<ENV
VITE_CHAIN=local
VITE_BOARD_ADDRESS=$BOARD
VITE_RACE_ADDRESS=$RACE
VITE_CPU_ADDRESS=$CPU
ENV
echo "wrote web/.env.local. Run: cd web && npm run dev"
wait $ANVIL
