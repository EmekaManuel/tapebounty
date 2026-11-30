import { useEffect, useMemo, useState } from 'react'
import { encodeAbiParameters, formatEther, formatUnits, keccak256, parseEventLogs, toHex, type Address, type Hex } from 'viem'
import { RotateCcw, Send, Wallet } from 'lucide-react'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { circuitsAbi, erc20Abi, transistorsAbi } from '../abi/tapeout'
import { config } from '../config'
import { Badge, Button, Callout, Card, Disclosure, Field, Step, Steps, Term, type StepState } from '../design'
import { namesOf, rowsPerChunk, SubStatus, type Bounty, type Submission } from '../lib/board'
import { encode, parseSolution, stats, validate, type Element } from '../lib/netlist'
import { firstMismatch, rowValue } from '../lib/table'
import { send, type TxStage } from '../lib/tx'
import { useTxFlow, type TxTask } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { AnswerTable } from './AnswerTable'
import { duration } from './ui'

/** Local progress for one solver on one bounty. The salt must never be lost before reveal. */
type Saved = {
  src: string
  netlist?: Hex
  salt?: Hex
  subIndex?: number
  cpu?: Address
  circuitId?: string
  existing?: boolean
}

const keyOf = (bountyId: number, account: string) => `tb:sol:${config.board}:${bountyId}:${account.toLowerCase()}`

/** Example shown as placeholder text (never pre-filled, so a new visitor isn't greeted by an error). */
function example(b: Bounty) {
  const { inputs, outputs } = namesOf(b)
  return outputs.map((o) => `${o} = ${inputs[0]}${inputs[1] ? ` and not ${inputs[1]}` : ''}`).join('\n')
}

type Costs = { mintPrice: bigint; protocolFee: bigint; tapeoutFee: bigint; transistors: Address }

