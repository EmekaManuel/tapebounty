import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { hexToBytes } from 'viem'
import { ArrowLeft } from 'lucide-react'
import { recordRaceAbi } from '../abi/RecordRace'
import { config } from '../config'
import { Badge, Button, Callout, Card, Disclosure, Skeleton, Stat } from '../design'
import { AnswerTable } from '../components/AnswerTable'
import { CircuitDiagram } from '../components/CircuitDiagram'
import { RaceSolve } from '../components/RaceSolve'
import { AddressLink, Amount, duration, formatAmount, relative, useNow } from '../components/ui'
import { fetchNetlist, namesOf } from '../lib/board'
import { decode, type Element } from '../lib/netlist'
import { fetchQuote, fetchRace, fetchRaceTable, fetchRecords, type Race } from '../lib/race'
import { errorMessage, send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { useWallet } from '../lib/wallet'

type Records = Awaited<ReturnType<typeof fetchRecords>>

export function RacePage() {
  const id = Number(useParams().id)
  const now = useNow()
  const { wallet, account } = useWallet()
  const tx = useTxFlow()
  const [race, setRace] = useState<Race>()
  const [records, setRecords] = useState<Records>([])
  const [table, setTable] = useState<Uint8Array>()
  const [quote, setQuote] = useState<bigint>()
  const [els, setEls] = useState<Element[]>()
  const [err, setErr] = useState<string>()
  const [relax, setRelax] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [r, recs] = await Promise.all([fetchRace(id), fetchRecords(id)])
      setRace(r)
      setRecords(recs)
      if (!r.solved) setQuote(await fetchQuote(id, r.record - 1))
    } catch (e) {
      setErr(errorMessage(e))
    }
  }, [id])
  useEffect(() => {
    refresh()
    fetchRaceTable(id).then((h) => setTable(hexToBytes(h))).catch((e) => setErr(errorMessage(e)))
    const t = setInterval(refresh, 8_000)
    return () => clearInterval(t)
  }, [id, refresh])

  const best = records.at(-1)
  const cpu = best?.cpu
  const cid = best?.circuitId
  useEffect(() => {
    if (!cpu || cid === undefined) return
    fetchNetlist(cpu, cid).then((h) => setEls(decode(h))).catch(() => setEls(undefined))
  }, [cpu, cid])

  if (err && !race) return <div className="container section"><Callout tone="danger" title="Couldn’t load this race">{err}</Callout></div>
  if (!race || !table) return <div className="container bounty-hero"><Skeleton w="60%" h={40} /></div>

  const names = namesOf(race)
  const rows = 1 << race.nIn
  const call = (label: string, functionName: string, args: unknown[]) => async () => {
    if (!wallet) return
    await tx.run(label, [{ label, run: (s) => send(wallet, { address: config.race, abi: recordRaceAbi, functionName, args }, s) }])
    refresh()
  }
  const progress = Math.max(0, Math.min(1, (race.startGates - race.record) / (race.startGates - race.target)))

  return (
    <div className="container">
      <section className="bounty-hero">
        <Link to="/" className="link-quiet t-small"><ArrowLeft size={14} /> All bounties</Link>
        <div className="cluster gap-2">
          <Badge dot tone={race.solved ? 'neutral' : 'success'}>{race.solved ? 'Solved' : 'Open until solved'}</Badge>
          <Badge>Record race</Badge>
        </div>
        <h1 className="t-h1">{race.meta.title}</h1>
        <p className="t-lead">{race.meta.description}</p>
        <span className="t-small t-subtle">Posted by <AddressLink address={race.poster} /> · Race #{id}</span>
      </section>

      <div className="layout-main-aside">
        <div className="stack gap-6">
          <RaceSolve race={race} table={table} now={now} onChange={refresh} />
          {best && els && (
            <Card>
              <div className="stack gap-4">
                <h2 className="t-h3">{race.solved ? 'Final circuit' : 'Current record'} · {best.gates} gates</h2>
                <div className="circuit-frame">
                  <CircuitDiagram els={els} nIn={race.nIn} nOut={race.nOut} inputLabels={names.inputs} outputLabels={names.outputs} />
                </div>
              </div>
            </Card>
          )}
          <Card>
            <h2 className="t-h3">Record history</h2>
            <div className="ds-table-wrap">
              <table className="ds-table">
                <thead><tr><th>Solver</th><th>Gates</th><th>Saved</th><th>Paid</th><th>When</th></tr></thead>
                <tbody>
                  {[...records].reverse().map((r, i) => (
                    <tr key={i}>
                      <td><AddressLink address={r.solver} /> {r.finisher && <Badge tone="success">reached target</Badge>}</td>
                      <td className="mono">{r.previous} → {r.gates}</td>
                      <td className="mono">{r.previous - r.gates}</td>
                      <td>{formatAmount(r.paid, race.token).n} {formatAmount(r.paid, race.token).symbol}</td>
                      <td className="t-muted">{relative(Number(r.at) - now)}</td>
                    </tr>
                  ))}
                  <tr><td className="t-muted">Starting size</td><td className="mono">{race.startGates}</td><td /><td /><td className="t-muted">{relative(Number(race.createdAt) - now)}</td></tr>
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <h2 className="t-h3">What the circuit must do</h2>
            {race.meta.spec?.source && <pre className="ds-textarea ds-textarea--code" style={{ whiteSpace: 'pre-wrap' }}>{race.meta.spec.source}</pre>}
            <Disclosure summary={`Answer table (${rows} cases)`} defaultOpen={rows <= 16}>
              <AnswerTable table={table} nIn={race.nIn} nOut={race.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} />
            </Disclosure>
          </Card>
        </div>

        <aside className="sticky-aside stack gap-4">
          <Card>
            <div className="stack gap-5">
              <Stat label={race.solved ? 'Reward, fully paid' : 'Reward left'} value={<Amount value={race.solved ? race.reward : race.reward - race.paidOut} token={race.token} size="lg" />} />
              <div className="race-bar" role="img" aria-label={`Record ${race.record} gates, target ${race.target}`}><i style={{ width: `${progress * 100}%` }} /></div>
              <div className="cluster between t-small"><span className="mono">{race.startGates} start</span><strong className="mono">{race.record} record</strong><span className="mono">{race.target} target</span></div>
              {!race.solved && quote !== undefined && (
                <p className="t-small t-muted">Saving just one more gate pays <strong>{formatAmount(quote, race.token).n} {formatAmount(quote, race.token).symbol}</strong>. Gates get more valuable as circuits shrink, and 10% is reserved for reaching the target.</p>
              )}
              <p className="t-caption">No deadline, and the poster can’t withdraw. Anyone, including the poster, may compete. Sealed for {duration(race.minAge)} before publishing.</p>
            </div>
          </Card>
          {race.relaxAt > 0n && (
            <Callout tone="warning" title={`Target becomes ${race.pendingTarget} gates`}>
              {now < Number(race.relaxAt) ? `Takes effect ${relative(Number(race.relaxAt) - now)}, if the record is still above it.` : <Button size="sm" onClick={call('Apply the easier target', 'applyRelax', [BigInt(id)])}>Apply now</Button>}
            </Callout>
          )}
          {!race.solved && account?.toLowerCase() === race.poster.toLowerCase() && (
            <Card variant="sunken">
              <div className="stack gap-3">
                <strong className="t-small">Make the target easier</strong>
                <p className="t-caption">Between {race.target + 1} and {race.record - 1} gates. Takes effect after one day.</p>
                <input className="ds-input" type="number" aria-label="New target" value={relax} onChange={(e) => setRelax(e.target.value)} />
                <Button size="sm" variant="secondary" disabled={!(Number(relax) > race.target && Number(relax) < race.record)} onClick={call('Announce the easier target', 'announceRelax', [BigInt(id), Number(relax)])}>Announce</Button>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  )
}
