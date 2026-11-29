import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { hexToBytes } from 'viem'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { circuitsAbi } from '../abi/tapeout'
import { config } from '../config'
import {
  fetchBounty,
  fetchNetlist,
  fetchSubmissions,
  fetchTable,
  fetchTimes,
  phaseOf,
  SubStatus,
  WIN,
  type Bounty,
  type Submission,
} from '../lib/board'
import { decode, stats } from '../lib/netlist'
import { inputBytes, rowBytes, rowValue } from '../lib/table'
import { errorMessage, send } from '../lib/tx'
import { publicClient, useWallet } from '../lib/wallet'
import { Solve } from '../components/Solve'
import { TruthTable } from '../components/TruthTable'
import { AddressLink, Amount, duration, Notice, Pill, short, useNow } from '../components/ui'

const STATUS_TONE = ['neutral', 'neutral', 'warn', 'good', 'bad'] as const
const STATUS_LABEL = ['—', 'committed', 'revealed', 'valid', 'invalid']

export function BountyPage() {
  const id = Number(useParams().id)
  const now = useNow()
  const { wallet, account } = useWallet()
  const [bounty, setBounty] = useState<Bounty>()
  const [table, setTable] = useState<Uint8Array>()
  const [subs, setSubs] = useState<Submission[]>([])
  const [settleAt, setSettleAt] = useState(0)
  const [err, setErr] = useState<string>()
  const [busy, setBusy] = useState<string>()
  const [proofOf, setProofOf] = useState<number>()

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
    const t = setInterval(refresh, 10_000)
    return () => clearInterval(t)
  }, [id, refresh])

  if (err) return <div className="page"><Notice tone="bad">{err}</Notice></div>
  if (!bounty || !table) return <div className="page dim">Loading bounty #{id}…</div>

  const phase = phaseOf(bounty, now)
  const leader = bounty.best ? subs[bounty.best - 1] : undefined
  const canFinalize = !bounty.settled && now > settleAt

  async function finalize() {
    if (!wallet) return
    setBusy('Finalizing…')
    try {
      await send(wallet, { address: config.board, abi: bountyBoardAbi, functionName: 'finalize', args: [BigInt(id)] })
      await refresh()
    } catch (e) {
      setErr(errorMessage(e))
    } finally {
      setBusy(undefined)
    }
  }

  return (
    <div className="page">
      <Link to="/" className="dim">
        ← All bounties
      </Link>
      <div className="bounty-head">
        <div>
          <div className="card-top">
            <Pill tone={phase === 'open' ? 'good' : phase === 'settled' ? 'neutral' : 'warn'}>{phase}</Pill>
            <Pill>{WIN[bounty.win]}</Pill>
            <span className="dim mono">#{bounty.id}</span>
          </div>
          <h1>{bounty.meta.title}</h1>
          <p>{bounty.meta.description}</p>
        </div>
        <div className="reward-box">
          <span className="dim">Reward</span>
          <Amount value={bounty.reward} token={bounty.token} />
          <span className="dim">
            {phase === 'open'
              ? `closes in ${duration(bounty.deadline - now)}`
              : bounty.settled
                ? 'settled'
                : now > settleAt
                  ? 'ready to finalize'
                  : `settles in ${duration(settleAt - now)}`}
          </span>
          {canFinalize && (
            <button className="btn" onClick={finalize} disabled={!!busy || !account}>
              {busy ?? (leader ? 'Finalize and pay winner' : 'Finalize and refund')}
            </button>
          )}
        </div>
      </div>

      <div className="kv wide">
        <span>Shape</span>
        <span className="mono">
          {bounty.nIn} inputs → {bounty.nOut} outputs ({(1 << bounty.nIn).toLocaleString()} rows)
        </span>
        {bounty.meta.inputs && (
          <>
            <span>Inputs</span>
            <span>{bounty.meta.inputs}</span>
          </>
        )}
        {bounty.meta.outputs && (
          <>
            <span>Outputs</span>
            <span>{bounty.meta.outputs}</span>
          </>
        )}
        <span>Requester</span>
        <AddressLink address={bounty.requester} />
        <span>Gate cap</span>
        <span>{bounty.maxGates || 'none'}</span>
        <span>Reveal window</span>
        <span>{duration(bounty.revealWindow)}</span>
        <span>Spec storage</span>
        <AddressLink address={bounty.table} />
      </div>

      <div className="two-col">
        <div className="panel">
          <h3>Specification</h3>
          {bounty.meta.spec && (
            <pre className="code">{bounty.meta.spec.source}</pre>
          )}
          <TruthTable table={table} nIn={bounty.nIn} nOut={bounty.nOut} inputs={bounty.meta.inputs} outputs={bounty.meta.outputs} />
        </div>
        {!bounty.settled ? (
          <Solve bounty={bounty} table={table} subs={subs} now={now} onChange={refresh} />
        ) : (
          <div className="panel">
            <h3>Result</h3>
            {leader ? (
              <Notice tone="good">
                Won by <AddressLink address={leader.solver} /> with circuit #{leader.circuitId.toString()} ({leader.gateCount} gates).
              </Notice>
            ) : (
              <Notice>No valid submission. The reward was refunded.</Notice>
            )}
          </div>
        )}
      </div>

      <div className="panel">
        <h3>Submissions ({subs.length})</h3>
        {subs.length === 0 ? (
          <p className="dim">No commits yet. Be the first.</p>
        ) : (
          <table className="subs">
            <thead>
              <tr>
                <th>#</th>
                <th>Solver</th>
                <th>Committed</th>
                <th>Circuit</th>
                <th>Gates</th>
                <th>Verified</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.index} className={bounty.best === s.index + 1 ? 'row-on' : ''}>
                  <td className="mono">{s.index}</td>
                  <td>
                    <AddressLink address={s.solver} />
                  </td>
                  <td className="dim">{duration(now - s.committedAt)} ago</td>
                  <td className="mono">{s.status >= SubStatus.REVEALED ? `#${s.circuitId}` : 'sealed'}</td>
                  <td className="mono">{s.status >= SubStatus.REVEALED ? s.gateCount : '—'}</td>
                  <td className="mono">
                    {s.status >= SubStatus.REVEALED ? `${s.checkedUpTo}/${1 << bounty.nIn}` : '—'}
                  </td>
                  <td>
                    <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
                    {bounty.best === s.index + 1 && <Pill tone="accent">{bounty.settled ? 'winner' : 'leader'}</Pill>}
                  </td>
                  <td>
                    {s.status >= SubStatus.REVEALED && (
                      <button className="btn-ghost small" onClick={() => setProofOf(proofOf === s.index ? undefined : s.index)}>
                        proof
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {proofOf !== undefined && subs[proofOf] && <Proof bounty={bounty} table={table} sub={subs[proofOf]} />}
      </div>
    </div>
  )
}

/** Independently re-checks a submission from the browser: fetches the netlist and calls eval() over RPC for every row. */
function Proof({ bounty, table, sub }: { bounty: Bounty; table: Uint8Array; sub: Submission }) {
  const [netlist, setNetlist] = useState<string>()
  const [res, setRes] = useState<{ done: number; bad?: number; running: boolean }>()
  const rows = 1 << bounty.nIn

  useEffect(() => {
    fetchNetlist(sub.cpu, sub.circuitId).then(setNetlist).catch(() => {})
  }, [sub.cpu, sub.circuitId])

  async function reverify() {
    setRes({ done: 0, running: true })
    const batch = 32
    for (let start = 0; start < rows; start += batch) {
      const xs = Array.from({ length: Math.min(batch, rows - start) }, (_, k) => start + k)
      const outs = await Promise.all(
        xs.map((x) =>
          publicClient.readContract({ address: sub.cpu, abi: circuitsAbi, functionName: 'eval', args: [sub.circuitId, inputBytes(x, bounty.nIn)] }),
        ),
      )
      for (let k = 0; k < xs.length; k++) {
        const out = hexToBytes(outs[k])
        const padded = new Uint8Array(rowBytes(bounty.nOut))
        padded.set(out.slice(0, padded.length))
        if (rowValue(padded, 0, bounty.nOut) !== rowValue(table, xs[k], bounty.nOut)) {
          setRes({ done: xs[k], bad: xs[k], running: false })
          return
        }
      }
      setRes({ done: start + xs.length, running: true })
    }
    setRes({ done: rows, running: false })
  }

  const els = netlist ? decode(netlist as `0x${string}`) : undefined
  return (
    <div className="proof">
      <h4>
        Proof for submission #{sub.index}: circuit #{sub.circuitId.toString()} on {short(sub.cpu)}
      </h4>
      <div className="kv">
        <span>Solver</span>
        <AddressLink address={sub.solver} />
        <span>Commit hash</span>
        <span className="mono">{short(sub.commitHash)}</span>
        <span>Gate count</span>
        <span className="mono">
          {sub.gateCount} (on-chain flattened){els && ` · ${stats(els).nand} NAND in netlist`}
        </span>
        <span>Netlist</span>
        <span className="mono break">{netlist ? `${netlist.slice(0, 66)}${netlist.length > 66 ? '…' : ''} (${(netlist.length - 2) / 2} bytes)` : 'loading…'}</span>
      </div>
      <button className="btn-ghost" onClick={reverify} disabled={res?.running}>
        {res?.running ? `Re-verifying… ${res.done}/${rows}` : 'Re-verify every row in your browser via eval()'}
      </button>
      {res && !res.running && res.bad === undefined && <Notice tone="good">✓ All {rows} rows match the on-chain spec.</Notice>}
      {res?.bad !== undefined && <Notice tone="bad">✗ Row {res.bad} does not match.</Notice>}
    </div>
  )
}
