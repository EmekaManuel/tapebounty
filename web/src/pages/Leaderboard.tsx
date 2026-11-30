import { useEffect, useState } from 'react'
import type { Address } from 'viem'
import { Trophy } from 'lucide-react'
import { Button, Callout, Card, EmptyState, PageHeader, Skeleton } from '../design'
import { AddressLink, formatAmount } from '../components/ui'
import { fetchLeaderboard, POINTS, type Standing } from '../lib/race'
import { errorMessage } from '../lib/tx'
import { useT } from '../i18n/context'

export function Leaderboard() {
  const t = useT()
  const l = t.leaderboard
  const [rows, setRows] = useState<Standing[]>()
  const [err, setErr] = useState<string>()
  useEffect(() => {
    fetchLeaderboard().then(setRows).catch((e) => setErr(errorMessage(e)))
  }, [])
  return (
    <div className="container">
      <PageHeader title={l.title} description={l.description(POINTS.record, POINTS.solve, POINTS.win)} />
      {err && <Callout tone="danger">{err}</Callout>}
      {!rows && !err && <Skeleton h={200} />}
      {rows?.length === 0 && <EmptyState icon={<Trophy size={20} />} title={l.emptyTitle} action={<Button to="/">{l.findBounty}</Button>}>{l.emptyBody}</EmptyState>}
      {!!rows?.length && (
        <Card>
          <div className="ds-table-wrap">
            <table className="ds-table">
              <thead><tr><th>{l.th.rank}</th><th>{l.th.solver}</th><th>{l.th.points}</th><th>{l.th.records}</th><th>{l.th.gatesSaved}</th><th>{l.th.racesSolved}</th><th>{l.th.bountiesWon}</th><th>{l.th.earned}</th></tr></thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.solver}>
                    <td className="mono">{i + 1}</td><td><AddressLink address={s.solver} /></td><td className="mono">{s.points}</td><td className="mono">{s.records}</td>
                    <td className="mono">{s.gatesSaved}</td><td className="mono">{s.solved}</td><td className="mono">{s.wins}</td>
                    <td>{[...s.earned].map(([tk, v]) => { const a = formatAmount(v, tk as Address); return `${a.n} ${a.symbol}` }).join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
