import { useEffect, useState } from 'react'
import { formatUnits, type Address } from 'viem'
import { ExternalLink } from 'lucide-react'
import { config } from '../config'
import { tokenInfo } from '../lib/board'
import { publicClient } from '../lib/wallet'
import { getLang } from '../i18n/lang'

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`

export function AddressLink({ address, label }: { address: Address; label?: string }) {
  return (
    <a className="mono link-quiet" href={`${config.explorer}/address/${address}`} target="_blank" rel="noreferrer" title={address}>
      {label ?? short(address)}
    </a>
  )
}

export function TxLink({ hash, children }: { hash: string; children?: React.ReactNode }) {
  return (
    <a className="link-quiet cluster gap-1" href={`${config.explorer}/tx/${hash}`} target="_blank" rel="noreferrer">
      {children ?? short(hash)} <ExternalLink size={12} />
    </a>
  )
}

export function formatAmount(value: bigint, token: Address) {
  const t = tokenInfo(token)
  const n = Number(formatUnits(value, t.decimals))
  return { n: n.toLocaleString(undefined, { maximumFractionDigits: 4 }), symbol: t.symbol }
}

export function Amount({ value, token, size }: { value: bigint; token: Address; size?: 'lg' }) {
  const { n, symbol } = formatAmount(value, token)
  return (
    <span className={size === 'lg' ? 'amount amount--lg' : 'amount'}>
      {n} <span className="amount__symbol">{symbol}</span>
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

/** Compact duration: "2d 4h", "35m 10s" ("2天4小时", "35分10秒" in Chinese). */
export function duration(sec: number) {
  const zh = getLang() === 'zh'
  if (sec <= 0) return zh ? '0秒' : '0s'
  const d = Math.floor(sec / 86400),
    h = Math.floor((sec % 86400) / 3600),
    m = Math.floor((sec % 3600) / 60),
    s = sec % 60
  if (zh) {
    if (d) return `${d}天${h}小时`
    if (h) return `${h}小时${m}分`
    if (m) return `${m}分${s}秒`
    return `${s}秒`
  }
  if (d) return `${d}d ${h}h`
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}

/** Friendly relative time: "in 2 days", "3 hours ago" ("2天后", "3小时前" in Chinese). */
export function relative(sec: number) {
  const a = Math.abs(sec)
  if (getLang() === 'zh') {
    const unit =
      a >= 86400 ? [Math.round(a / 86400), '天'] : a >= 3600 ? [Math.round(a / 3600), '小时'] : a >= 60 ? [Math.round(a / 60), '分钟'] : [a, '秒']
    const txt = `${unit[0]}${unit[1]}`
    return sec >= 0 ? `${txt}后` : `${txt}前`
  }
  const unit = a >= 86400 ? [Math.round(a / 86400), 'day'] : a >= 3600 ? [Math.round(a / 3600), 'hour'] : a >= 60 ? [Math.round(a / 60), 'minute'] : [a, 'second']
  const txt = `${unit[0]} ${unit[1]}${unit[0] === 1 ? '' : 's'}`
  return sec >= 0 ? `in ${txt}` : `${txt} ago`
}
