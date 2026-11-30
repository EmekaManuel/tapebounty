import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { hexToBytes, type Address } from 'viem'
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck, Trophy } from 'lucide-react'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { circuitsAbi } from '../abi/tapeout'
import { config } from '../config'
import { Badge, Button, Callout, Card, Disclosure, EmptyState, Progress, Skeleton, Stat, Term } from '../design'
import { decode, type Element } from '../lib/netlist'
import { CircuitDiagram } from '../components/CircuitDiagram'
import { fetchBounty, fetchNetlist, fetchSubmissions, fetchTable, fetchTimes, namesOf, statusOf, SubStatus, type Bounty, type Submission } from '../lib/board'
import { inputBytes, rowBytes, rowValue } from '../lib/table'
import { errorMessage, send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { Solve } from '../components/Solve'
import { AnswerTable } from '../components/AnswerTable'
import { AddressLink, Amount, relative, short, useNow } from '../components/ui'
import { useT } from '../i18n/context'
import type { Dict } from '../i18n/dictionary'

function Avatar({ address }: { address: Address }) {
  const h = parseInt(address.slice(2, 8), 16)
  const a = h % 360,
    b = (a + 60 + (h % 120)) % 360
  return <span className="avatar" style={{ background: `linear-gradient(135deg, hsl(${a} 65% 60%), hsl(${b} 65% 50%))` }} aria-hidden />
}

function subBadge(s: Submission, b: Bounty, rows: number, t: Dict['bountyPage']['badge']) {
  const winner = b.best === s.index + 1
  if (winner) return <Badge tone="success" solid>{b.settled ? t.winner : t.leading}</Badge>
  switch (s.status) {
    case SubStatus.COMMITTED:
      return <Badge>{t.sealed}</Badge>
    case SubStatus.REVEALED:
      return <Badge tone="warning">{t.checking(Math.round((100 * s.checkedUpTo) / rows))}</Badge>
    case SubStatus.VALID:
      return <Badge tone="success">{t.passed}</Badge>
    case SubStatus.INVALID:
      return <Badge tone="danger">{t.failed}</Badge>
    default:
      return null
  }
}

export function BountyPage() {
  const t = useT()
  const bp = t.bountyPage
  const id = Number(useParams().id)
  const now = useNow()
  const { wallet, account, connect } = useWallet()
  const tx = useTxFlow()
  const [bounty, setBounty] = useState<Bounty>()
  const [table, setTable] = useState<Uint8Array>()
  const [subs, setSubs] = useState<Submission[]>([])
  const [settleAt, setSettleAt] = useState(0)
  const [err, setErr] = useState<string>()
  const [proofOf, setProofOf] = useState<number>()
  const [leaderEls, setLeaderEls] = useState<Element[]>()
  const leaderKey = bounty?.best ? `${subs[bounty.best - 1]?.cpu}:${subs[bounty.best - 1]?.circuitId}` : ''

  const refresh = useCallback(async () => {
    try {
      const [b, s, times] = await Promise.all([fetchBounty(id), fetchSubmissions(id), fetchTimes(id)])
      setBounty(b)
      setSubs(s)
      setSettleAt(times.settleAt)
    } catch (e) {
      setErr(errorMessage(e))
    }
  }, [id])

  useEffect(() => {
    refresh()
    fetchTable(id).then((h) => setTable(hexToBytes(h))).catch(() => {})
    const timer = setInterval(refresh, 8_000)
    return () => clearInterval(timer)
  }, [id, refresh])

  useEffect(() => {
    if (!leaderKey || leaderKey.startsWith('undefined')) return setLeaderEls(undefined)
    const [cpu, circuitId] = leaderKey.split(':')
    fetchNetlist(cpu as Address, BigInt(circuitId)).then((nl) => setLeaderEls(decode(nl))).catch(() => setLeaderEls(undefined))
  }, [leaderKey])

  if (err)
    return (
      <div className="container section">
        <EmptyState icon={<Clock size={22} />} title={bp.notFoundTitle} action={<Button to="/">{bp.seeAll}</Button>}>
          {err}
        </EmptyState>
      </div>
    )

  if (!bounty || !table)
    return (
      <div className="container bounty-hero">
        <Skeleton w={120} h={20} />
        <Skeleton w="60%" h={40} />
        <Skeleton w="80%" h={18} />
      </div>
    )

  const names = namesOf(bounty)
  const rows = 1 << bounty.nIn
  const rowsStr = t.common.casesCount(rows)
  const status = statusOf(bounty, now, settleAt)
  const leader = bounty.best ? subs[bounty.best - 1] : undefined
  const canSettle = !bounty.settled && now > settleAt
  const phaseIndex = bounty.settled ? 3 : now <= bounty.deadline && !(bounty.win === 0 && leader) ? 0 : canSettle ? 2 : 1

  async function settle() {
    if (!wallet) return connect()
    await tx.run(
      leader ? bp.settle.releasing : bp.settle.refunding,
      [{ label: leader ? bp.settle.payWinner : bp.settle.returnReward, run: (s) => send(wallet, { address: config.board, abi: bountyBoardAbi, functionName: 'finalize', args: [BigInt(id)] }, s) }],
      { title: leader ? bp.settle.paymentSentTitle : bp.settle.refundSentTitle, body: leader ? bp.settle.paymentSentBody : bp.settle.refundSentBody },
    )
    refresh()
  }

  return (
    <div className="container">
      <section className="bounty-hero">
        <Link to="/" className="link-quiet t-small">
          <ArrowLeft size={14} /> {bp.allBounties}
        </Link>
        <div className="cluster gap-2">
          <Badge tone={status.tone === 'neutral' ? 'neutral' : status.tone} dot>{status.label}</Badge>
          <Badge>{bounty.win === 0 ? t.common.winFirst : t.common.winSmallest}</Badge>
        </div>
        <h1 className="t-h1">{bounty.meta.title}</h1>
        <p className="t-lead" style={{ maxWidth: 720 }}>{bounty.meta.description}</p>
        <span className="t-small t-subtle">
          {t.common.posted(<AddressLink address={bounty.requester} />, bounty.id)}
        </span>
      </section>

      <div className="layout-main-aside">
        <div className="stack gap-6">
          {/* What it must do */}
          <Card>
            <div className="stack gap-5">
              <div className="stack gap-1">
                <h2 className="t-h3">{bp.whatTitle}</h2>
                <p className="t-small t-muted">{bp.whatBody(bounty.nIn, bounty.nOut, rowsStr)}</p>
              </div>
              <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                <div className="stack gap-2">
                  <span className="t-label">{bp.inputsLabel}</span>
                  <div className="var-chips">
                    {names.inputLabels.map((l, i) => (
                      <span key={i} className="chip" title={bp.useAs(names.inputs[i])}>{l}</span>
                    ))}
                  </div>
                </div>
                <div className="stack gap-2">
                  <span className="t-label">{bp.answersLabel}</span>
                  <div className="var-chips">
                    {names.outputLabels.map((l, k) => (
                      <span key={k} className="chip chip--accent" title={bp.writeAs(names.outputs[k])}>{l}</span>
                    ))}
                  </div>
                </div>
              </div>
              {bounty.meta.spec?.source && (
                <div className="stack gap-2">
                  <span className="t-label">{bp.posterRule}</span>
                  <pre className="ds-textarea ds-textarea--code" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{bounty.meta.spec.source}</pre>
                </div>
              )}
              <Disclosure summary={bp.answerTableSummary(rowsStr)} defaultOpen={rows <= 16}>
                <AnswerTable table={table} nIn={bounty.nIn} nOut={bounty.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} />
              </Disclosure>
            </div>
          </Card>

          {leader && leaderEls && (
            <Card>
              <div className="stack gap-4">
                <div className="cluster between gap-3">
                  <div className="stack gap-1">
                    <h2 className="t-h3">{bounty.settled ? bp.winningCircuit : bp.leadingCircuit}</h2>
                    <span className="t-small t-muted">
                      {bp.circuitSummary(leader.circuitId.toString(), leader.gateCount, rowsStr)}
                    </span>
                  </div>
                  <Badge tone="success">{bp.verified}</Badge>
                </div>
                <div className="circuit-frame">
                  <CircuitDiagram els={leaderEls} nIn={bounty.nIn} nOut={bounty.nOut} inputLabels={names.inputs} outputLabels={names.outputs} />
                </div>
              </div>
            </Card>
          )}

          <Solve bounty={bounty} table={table} subs={subs} now={now} onChange={refresh} />

          {/* Answers */}
          <Card>
            <div className="stack gap-2">
              <div className="cluster between">
                <h2 className="t-h3">{bp.answersTitle}</h2>
                <span className="t-small t-muted">{bp.submittedCount(subs.length)}</span>
              </div>
              {subs.length === 0 ? (
                <p className="t-small t-muted" style={{ padding: 'var(--space-4) 0' }}>{bp.noAnswers}</p>
              ) : (
                <div>
                  {subs.map((s) => (
                    <div key={s.index}>
                      <div className="answer-row">
                        <Avatar address={s.solver} />
                        <div className="stack">
                          <span className="t-small">
                            <AddressLink address={s.solver} label={account && s.solver.toLowerCase() === account.toLowerCase() ? bp.you : short(s.solver)} />
                          </span>
                          <span className="t-caption">
                            {s.status >= SubStatus.REVEALED
                              ? bp.reservedWithCircuit(relative(s.committedAt - now), String(s.circuitId), s.gateCount)
                              : bp.reserved(relative(s.committedAt - now))}
                          </span>
                        </div>
                        <div className="cluster gap-2">
                          {subBadge(s, bounty, rows, bp.badge)}
                          {s.status >= SubStatus.REVEALED && (
                            <Button variant="ghost" size="sm" onClick={() => setProofOf(proofOf === s.index ? undefined : s.index)}>
                              {proofOf === s.index ? bp.hide : bp.verify}
                            </Button>
                          )}
                        </div>
                      </div>
                      {proofOf === s.index && <Proof bounty={bounty} table={table} sub={s} t={bp.proof} />}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Aside: reward and status */}
        <aside className="sticky-aside stack gap-4">
          <Card>
            <div className="stack gap-5">
              <Stat label={bp.rewardLabel} value={<Amount value={bounty.reward} token={bounty.token} size="lg" />} hint={bp.escrowHint} />
              <div className="timeline" aria-label={bp.whatTitle}>
                {bp.timeline.map((l, i) => (
                  <div key={l} className={`timeline__item ${i < phaseIndex ? 'timeline__item--done' : i === phaseIndex ? 'timeline__item--current' : ''}`}>
                    <span className="timeline__bar" />
                    {l}
                  </div>
                ))}
              </div>
              <p className="t-small t-muted">{status.detail}</p>
              <div className="stack gap-2 t-small">
                {!bounty.settled && now <= bounty.deadline && (
                  <div className="cluster between"><span className="t-muted">{bp.closes}</span><span>{relative(bounty.deadline - now)}</span></div>
                )}
                {!bounty.settled && now < settleAt && (bounty.best || now > bounty.deadline) && (
                  <div className="cluster between"><span className="t-muted">{bp.payoutUnlocks}</span><span>{relative(settleAt - now)}</span></div>
                )}
                <div className="cluster between"><span className="t-muted">{bp.answersCount}</span><span>{subs.length}</span></div>
                {bounty.maxGates > 0 && <div className="cluster between"><span className="t-muted">{bp.gateLimit}</span><span>{bounty.maxGates}</span></div>}
              </div>
              {leader && (
                <Callout tone="success" icon={<Trophy size={18} />} title={bounty.settled ? bp.winnerTitle : bp.leadingTitle}>
                  <AddressLink address={leader.solver} /> {bp.leaderBody(leader.gateCount)}
                </Callout>
              )}
              {canSettle && (
                <Button block onClick={settle}>{leader ? bp.releasePayment : bp.refund}</Button>
              )}
              {!bounty.settled && now <= bounty.deadline && (
                <Button block variant="secondary" onClick={() => document.getElementById('solve')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  {bp.submitAnswer}
                </Button>
              )}
            </div>
          </Card>
          <Card variant="sunken">
            <div className="cluster gap-3" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <ShieldCheck size={20} className="t-accent" />
              <p className="t-small t-muted">
                {bp.noJudges(rowsStr)} <Link to="/how" className="link">{bp.howItWorksLink}</Link>
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** Re-checks a submission independently from the browser by calling TapeOut eval() for every case. */
function Proof({ bounty, table, sub, t }: { bounty: Bounty; table: Uint8Array; sub: Submission; t: Dict['bountyPage']['proof'] }) {
  const [res, setRes] = useState<{ done: number; bad?: number; running: boolean }>()
  const rows = 1 << bounty.nIn

  async function run() {
    setRes({ done: 0, running: true })
    const batch = 32
    for (let start = 0; start < rows; start += batch) {
      const xs = Array.from({ length: Math.min(batch, rows - start) }, (_, k) => start + k)
      const outs = await Promise.all(xs.map((x) => publicClient.readContract({ address: sub.cpu, abi: circuitsAbi, functionName: 'eval', args: [sub.circuitId, inputBytes(x, bounty.nIn)] })))
      for (let k = 0; k < xs.length; k++) {
        const padded = new Uint8Array(rowBytes(bounty.nOut))
        padded.set(hexToBytes(outs[k]).slice(0, padded.length))
        if (rowValue(padded, 0, bounty.nOut) !== rowValue(table, xs[k], bounty.nOut)) return setRes({ done: xs[k], bad: xs[k], running: false })
      }
      setRes({ done: start + xs.length, running: true })
    }
    setRes({ done: rows, running: false })
  }

  const rowsStr = `${rows}`
  return (
    <Card variant="sunken" className="proof">
      <div className="stack gap-4">
        <div className="stack gap-1">
          <strong className="t-small">{t.title}</strong>
          <span className="t-small t-muted">{t.body(rowsStr)}</span>
        </div>
        {res && <Progress value={res.done} max={rows} label={res.running ? t.checking : res.bad === undefined ? t.done : t.stopped} />}
        {res && !res.running && res.bad === undefined && <Callout tone="success" icon={<CheckCircle2 size={18} />}>{t.allMatch(rowsStr)}</Callout>}
        {res?.bad !== undefined && <Callout tone="danger">{t.mismatch(res.bad + 1)}</Callout>}
        <div className="cluster gap-3">
          <Button variant="secondary" size="sm" onClick={run} loading={res?.running}>{res ? t.runAgain : t.runCheck}</Button>
          <a className="link-quiet t-small" href={`${config.explorer}/address/${sub.cpu}`} target="_blank" rel="noreferrer">
            {t.viewOnExplorer}
          </a>
        </div>
        <span className="t-caption">{t.fingerprint(short(sub.commitHash))} · {t.processor(short(sub.cpu))}</span>
      </div>
    </Card>
  )
}
