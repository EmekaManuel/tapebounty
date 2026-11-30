import { parseEventLogs, type Address, type Hex, type WalletClient } from 'viem'
import { recordRaceAbi } from '../abi/RecordRace'
import { circuitsAbi, erc20Abi, transistorsAbi } from '../abi/tapeout'
import { config, ZERO } from '../config'
import { LIST_LIMIT, decodeMeta, fetchBounties, fetchSubmissions } from './board'
import { send, type TxStage } from './tx'
import { publicClient } from './wallet'

const race = { address: config.race, abi: recordRaceAbi } as const
export const RaceStatus = { COMMITTED: 1, REVEALED: 2, RECORD: 3, STALE: 4, INVALID: 5 } as const

export async function fetchRace(id: number) {
  const r = await publicClient.readContract({ ...race, functionName: 'getRace', args: [BigInt(id)] })
  return { ...r, id, meta: decodeMeta(r.metadataURI) }
}
export type Race = Awaited<ReturnType<typeof fetchRace>>

export async function fetchRaces(): Promise<Race[]> {
  if (config.race === ZERO) return []
  const n = Number(await publicClient.readContract({ ...race, functionName: 'raceCount' }))
  return Promise.all(Array.from({ length: Math.min(n, LIST_LIMIT) }, (_, i) => fetchRace(n - 1 - i)))
}
export const fetchEntry = (id: number, i: number) => publicClient.readContract({ ...race, functionName: 'getEntry', args: [BigInt(id), BigInt(i)] })
export const fetchRecords = (id: number) => publicClient.readContract({ ...race, functionName: 'getRecords', args: [BigInt(id)] })
export const fetchRaceTable = (id: number) => publicClient.readContract({ ...race, functionName: 'getTable', args: [BigInt(id)] })
export const fetchQuote = (id: number, gates: number) => publicClient.readContract({ ...race, functionName: 'quote', args: [BigInt(id), gates] })

/** Buys missing gates (BEM), then tapes out. Returns the new circuit ID. */
export async function buyGates(wallet: WalletClient, account: Address, gates: bigint, stage?: (s: TxStage, h?: Hex) => void) {
  const t = await publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'transistors' })
  const have = await publicClient.readContract({ address: t, abi: transistorsAbi, functionName: 'balanceOf', args: [account, 0n] })
  if (have >= gates) return
  const [price, fee, allowance] = await Promise.all([
    publicClient.readContract({ address: t, abi: transistorsAbi, functionName: 'mintPrice' }),
    publicClient.readContract({ address: t, abi: transistorsAbi, functionName: 'protocolFee' }),
    publicClient.readContract({ address: config.bem, abi: erc20Abi, functionName: 'allowance', args: [account, t] }),
  ])
  const cost = (gates - have) * price + fee
  if (allowance < cost) await send(wallet, { address: config.bem, abi: erc20Abi, functionName: 'approve', args: [t, cost] }, stage)
  await send(wallet, { address: t, abi: transistorsAbi, functionName: 'mint', args: [0n, gates - have] }, stage)
}
export async function tapeOut(wallet: WalletClient, nl: Hex, nIn: number, nOut: number, stage?: (s: TxStage, h?: Hex) => void) {
  const fee = await publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' })
  const r = await send(wallet, { address: config.cpu, abi: circuitsAbi, functionName: 'tapeout', args: [nl, nIn, nOut], value: fee }, stage)
  const ev = parseEventLogs({ abi: circuitsAbi, eventName: 'Transfer', logs: r.logs }).find((l) => l.address.toLowerCase() === config.cpu.toLowerCase() && BigInt(l.args.from) === 0n)
  if (!ev) throw new Error('Couldn’t find the new circuit in the transaction.')
  return ev.args.tokenId.toString()
}

export type Standing = { solver: Address; points: number; records: number; solved: number; wins: number; gatesSaved: number; earned: Map<string, bigint> }
/** Points are display-only and fully derived from contract state: record 10, reaching a target 50, bounty win 25. */
export const POINTS = { record: 10, solve: 50, win: 25 }

export async function fetchLeaderboard(): Promise<Standing[]> {
  const m = new Map<string, Standing>()
  const get = (a: Address) => {
    const k = a.toLowerCase()
    if (!m.has(k)) m.set(k, { solver: a, points: 0, records: 0, solved: 0, wins: 0, gatesSaved: 0, earned: new Map() })
    return m.get(k)!
  }
  const earn = (s: Standing, t: Address, v: bigint) => s.earned.set(t, (s.earned.get(t) ?? 0n) + v)
  const [races, bounties] = await Promise.all([fetchRaces(), fetchBounties()])
  await Promise.all([
    ...races.map(async (r) => {
      for (const x of await fetchRecords(r.id)) {
        const s = get(x.solver)
        s.records++
        s.gatesSaved += x.previous - x.gates
        s.points += POINTS.record + (x.finisher ? POINTS.solve : 0)
        if (x.finisher) s.solved++
        earn(s, r.token, x.paid)
      }
    }),
    ...bounties
      .filter((b) => b.settled && b.best)
      .map(async (b) => {
        const s = get((await fetchSubmissions(b.id))[b.best - 1].solver)
        s.wins++
        s.points += POINTS.win
        earn(s, b.token, b.reward - (b.reward * BigInt(b.feeBps)) / 10_000n)
      }),
  ])
  return [...m.values()].sort((a, b) => b.points - a.points)
}
