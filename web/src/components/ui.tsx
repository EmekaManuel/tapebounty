import { useEffect, useState, type ReactNode } from 'react'
import { formatUnits, type Address } from 'viem'
import { config } from '../config'
import { tokenInfo } from '../lib/board'
import { publicClient } from '../lib/wallet'

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`

export function AddressLink({ address }: { address: Address }) {
  return (
    <a className="mono" href={`${config.explorer}/address/${address}`} target="_blank" rel="noreferrer">
      {short(address)}
    </a>
  )
}

export function TxLink({ hash }: { hash: string }) {
  return (
    <a className="mono" href={`${config.explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
      {short(hash)}
    </a>
  )
}

export function Amount({ value, token }: { value: bigint; token: Address }) {
  const t = tokenInfo(token)
  const n = Number(formatUnits(value, t.decimals))
  return (
    <span className="amount">
      {n.toLocaleString(undefined, { maximumFractionDigits: 4 })} <small>{t.symbol}</small>
    </span>
  )
}

/** Chain clock: deadlines are compared against block timestamps, so track the offset from the local clock. */
let chainOffset = 0
let offsetFetchedAt = 0
async function syncChainClock() {
  if (Date.now() - offsetFetchedAt < 30_000) return
  offsetFetchedAt = Date.now()
  try {
    const b = await publicClient.getBlock()
    chainOffset = Number(b.timestamp) - Math.floor(Date.now() / 1000)
  } catch {
    offsetFetchedAt = 0
  }
}
const chainNow = () => Math.floor(Date.now() / 1000) + chainOffset

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(chainNow)
  useEffect(() => {
    syncChainClock().then(() => setNow(chainNow()))
    const t = setInterval(() => {
      syncChainClock()
      setNow(chainNow())
    }, intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export function duration(sec: number) {
  if (sec <= 0) return '0s'
  const d = Math.floor(sec / 86400),
    h = Math.floor((sec % 86400) / 3600),
    m = Math.floor((sec % 3600) / 60),
    s = sec % 60
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}

export function Pill({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'bad' | 'warn' | 'accent'; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>
}

export function Notice({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'bad' | 'warn'; children: ReactNode }) {
  return <div className={`notice notice-${tone}`}>{children}</div>
}
