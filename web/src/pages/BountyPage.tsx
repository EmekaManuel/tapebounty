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
import { fetchBounty, fetchNetlist, fetchSubmissions, fetchTable, fetchTimes, namesOf, statusOf, SubStatus, WIN, type Bounty, type Submission } from '../lib/board'
import { inputBytes, rowBytes, rowValue } from '../lib/table'
import { errorMessage, send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { Solve } from '../components/Solve'
import { AnswerTable } from '../components/AnswerTable'
import { AddressLink, Amount, relative, short, useNow } from '../components/ui'

function Avatar({ address }: { address: Address }) {
  const h = parseInt(address.slice(2, 8), 16)
  const a = h % 360,
    b = (a + 60 + (h % 120)) % 360
  return <span className="avatar" style={{ background: `linear-gradient(135deg, hsl(${a} 65% 60%), hsl(${b} 65% 50%))` }} aria-hidden />
}

function subBadge(s: Submission, b: Bounty, rows: number) {
  const winner = b.best === s.index + 1
  if (winner) return <Badge tone="success" solid>{b.settled ? 'Winner' : 'Leading'}</Badge>
  switch (s.status) {
    case SubStatus.COMMITTED:
      return <Badge>Sealed</Badge>
    case SubStatus.REVEALED:
      return <Badge tone="warning">Checking {Math.round((100 * s.checkedUpTo) / rows)}%</Badge>
    case SubStatus.VALID:
      return <Badge tone="success">Passed</Badge>
    case SubStatus.INVALID:
      return <Badge tone="danger">Failed</Badge>
    default:
      return null
  }
}

export function BountyPage() {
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
      const [b, s, t] = await Promise.all([fetchBounty(id), fetchSubmissions(id), fetchTimes(id)])
      setBounty(b)
      setSubs(s)
      setSettleAt(t.settleAt)
    } catch (e) {
      setErr(errorMessage(e))
    }
  }, [id])

  useEffect(() => {
    refresh()
    fetchTable(id).then((h) => setTable(hexToBytes(h))).catch(() => {})
    const t = setInterval(refresh, 8_000)
    return () => clearInterval(t)
  }, [id, refresh])

  useEffect(() => {
    if (!leaderKey || leaderKey.startsWith('undefined')) return setLeaderEls(undefined)
    const [cpu, id] = leaderKey.split(':')
    fetchNetlist(cpu as Address, BigInt(id)).then((nl) => setLeaderEls(decode(nl))).catch(() => setLeaderEls(undefined))
  }, [leaderKey])

  if (err)
    return (
      <div className="container section">
        <EmptyState icon={<Clock size={22} />} title="We couldn’t find this bounty" action={<Button to="/">See all bounties</Button>}>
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
  const status = statusOf(bounty, now, settleAt)
  const leader = bounty.best ? subs[bounty.best - 1] : undefined
  const canSettle = !bounty.settled && now > settleAt
  const phaseIndex = bounty.settled ? 3 : now <= bounty.deadline && !(bounty.win === 0 && leader) ? 0 : canSettle ? 2 : 1

  async function settle() {
    if (!wallet) return connect()
    await tx.run(
      leader ? 'Releasing the payment' : 'Refunding the poster',
      [{ label: leader ? 'Pay the winner' : 'Return the reward', run: (s) => send(wallet, { address: config.board, abi: bountyBoardAbi, functionName: 'finalize', args: [BigInt(id)] }, s) }],
      { title: leader ? 'Payment sent' : 'Refund sent', body: leader ? 'The reward was sent to the winning solver.' : 'The reward was returned to the poster.' },
    )
    refresh()
  }

  return (
    <div className="container">
      <section className="bounty-hero">
        <Link to="/" className="link-quiet t-small">
          <ArrowLeft size={14} /> All bounties
        </Link>
        <div className="cluster gap-2">
          <Badge tone={status.tone === 'neutral' ? 'neutral' : status.tone} dot>{status.label}</Badge>
          <Badge>{WIN[bounty.win]}</Badge>
        </div>
        <h1 className="t-h1">{bounty.meta.title}</h1>
        <p className="t-lead" style={{ maxWidth: 720 }}>{bounty.meta.description}</p>
        <span className="t-small t-subtle">
          Posted by <AddressLink address={bounty.requester} /> · Bounty #{bounty.id}
        </span>
      </section>

      <div className="layout-main-aside">
        <div className="stack gap-6">
          {/* What it must do */}
          <Card>
            <div className="stack gap-5">
              <div className="stack gap-1">
                <h2 className="t-h3">What the circuit must do</h2>
                <p className="t-small t-muted">
                  It looks at {bounty.nIn} yes/no input{bounty.nIn === 1 ? '' : 's'} and gives {bounty.nOut} answer{bounty.nOut === 1 ? '' : 's'}. The{' '}
                  <Term k="truthTable">answer table</Term> below lists all {rows.toLocaleString()} cases. A winning circuit must match every one.
                </p>
              </div>
              <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                <div className="stack gap-2">
                  <span className="t-label">Inputs</span>
                  <div className="var-chips">
                    {names.inputLabels.map((l, i) => (
                      <span key={i} className="chip" title={`Use as ${names.inputs[i]}`}>{l}</span>
                    ))}
                  </div>
                </div>
                <div className="stack gap-2">
                  <span className="t-label">Answers</span>
                  <div className="var-chips">
                    {names.outputLabels.map((l, k) => (
                      <span key={k} className="chip chip--accent" title={`Write as ${names.outputs[k]}`}>{l}</span>
                    ))}
                  </div>
                </div>
              </div>
              {bounty.meta.spec?.source && (
                <div className="stack gap-2">
                  <span className="t-label">The poster’s rule</span>
                  <pre className="ds-textarea ds-textarea--code" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{bounty.meta.spec.source}</pre>
                </div>
              )}
              <Disclosure summary={`Answer table (${rows.toLocaleString()} cases)`} defaultOpen={rows <= 16}>
                <AnswerTable table={table} nIn={bounty.nIn} nOut={bounty.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} />
              </Disclosure>
            </div>
          </Card>

          {leader && leaderEls && (
            <Card>
              <div className="stack gap-4">
                <div className="cluster between gap-3">
                  <div className="stack gap-1">
                    <h2 className="t-h3">{bounty.settled ? 'Winning circuit' : 'Leading circuit'}</h2>
                    <span className="t-small t-muted">
                      Circuit #{leader.circuitId.toString()} · {leader.gateCount} NAND gates · passed all {rows.toLocaleString()} cases
                    </span>
                  </div>
                  <Badge tone="success">Verified</Badge>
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
                <h2 className="t-h3">Answers</h2>
                <span className="t-small t-muted">{subs.length} submitted</span>
              </div>
              {subs.length === 0 ? (
                <p className="t-small t-muted" style={{ padding: 'var(--space-4) 0' }}>No answers yet. Be the first.</p>
              ) : (
                <div>
                  {subs.map((s) => (
                    <div key={s.index}>
                      <div className="answer-row">
                        <Avatar address={s.solver} />
                        <div className="stack">
                          <span className="t-small">
                            <AddressLink address={s.solver} label={account && s.solver.toLowerCase() === account.toLowerCase() ? 'You' : short(s.solver)} />
                          </span>
                          <span className="t-caption">
                            Reserved {relative(s.committedAt - now)}
                            {s.status >= SubStatus.REVEALED && ` · circuit #${s.circuitId} · ${s.gateCount} gates`}
                          </span>
                        </div>
                        <div className="cluster gap-2">
                          {subBadge(s, bounty, rows)}
                          {s.status >= SubStatus.REVEALED && (
                            <Button variant="ghost" size="sm" onClick={() => setProofOf(proofOf === s.index ? undefined : s.index)}>
                              {proofOf === s.index ? 'Hide' : 'Verify'}
                            </Button>
                          )}
                        </div>
                      </div>
                      {proofOf === s.index && <Proof bounty={bounty} table={table} sub={s} />}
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
              <Stat label="Reward" value={<Amount value={bounty.reward} token={bounty.token} size="lg" />} hint={<>Held in <Term k="escrow">escrow</Term> by the contract</>} />
              <div className="timeline" aria-label="Bounty progress">
                {['Open', 'Checking', 'Paid'].map((l, i) => (
                  <div key={l} className={`timeline__item ${i < phaseIndex ? 'timeline__item--done' : i === phaseIndex ? 'timeline__item--current' : ''}`}>
                    <span className="timeline__bar" />
                    {l}
                  </div>
                ))}
              </div>
              <p className="t-small t-muted">{status.detail}</p>
              <div className="stack gap-2 t-small">
                {!bounty.settled && now <= bounty.deadline && (
                  <div className="cluster between"><span className="t-muted">Closes</span><span>{relative(bounty.deadline - now)}</span></div>
                )}
                {!bounty.settled && now < settleAt && (bounty.best || now > bounty.deadline) && (
                  <div className="cluster between"><span className="t-muted">Payout unlocks</span><span>{relative(settleAt - now)}</span></div>
                )}
                <div className="cluster between"><span className="t-muted">Answers</span><span>{subs.length}</span></div>
                {bounty.maxGates > 0 && <div className="cluster between"><span className="t-muted">Gate limit</span><span>{bounty.maxGates}</span></div>}
              </div>
              {leader && (
                <Callout tone="success" icon={<Trophy size={18} />} title={bounty.settled ? 'Winner' : 'Currently leading'}>
                  <AddressLink address={leader.solver} /> with {leader.gateCount} gates
                </Callout>
              )}
              {canSettle && (
                <Button block onClick={settle}>{leader ? 'Release payment to winner' : 'Refund the poster'}</Button>
              )}
              {!bounty.settled && now <= bounty.deadline && (
                <Button block variant="secondary" onClick={() => document.getElementById('solve')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  Submit an answer
                </Button>
              )}
            </div>
          </Card>
          <Card variant="sunken">
            <div className="cluster gap-3" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
              <ShieldCheck size={20} className="t-accent" />
              <p className="t-small t-muted">
                No judges. The contract tests each answer on all {rows.toLocaleString()} cases using TapeOut. <Link to="/how" className="link">How it works</Link>
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** Re-checks a submission independently from the browser by calling TapeOut eval() for every case. */
function Proof({ bounty, table, sub }: { bounty: Bounty; table: Uint8Array; sub: Submission }) {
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

  return (
    <Card variant="sunken" className="proof">
      <div className="stack gap-4">
        <div className="stack gap-1">
          <strong className="t-small">Check it yourself</strong>
          <span className="t-small t-muted">
            Runs circuit #{sub.circuitId.toString()} on all {rows} cases straight from your browser, without trusting this website’s servers.
          </span>
        </div>
        {res && <Progress value={res.done} max={rows} label={res.running ? 'Checking…' : res.bad === undefined ? 'Done' : 'Stopped'} />}
        {res && !res.running && res.bad === undefined && <Callout tone="success" icon={<CheckCircle2 size={18} />}>All {rows} cases match the answer table.</Callout>}
        {res?.bad !== undefined && <Callout tone="danger">Case {res.bad + 1} doesn’t match.</Callout>}
        <div className="cluster gap-3">
          <Button variant="secondary" size="sm" onClick={run} loading={res?.running}>{res ? 'Run again' : 'Run the check'}</Button>
          <a className="link-quiet t-small" href={`${config.explorer}/address/${sub.cpu}`} target="_blank" rel="noreferrer">
            View circuit on explorer ↗
          </a>
        </div>
        <span className="t-caption">Fingerprint {short(sub.commitHash)} · processor {short(sub.cpu)}</span>
      </div>
    </Card>
  )
}
