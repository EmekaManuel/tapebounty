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
import { useT } from '../i18n/context'

type Records = Awaited<ReturnType<typeof fetchRecords>>

export function RacePage() {
  const t = useT()
  const r_ = t.racePage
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
    const timer = setInterval(refresh, 8_000)
    return () => clearInterval(timer)
  }, [id, refresh])

  const best = records.at(-1)
  const cpu = best?.cpu
  const cid = best?.circuitId
  useEffect(() => {
    if (!cpu || cid === undefined) return
    fetchNetlist(cpu, cid).then((h) => setEls(decode(h))).catch(() => setEls(undefined))
  }, [cpu, cid])

  if (err && !race) return <div className="container section"><Callout tone="danger" title={r_.loadError}>{err}</Callout></div>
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
        <Link to="/" className="link-quiet t-small"><ArrowLeft size={14} /> {r_.allBounties}</Link>
        <div className="cluster gap-2">
          <Badge dot tone={race.solved ? 'neutral' : 'success'}>{race.solved ? r_.solved : r_.openUntilSolved}</Badge>
          <Badge>{r_.recordRace}</Badge>
        </div>
        <h1 className="t-h1">{race.meta.title}</h1>
        <p className="t-lead">{race.meta.description}</p>
        <span className="t-small t-subtle">{r_.postedBy(<AddressLink address={race.poster} />, id)}</span>
      </section>

      <div className="layout-main-aside">
        <div className="stack gap-6">
          <RaceSolve race={race} table={table} now={now} onChange={refresh} />
          {best && els && (
            <Card>
              <div className="stack gap-4">
                <h2 className="t-h3">{race.solved ? r_.finalCircuit : r_.currentRecord} · {r_.gatesSuffix(best.gates)}</h2>
                <div className="circuit-frame">
                  <CircuitDiagram els={els} nIn={race.nIn} nOut={race.nOut} inputLabels={names.inputs} outputLabels={names.outputs} />
                </div>
              </div>
            </Card>
          )}
          <Card>
            <h2 className="t-h3">{r_.recordHistory}</h2>
            <div className="ds-table-wrap">
              <table className="ds-table">
                <thead><tr><th>{r_.thSolver}</th><th>{r_.thGates}</th><th>{r_.thSaved}</th><th>{r_.thPaid}</th><th>{r_.thWhen}</th></tr></thead>
                <tbody>
                  {[...records].reverse().map((r, i) => (
                    <tr key={i}>
                      <td><AddressLink address={r.solver} /> {r.finisher && <Badge tone="success">{r_.reachedTarget}</Badge>}</td>
                      <td className="mono">{r.previous} → {r.gates}</td>
                      <td className="mono">{r.previous - r.gates}</td>
                      <td>{formatAmount(r.paid, race.token).n} {formatAmount(r.paid, race.token).symbol}</td>
                      <td className="t-muted">{relative(Number(r.at) - now)}</td>
                    </tr>
                  ))}
                  <tr><td className="t-muted">{r_.startingSize}</td><td className="mono">{race.startGates}</td><td /><td /><td className="t-muted">{relative(Number(race.createdAt) - now)}</td></tr>
                </tbody>
              </table>
            </div>
          </Card>
          <Card>
            <h2 className="t-h3">{r_.whatTitle}</h2>
            {race.meta.spec?.source && <pre className="ds-textarea ds-textarea--code" style={{ whiteSpace: 'pre-wrap' }}>{race.meta.spec.source}</pre>}
            <Disclosure summary={r_.answerTableSummary(t.common.casesCount(rows))} defaultOpen={rows <= 16}>
              <AnswerTable table={table} nIn={race.nIn} nOut={race.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} />
            </Disclosure>
          </Card>
        </div>

        <aside className="sticky-aside stack gap-4">
          <Card>
            <div className="stack gap-5">
              <Stat label={race.solved ? r_.rewardFullyPaid : r_.rewardLeft} value={<Amount value={race.solved ? race.reward : race.reward - race.paidOut} token={race.token} size="lg" />} />
              <div className="race-bar" role="img" aria-label={r_.progressAria(race.record, race.target)}><i style={{ width: `${progress * 100}%` }} /></div>
              <div className="cluster between t-small"><span className="mono">{r_.startLabel(race.startGates)}</span><strong className="mono">{r_.recordLabel(race.record)}</strong><span className="mono">{r_.targetLabel(race.target)}</span></div>
              {!race.solved && quote !== undefined && (
                <p className="t-small t-muted">{r_.oneMoreGate(`${formatAmount(quote, race.token).n} ${formatAmount(quote, race.token).symbol}`)}</p>
              )}
              <p className="t-caption">{r_.noDeadline(duration(race.minAge))}</p>
            </div>
          </Card>
          {race.relaxAt > 0n && (
            <Callout tone="warning" title={r_.relaxTitle(race.pendingTarget)}>
              {now < Number(race.relaxAt) ? r_.relaxPending(relative(Number(race.relaxAt) - now)) : <Button size="sm" onClick={call(r_.applyTargetTask, 'applyRelax', [BigInt(id)])}>{r_.applyNow}</Button>}
            </Callout>
          )}
          {!race.solved && account?.toLowerCase() === race.poster.toLowerCase() && (
            <Card variant="sunken">
              <div className="stack gap-3">
                <strong className="t-small">{r_.relaxTitleCard}</strong>
                <p className="t-caption">{r_.relaxBody(race.target + 1, race.record - 1)}</p>
                <input className="ds-input" type="number" aria-label={r_.newTargetAria} value={relax} onChange={(e) => setRelax(e.target.value)} />
                <Button size="sm" variant="secondary" disabled={!(Number(relax) > race.target && Number(relax) < race.record)} onClick={call(r_.announceTargetTask, 'announceRelax', [BigInt(id), Number(relax)])}>{r_.announce}</Button>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  )
}
