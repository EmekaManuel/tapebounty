import { defineChain, type Address } from 'viem'
import { xLayer } from 'viem/chains'

const env = import.meta.env

/** Set VITE_CHAIN=local to point at an anvil fork of X Layer on 127.0.0.1:8545. */
const local = env.VITE_CHAIN === 'local'

export const chain = local
  ? defineChain({ ...xLayer, id: 31337, name: 'X Layer (local fork)', rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } } })
  : defineChain({ ...xLayer, rpcUrls: { default: { http: ['https://rpc.xlayer.tech'] } } })

export const config = {
  board: (env.VITE_BOARD_ADDRESS ?? '0x0000000000000000000000000000000000000000') as Address,
  race: (env.VITE_RACE_ADDRESS ?? '0x0000000000000000000000000000000000000000') as Address,
  /** Our TapeOut processor ("TapeBounty CPU"), where solvers tape out by default. */
  cpu: (env.VITE_CPU_ADDRESS ?? '0x0000000000000000000000000000000000000000') as Address,
  bem: '0x60e62Efa9405d6873C5deaBD4E6CC91c25363952' as Address,
  /** Known reward tokens. OKB is native (address 0). */
  tokens: [
    { address: '0x0000000000000000000000000000000000000000' as Address, symbol: 'OKB', decimals: 18 },
    { address: '0x60e62Efa9405d6873C5deaBD4E6CC91c25363952' as Address, symbol: 'BEM', decimals: 8 },
    ...(env.VITE_USDT0_ADDRESS ? [{ address: env.VITE_USDT0_ADDRESS as Address, symbol: 'USD₮0', decimals: 6 }] : []),
  ],
  explorer: 'https://www.oklink.com/xlayer',
  /** Target gas per verifyChunk transaction. */
  verifyGasTarget: 25_000_000n,
}

export const ZERO = '0x0000000000000000000000000000000000000000' as Address
