import { type Address, type Hex } from 'viem'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { circuitsAbi } from '../abi/tapeout'
import { config } from '../config'
import { publicClient } from './wallet'
import { toIdentifier } from './netlist'

export const WIN = ['First working answer wins', 'Smallest circuit wins'] as const
export const WIN_SHORT = ['First to solve', 'Smallest wins'] as const
export const SUB_STATUS = ['None', 'Committed', 'Revealed', 'Valid', 'Invalid'] as const
export const SubStatus = { NONE: 0, COMMITTED: 1, REVEALED: 2, VALID: 3, INVALID: 4 } as const
export type SubStatus = (typeof SubStatus)[keyof typeof SubStatus]

export type Bounty = {
  id: number
  requester: Address
  token: Address
  reward: bigint
  nIn: number
  nOut: number
  win: 0 | 1
  settled: boolean
  maxGates: number
  feeBps: number
  revealWindow: number
  deadline: number
  table: Address
  commitCount: number
  best: number
  metadataURI: string
  meta: BountyMeta
}

export type Submission = {
  index: number
  solver: Address
  committedAt: number
  status: SubStatus
  commitHash: Hex
  cpu: Address
  circuitId: bigint
  gateCount: number
  checkedUpTo: number
}

export type BountyMeta = {
  title: string
  description: string
  /** Human labels for each input / output, in order (input 0 first). */
  inputLabels?: string[]
  outputLabels?: string[]
  /** How the requester defined the spec, so solvers can read it. */
  spec?: { kind: 'table' | 'rule' | 'js' | 'grid' | 'circuit'; source: string }
  /** Legacy free-text descriptions (v1). */
  inputs?: string
  outputs?: string
}

/** Input/output labels and the identifiers solvers can use in rules. */
export function namesOf(b: Pick<Bounty, 'nIn' | 'nOut' | 'meta'>) {
  const inputLabels = Array.from({ length: b.nIn }, (_, i) => b.meta.inputLabels?.[i] || `Input ${i + 1}`)
  const outputLabels = Array.from({ length: b.nOut }, (_, k) => b.meta.outputLabels?.[k] || (b.nOut === 1 ? 'Answer' : `Answer ${k + 1}`))
  const inputs = inputLabels.map((l, i) => (b.meta.inputLabels?.[i] ? toIdentifier(l, `i${i}`) : `i${i}`))
  const outputs = outputLabels.map((l, k) => (b.meta.outputLabels?.[k] ? toIdentifier(l, `out${k}`) : b.nOut === 1 ? 'out' : `out${k}`))
  return { inputLabels, outputLabels, inputs, outputs }
}

const board = { address: config.board, abi: bountyBoardAbi } as const

// ------------------------------------------------------------------ metadata (data: URI, no external storage)

export function encodeMeta(m: BountyMeta): string {
  const bytes = new TextEncoder().encode(JSON.stringify(m))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return `data:application/json;base64,${btoa(bin)}`
}

export function decodeMeta(uri: string): BountyMeta {
  try {
    const m = /^data:application\/json;base64,(.*)$/.exec(uri)
    if (!m) return { title: uri || 'Untitled bounty', description: '' }
    const bin = atob(m[1])
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return { title: 'Untitled bounty', description: '' }
  }
}

// ------------------------------------------------------------------ reads

export async function fetchBounty(id: number): Promise<Bounty> {
  const b = await publicClient.readContract({ ...board, functionName: 'getBounty', args: [BigInt(id)] })
  return {
    id,
    requester: b.requester,
    token: b.token,
    reward: b.reward,
    nIn: b.nIn,
    nOut: b.nOut,
    win: b.win as 0 | 1,
    settled: b.settled,
    maxGates: b.maxGates,
    feeBps: b.feeBps,
    revealWindow: b.revealWindow,
    deadline: Number(b.deadline),
    table: b.table,
    commitCount: b.commitCount,
    best: b.best,
    metadataURI: b.metadataURI,
    meta: decodeMeta(b.metadataURI),
  }
}

export async function fetchBounties(): Promise<Bounty[]> {
  const n = Number(await publicClient.readContract({ ...board, functionName: 'bountyCount' }))
  const ids = Array.from({ length: n }, (_, i) => n - 1 - i) // newest first
  return Promise.all(ids.map(fetchBounty))
}

export async function fetchSubmissions(id: number): Promise<Submission[]> {
  const subs = await publicClient.readContract({ ...board, functionName: 'getSubmissions', args: [BigInt(id)] })
  return subs.map((s, index) => ({
    index,
    solver: s.solver,
    committedAt: Number(s.committedAt),
    status: s.status as SubStatus,
    commitHash: s.commitHash,
    cpu: s.cpu,
    circuitId: s.circuitId,
    gateCount: s.gateCount,
    checkedUpTo: s.checkedUpTo,
  }))
}

export async function fetchTable(id: number): Promise<Hex> {
  return publicClient.readContract({ ...board, functionName: 'getTable', args: [BigInt(id)] })
}

export async function fetchTimes(id: number) {
  const settle = await publicClient.readContract({ ...board, functionName: 'settleTimeOf', args: [BigInt(id)] })
  return { settleAt: Number(settle) }
}

export async function fetchNetlist(cpu: Address, circuitId: bigint): Promise<Hex> {
  return publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [circuitId] })
}

/** Rows per verifyChunk transaction so each one stays near the gas target. eval costs about 33k + 2.25k per gate, plus overhead. */
export function rowsPerChunk(gateCount: number, totalRows: number) {
  const perRow = 45_000n + 2_500n * BigInt(gateCount)
  const n = Number(config.verifyGasTarget / perRow)
  return Math.max(1, Math.min(totalRows, n))
}

// ------------------------------------------------------------------ status helpers

export type Status = { label: string; tone: 'success' | 'warning' | 'info' | 'neutral'; detail: string }

/** One plain-language status for a bounty. */
export function statusOf(b: Bounty, now: number, settleAt: number): Status {
  if (b.settled) return b.best ? { label: 'Paid out', tone: 'neutral', detail: 'The reward went to the winning solver.' } : { label: 'Refunded', tone: 'neutral', detail: 'Nobody delivered a working circuit, so the reward went back to the poster.' }
  if (b.win === 0 && b.best && now > settleAt) return { label: 'Ready to pay', tone: 'success', detail: 'A circuit passed every check. Anyone can release the payment.' }
  if (b.win === 0 && b.best) return { label: 'Solved', tone: 'success', detail: 'A circuit passed every check. Payment unlocks after a short safety window.' }
  if (now <= b.deadline) return { label: 'Open', tone: 'success', detail: 'Accepting answers.' }
  if (now <= b.deadline + b.revealWindow) return { label: 'Revealing', tone: 'warning', detail: 'Answers are being revealed and checked.' }
  if (now <= settleAt) return { label: 'Checking', tone: 'warning', detail: 'Final checks are running.' }
  return { label: 'Ready to settle', tone: 'info', detail: b.best ? 'The winner can now be paid.' : 'No working answer. The poster can be refunded.' }
}

export type Phase = 'open' | 'revealing' | 'settling' | 'settled'

export function phaseOf(b: Bounty, now: number): Phase {
  if (b.settled) return 'settled'
  if (now <= b.deadline) return 'open'
  if (now <= b.deadline + b.revealWindow) return 'revealing'
  return 'settling'
}

export function tokenInfo(addr: Address) {
  return (
    config.tokens.find((t) => t.address.toLowerCase() === addr.toLowerCase()) ?? {
      address: addr,
      symbol: 'TOKEN',
      decimals: 18,
    }
  )
}