export function Solve({ bounty, table, subs, now, onChange }: { bounty: Bounty; table: Uint8Array; subs: Submission[]; now: number; onChange: () => void }) {
  const { wallet, account, connect } = useWallet()
  const tx = useTxFlow()
  const names = namesOf(bounty)
  const [saved, setSaved] = useState<Saved>({ src: '' })
  const [costs, setCosts] = useState<Costs>()
  const [importCpu, setImportCpu] = useState('')
  const [importId, setImportId] = useState('')
  const [importErr, setImportErr] = useState<string>()

  useEffect(() => {
    if (!account) return
    const raw = localStorage.getItem(keyOf(bounty.id, account))
    if (raw) setSaved(JSON.parse(raw))
    else setSaved((s) => (s.subIndex === undefined ? s : { src: '' })) // keep a draft written before connecting
  }, [account, bounty])

  useEffect(() => {
    ;(async () => {
      const transistors = await publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'transistors' })
      const [mintPrice, protocolFee, tapeoutFee] = await Promise.all([
        publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }),
        publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }),
        publicClient.readContract({ address: config.cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
      ])
      setCosts({ mintPrice, protocolFee, tapeoutFee, transistors })
    })().catch(() => {})
  }, [])

  const persist = (s: Saved) => {
    setSaved(s)
    if (account) localStorage.setItem(keyOf(bounty.id, account), JSON.stringify(s))
  }

  const reserved = saved.subIndex !== undefined
  const sub = reserved ? subs[saved.subIndex!] : undefined
  const rows = 1 << bounty.nIn
  const nameOpts = { inputs: names.inputs, outputs: names.outputs }

  // ------------------------------------------------------------------ live local check
  const check = useMemo(() => {
    const src = saved.existing ? saved.netlist! : saved.src
    if (!src.trim()) return { empty: true }
    try {
      const els: Element[] = parseSolution(src, bounty.nIn, bounty.nOut, nameOpts)
      validate(els, bounty.nIn, bounty.nOut)
      const st = stats(els)
      if (st.latch) return { error: 'Bounty answers can’t use memory (LATCH) gates.' }
      if (st.ref) return { els, gates: st.nand, hex: encode(els), bad: -2 }
      return { els, gates: st.nand, hex: encode(els), bad: firstMismatch(els, table, bounty.nIn, bounty.nOut) }
    } catch (e) {
      return { error: (e as Error).message }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.src, saved.netlist, saved.existing, table, bounty.nIn, bounty.nOut])

  const passes = check.bad === -1 || check.bad === -2
  const overCap = bounty.maxGates > 0 && (check.gates ?? 0) > bounty.maxGates
  const gates = BigInt(check.gates ?? 0)
  const bemCost = costs ? gates * costs.mintPrice + costs.protocolFee : undefined

  const commitOpen = now <= bounty.deadline && !bounty.settled
  const revealOpensAt = bounty.win === 0 ? (sub?.committedAt ?? 0) : bounty.deadline + 1
  const revealClosesAt = bounty.win === 0 ? (sub?.committedAt ?? now) + bounty.revealWindow : bounty.deadline + bounty.revealWindow
  const canRevealNow = now >= revealOpensAt && now <= revealClosesAt

  // ------------------------------------------------------------------ task builders
  const reserveTask = (st: Saved): TxTask => ({
    label: 'Reserve your spot',
    run: async (stage) => {
      const salt = toHex(crypto.getRandomValues(new Uint8Array(32)))
      const pending = { ...st, netlist: st.existing ? st.netlist : check.hex, salt }
      persist(pending) // save the salt before sending, so it can never be lost
      const hash = keccak256(
        encodeAbiParameters([{ type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }], [BigInt(bounty.id), account!, keccak256(pending.netlist!), salt]),
      )
      const r = await send(wallet!, { address: config.board, abi: bountyBoardAbi, functionName: 'commit', args: [BigInt(bounty.id), hash] }, stage)
      const ev = parseEventLogs({ abi: bountyBoardAbi, eventName: 'Committed', logs: r.logs })[0]
      Object.assign(st, pending, { subIndex: Number(ev.args.subIndex) })
      persist({ ...st })
    },
  })

  const publishTasks = (st: Saved, gateCount: bigint): TxTask[] => {
    if (st.existing || st.circuitId) return []
    const t: TxTask[] = []
    const c = costs!
    t.push({
      label: `Buy ${gateCount} gates`,
      run: async (stage) => {
        const have = await publicClient.readContract({ address: c.transistors, abi: transistorsAbi, functionName: 'balanceOf', args: [account!, 0n] })
        if (have >= gateCount) return
        const need = gateCount - have
        const cost = need * c.mintPrice + c.protocolFee
        const allowance = await publicClient.readContract({ address: config.bem, abi: erc20Abi, functionName: 'allowance', args: [account!, c.transistors] })
        if (allowance < cost) await send(wallet!, { address: config.bem, abi: erc20Abi, functionName: 'approve', args: [c.transistors, cost] }, stage)
        await send(wallet!, { address: c.transistors, abi: transistorsAbi, functionName: 'mint', args: [0n, need] }, stage)
      },
    })
    t.push({
      label: 'Publish your circuit on TapeOut',
      run: async (stage) => {
        const r = await send(wallet!, { address: config.cpu, abi: circuitsAbi, functionName: 'tapeout', args: [st.netlist!, bounty.nIn, bounty.nOut], value: c.tapeoutFee }, stage)
        const mint = parseEventLogs({ abi: circuitsAbi, eventName: 'Transfer', logs: r.logs }).find((l) => l.address.toLowerCase() === config.cpu.toLowerCase() && BigInt(l.args.from) === 0n)
        if (!mint) throw new Error('Couldn’t find the new circuit in the transaction.')
        Object.assign(st, { cpu: config.cpu, circuitId: mint.args.tokenId.toString() })
        persist({ ...st })
      },
    })
    return t
  }

  const revealTask = (st: Saved): TxTask => ({
    label: 'Reveal your answer',
    run: (stage) => send(wallet!, { address: config.board, abi: bountyBoardAbi, functionName: 'reveal', args: [BigInt(bounty.id), BigInt(st.subIndex!), st.cpu!, BigInt(st.circuitId!), st.salt!] }, stage),
  })

  const checkTasks = (st: Saved, gateCount: number, from: number): TxTask[] => {
    const chunk = rowsPerChunk(gateCount, rows)
    const tasks: TxTask[] = []
    for (let a = from; a < rows; a += chunk) {
      const b = Math.min(rows, a + chunk)
      tasks.push({
        label: rows <= chunk ? `Check all ${rows} cases` : `Check cases ${a + 1}–${b}`,
        run: async (stage: (s: TxStage) => void) => {
          const r = await send(
            wallet!,
            { address: config.board, abi: bountyBoardAbi, functionName: 'verifyChunk', args: [BigInt(bounty.id), BigInt(st.subIndex!), chunk], gas: config.verifyGasTarget + 5_000_000n },
            stage,
          )
          const bad = parseEventLogs({ abi: bountyBoardAbi, eventName: 'SubmissionInvalid', logs: r.logs })[0]
          if (bad) throw new Error(`Case ${Number(bad.args.failedRow) + 1} gave the wrong answer, so this submission failed.`)
        },
      })
    }
    return tasks
  }

  // ------------------------------------------------------------------ actions
  async function submit() {
    if (!wallet || !account) return connect()
    const st: Saved = { ...saved }
    const tasks: TxTask[] = [reserveTask(st)]
    if (bounty.win === 0) tasks.push(...publishTasks(st, gates), revealTask(st), ...checkTasks(st, Number(gates), 0))
    const ok = await tx.run(
      bounty.win === 0 ? 'Submitting your answer' : 'Submitting your sealed answer',
      tasks,
      bounty.win === 0
        ? { title: 'Your answer passed', body: `Your circuit gave the right answer in all ${rows} cases. If it’s the earliest working answer, the reward will be yours once the safety window ends.` }
        : { title: 'Your spot is reserved', body: `Your answer is sealed. Come back after the deadline (${new Date(bounty.deadline * 1000).toLocaleString()}) to reveal it.` },
    )
    void ok
    onChange()
  }

  async function resume() {
    if (!wallet || !account) return connect()
    const st: Saved = { ...saved }
    const tasks: TxTask[] = []
    const gc = Number(stats(parseSolution(st.netlist!, bounty.nIn, bounty.nOut)).nand)
    if (!sub || sub.status === SubStatus.COMMITTED) tasks.push(...publishTasks(st, BigInt(gc)), revealTask(st))
    tasks.push(...checkTasks(st, sub && sub.status === SubStatus.REVEALED ? sub.gateCount : gc, sub?.checkedUpTo ?? 0))
    await tx.run('Finishing your submission', tasks, { title: 'Your answer passed', body: `Your circuit gave the right answer in all ${rows} cases.` })
    onChange()
  }

  async function doImport() {
    setImportErr(undefined)
    try {
      const cpu = importCpu.trim() as Address
      const id = BigInt(importId)
      const [nl, info, owner] = await Promise.all([
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [id] }),
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'circuitInfo', args: [id] }),
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'ownerOf', args: [id] }),
      ])
      if (info[0] !== bounty.nIn || info[1] !== bounty.nOut) throw new Error(`That circuit has ${info[0]} inputs and ${info[1]} outputs; this bounty needs ${bounty.nIn} and ${bounty.nOut}.`)
      if (account && owner.toLowerCase() !== account.toLowerCase()) throw new Error('You need to own this circuit to submit it.')
      persist({ src: nl, netlist: nl, cpu, circuitId: id.toString(), existing: true })
    } catch (e) {
      setImportErr((e as Error).message.split('\n')[0])
    }
  }

  const startOver = () => {
    if (account) localStorage.removeItem(keyOf(bounty.id, account))
    setSaved({ src: '' })
  }

  // ------------------------------------------------------------------ failing-case sentence
  const failSentence = () => {
    const x = check.bad!
    const expected = rowValue(table, x, bounty.nOut)
    const conds = names.inputLabels.map((l, i) => `${l} is ${(x >> i) & 1 ? 'Yes' : 'No'}`).join(', ')
    const exp = names.outputLabels.map((l, k) => `${l} = ${(expected >> BigInt(k)) & 1n ? 'Yes' : 'No'}`).join(', ')
    return (
      <>
        When <strong>{conds}</strong>, the answer should be <strong>{exp}</strong>, but your circuit says otherwise.
      </>
    )
  }

  // ------------------------------------------------------------------ render
  if (bounty.settled) return null

  const stepState = (i: number): StepState => {
    const progress = !sub ? 0 : sub.status === SubStatus.COMMITTED ? (saved.circuitId ? 2 : 1) : sub.status === SubStatus.REVEALED ? 3 : 4
    if (sub?.status === SubStatus.INVALID && i === 3) return 'error'
    return i < progress ? 'done' : i === progress ? 'current' : 'upcoming'
  }

  return (
    <Card>
      <div className="stack gap-6" id="solve">
        <div className="cluster between gap-3">
          <div className="stack gap-1">
            <h2 className="t-h3">Submit an answer</h2>
            <span className="t-small t-muted">
              {bounty.win === 0 ? 'The first circuit that passes every case wins.' : 'Answers stay sealed until the deadline. The smallest passing circuit wins.'}
            </span>
          </div>
          {reserved && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={startOver}>
              Start over
            </Button>
          )}
        </div>

        {!reserved ? (
          <>
            <div className="stack gap-3">
              <div className="var-chips">
                <span className="t-caption">Use these inputs:</span>
                {names.inputs.map((n, i) => (
                  <code key={n} className="chip" title={names.inputLabels[i]}>{n}</code>
                ))}
              </div>
              <div className="var-chips">
                <span className="t-caption">Write one line for:</span>
                {names.outputs.map((n, k) => (
                  <code key={n} className="chip chip--accent" title={names.outputLabels[k]}>{n}</code>
                ))}
              </div>
            </div>
            <Field
              label="Your answer"
              hint={<>Use <strong>and</strong>, <strong>or</strong>, <strong>not</strong> and parentheses. It’s tested on your screen as you type, so nothing is sent yet.</>}
              htmlFor="answer"
            >
              <textarea
                id="answer"
                className="ds-textarea ds-textarea--code"
                rows={Math.max(4, bounty.nOut + 3)}
                value={saved.existing ? `# Circuit #${saved.circuitId} imported from chain` : saved.src}
                disabled={saved.existing}
                placeholder={`For example:\n${example(bounty)}`}
                onChange={(e) => persist({ src: e.target.value })}
                spellCheck={false}
                aria-invalid={!!check.error || (check.bad !== undefined && check.bad >= 0)}
              />
            </Field>

            {'empty' in check ? (
              <Callout tone="info">Start typing. Your answer is tested against all {rows.toLocaleString()} cases as you go.</Callout>
            ) : check.error ? (
              <Callout tone="danger" title="This doesn’t work yet">{check.error}</Callout>
            ) : check.bad === -2 ? (
              <Callout tone="warning">This circuit reuses other circuits, so it can only be checked on chain.</Callout>
            ) : check.bad !== undefined && check.bad >= 0 ? (
              <Callout tone="danger" title={`Case ${check.bad + 1} of ${rows} is wrong`}>
                {failSentence()}
                <Disclosure summary="Show this case in the table">
                  <AnswerTable table={table} nIn={bounty.nIn} nOut={bounty.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} highlight={check.bad} pageSize={8} />
                </Disclosure>
              </Callout>
            ) : (
              <Callout tone="success" title={`Passes all ${rows} cases`}>
                Your circuit uses <strong>{check.gates} gates</strong>
                {overCap && <>. That’s over this bounty’s limit of {bounty.maxGates}</>}.
              </Callout>
            )}

            {passes && costs && bemCost !== undefined && (
              <Card variant="sunken">
                <div className="stack gap-2 t-small">
                  <span className="t-label">What submitting costs</span>
                  <div className="cluster between"><span className="t-muted">{check.gates} <Term k="gate">gates</Term></span><span>{formatUnits(bemCost, 8)} <Term k="bem">BEM</Term></span></div>
                  <div className="cluster between"><span className="t-muted"><Term k="tapeout">Publishing</Term> the circuit</span><span>{formatEther(costs.tapeoutFee)} OKB</span></div>
                  <div className="cluster between"><span className="t-muted">Network fees</span><span>shown in your wallet</span></div>
                </div>
              </Card>
            )}

            {!account ? (
              <Button size="lg" block icon={<Wallet size={18} />} onClick={() => connect().catch(() => {})}>
                Connect wallet to submit
              </Button>
            ) : (
              <Button size="lg" block icon={<Send size={16} />} disabled={!passes || overCap || !commitOpen || !costs} onClick={submit}>
                {!commitOpen ? 'This bounty is closed' : bounty.win === 0 ? 'Submit answer' : 'Submit sealed answer'}
              </Button>
            )}
            {bounty.win === 0 && passes && account && (
              <p className="t-caption" style={{ textAlign: 'center' }}>
                You’ll confirm a few quick steps in your wallet: reserve, buy gates, publish, reveal and check.
              </p>
            )}

            <Disclosure summary="Already published a circuit with another tool?">
              <div className="stack gap-3">
                <p>Enter its processor address and circuit number. It will be submitted as your answer.</p>
                <div className="grid-2" style={{ gap: 'var(--space-3)' }}>
                  <input className="ds-input" placeholder="Processor address 0x…" value={importCpu} onChange={(e) => setImportCpu(e.target.value)} aria-label="Processor address" />
                  <input className="ds-input" placeholder="Circuit number" value={importId} onChange={(e) => setImportId(e.target.value)} aria-label="Circuit number" />
                </div>
                <div><Button variant="secondary" size="sm" onClick={doImport}>Load circuit</Button></div>
                {importErr && <Callout tone="danger">{importErr}</Callout>}
                <Callout tone="warning">A circuit that’s already public can be copied. To be safe, reserve your spot before you publish.</Callout>
              </div>
            </Disclosure>
          </>
        ) : (
          <>
            <Steps>
              <Step n={1} state={stepState(0)} title="Reserve your spot" tech="commit">
                {stepState(0) === 'done' && <span>Reserved as answer #{saved.subIndex! + 1}.</span>}
              </Step>
              <Step n={2} state={stepState(1)} title="Publish your circuit" tech="tape out">
                {saved.circuitId && <span>Published as circuit #{saved.circuitId}.</span>}
              </Step>
              <Step n={3} state={stepState(2)} title="Reveal your answer" tech="reveal">
                {stepState(2) === 'current' && !canRevealNow && now < revealOpensAt && <span>Reveals open after the deadline, in {duration(revealOpensAt - now)}.</span>}
                {stepState(2) === 'current' && now > revealClosesAt && <Callout tone="danger">The reveal window has closed, so this answer expired.</Callout>}
                {stepState(2) === 'current' && canRevealNow && <span>Open for another {duration(revealClosesAt - now)}.</span>}
              </Step>
              <Step n={4} state={stepState(3)} title="Get checked" tech="eval × every case">
                {sub && sub.status >= SubStatus.REVEALED && (
                  <span>
                    {sub.checkedUpTo} of {rows} cases checked.
                  </span>
                )}
              </Step>
            </Steps>

            {sub?.status === SubStatus.VALID && (
              <Callout tone="success" title="Your answer passed every case">
                {bounty.best === sub.index + 1 ? <Badge tone="success" solid>You’re in the lead</Badge> : 'Another answer is currently ahead.'}
              </Callout>
            )}
            {sub?.status === SubStatus.INVALID && (
              <Callout tone="danger" title={`Case ${sub.checkedUpTo + 1} failed`}>
                This answer can’t win. You can start over with a new one.
              </Callout>
            )}

            {sub && (sub.status === SubStatus.COMMITTED || sub.status === SubStatus.REVEALED) && !(stepState(2) === 'current' && now > revealClosesAt) && (
              <Button size="lg" block onClick={resume} disabled={sub.status === SubStatus.COMMITTED && !canRevealNow}>
                {sub.status === SubStatus.COMMITTED ? (canRevealNow ? 'Publish, reveal and get checked' : `Reveal opens in ${duration(revealOpensAt - now)}`) : 'Continue checking'}
              </Button>
            )}
            {!sub && <p className="t-small t-muted">Loading your submission…</p>}
          </>
        )}
      </div>
    </Card>
  )
}
