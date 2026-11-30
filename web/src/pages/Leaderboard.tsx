import { useEffect, useState } from 'react'
import type { Address } from 'viem'
import { Trophy } from 'lucide-react'
import { Button, Callout, Card, EmptyState, PageHeader, Skeleton } from '../design'
import { AddressLink, formatAmount } from '../components/ui'
import { fetchLeaderboard, POINTS, type Standing } from '../lib/race'
import { errorMessage } from '../lib/tx'

export function Leaderboard() {
  const [rows, setRows] = useState<Standing[]>()
  const [err, setErr] = useState<string>()
  useEffect(() => {
    fetchLeaderboard().then(setRows).catch((e) => setErr(errorMessage(e)))
  }, [])
  return (
    <div className="container">
      <PageHeader title="Leaderboard" description={`Read directly from the contracts. Each record earns ${POINTS.record} points, reaching a target ${POINTS.solve}, and winning a bounty ${POINTS.win}. Points are a public record of work and have no monetary value.`} />
      {err && <Callout tone="danger">{err}</Callout>}
      {!rows && !err && <Skeleton h={200} />}
      {rows?.length === 0 && <EmptyState icon={<Trophy size={20} />} title="No results yet" action={<Button to="/">Find a bounty</Button>}>The first verified record takes first place.</EmptyState>}
      {!!rows?.length && (
        <Card>
          <div className="ds-table-wrap">
            <table className="ds-table">
              <thead><tr><th>#</th><th>Solver</th><th>Points</th><th>Records</th><th>Gates saved</th><th>Races solved</th><th>Bounties won</th><th>Earned</th></tr></thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.solver}>
                    <td className="mono">{i + 1}</td><td><AddressLink address={s.solver} /></td><td className="mono">{s.points}</td><td className="mono">{s.records}</td>
                    <td className="mono">{s.gatesSaved}</td><td className="mono">{s.solved}</td><td className="mono">{s.wins}</td>
                    <td>{[...s.earned].map(([t, v]) => { const a = formatAmount(v, t as Address); return `${a.n} ${a.symbol}` }).join(' · ')}</td>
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
