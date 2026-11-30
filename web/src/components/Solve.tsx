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
import { useLang, useT } from '../i18n/context'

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
  const t = useT()
  const [lang] = useLang()
  const s_ = t.solve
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
      if (st.latch) return { error: s_.errLatch }
      if (st.ref) return { error: s_.errRef }
      return { els, gates: st.nand, hex: encode(els), bad: firstMismatch(els, table, bounty.nIn, bounty.nOut) }
    } catch (e) {
      return { error: (e as Error).message }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.src, saved.netlist, saved.existing, table, bounty.nIn, bounty.nOut, s_.errLatch, s_.errRef])

  const passes = check.bad === -1
  const overCap = bounty.maxGates > 0 && (check.gates ?? 0) > bounty.maxGates
  const gates = BigInt(check.gates ?? 0)
  const bemCost = costs ? gates * costs.mintPrice + costs.protocolFee : undefined

  const commitOpen = now <= bounty.deadline && !bounty.settled
  const revealOpensAt = bounty.win === 0 ? (sub?.committedAt ?? 0) : bounty.deadline + 1
  const revealClosesAt = bounty.win === 0 ? (sub?.committedAt ?? now) + bounty.revealWindow : bounty.deadline + bounty.revealWindow
  const canRevealNow = now >= revealOpensAt && now <= revealClosesAt

  // ------------------------------------------------------------------ task builders
  const reserveTask = (st: Saved): TxTask => ({
    label: s_.taskReserve,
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
    const tasks: TxTask[] = []
    const c = costs!
    tasks.push({
      label: s_.taskBuyGates(gateCount),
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
    tasks.push({
      label: s_.taskPublish,
      run: async (stage) => {
        const r = await send(wallet!, { address: config.cpu, abi: circuitsAbi, functionName: 'tapeout', args: [st.netlist!, bounty.nIn, bounty.nOut], value: c.tapeoutFee }, stage)
        const mint = parseEventLogs({ abi: circuitsAbi, eventName: 'Transfer', logs: r.logs }).find((l) => l.address.toLowerCase() === config.cpu.toLowerCase() && BigInt(l.args.from) === 0n)
        if (!mint) throw new Error(s_.errNoCircuitInTx)
        Object.assign(st, { cpu: config.cpu, circuitId: mint.args.tokenId.toString() })
        persist({ ...st })
      },
    })
    return tasks
  }

  const revealTask = (st: Saved): TxTask => ({
    label: s_.taskReveal,
    run: (stage) => send(wallet!, { address: config.board, abi: bountyBoardAbi, functionName: 'reveal', args: [BigInt(bounty.id), BigInt(st.subIndex!), st.cpu!, BigInt(st.circuitId!), st.salt!] }, stage),
  })

  const checkTasks = (st: Saved, gateCount: number, from: number): TxTask[] => {
    const chunk = rowsPerChunk(gateCount, rows)
    const tasks: TxTask[] = []
    for (let a = from; a < rows; a += chunk) {
      const b = Math.min(rows, a + chunk)
      tasks.push({
        label: rows <= chunk ? s_.taskCheckAll(rows) : s_.taskCheckRange(a + 1, b),
        run: async (stage: (s: TxStage) => void) => {
          const r = await send(
            wallet!,
            { address: config.board, abi: bountyBoardAbi, functionName: 'verifyChunk', args: [BigInt(bounty.id), BigInt(st.subIndex!), chunk], gas: config.verifyGasTarget + 5_000_000n },
            stage,
          )
          const bad = parseEventLogs({ abi: bountyBoardAbi, eventName: 'SubmissionInvalid', logs: r.logs })[0]
          if (bad) throw new Error(s_.errCaseWrong(Number(bad.args.failedRow) + 1))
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
      bounty.win === 0 ? s_.submittingAnswer : s_.submittingSealed,
      tasks,
      bounty.win === 0
        ? { title: s_.passedTitle, body: s_.passedBody(rows) }
        : { title: s_.reservedTitle, body: s_.reservedBody(new Date(bounty.deadline * 1000).toLocaleString()) },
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
    await tx.run(s_.finishingTitle, tasks, { title: s_.passedTitle, body: s_.passedBody(rows) })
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
      if (info[0] !== bounty.nIn || info[1] !== bounty.nOut) throw new Error(s_.errShapeMismatch(info[0], info[1], bounty.nIn, bounty.nOut))
      if (account && owner.toLowerCase() !== account.toLowerCase()) throw new Error(s_.errNotOwner)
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
    const yn = (on: boolean) => (on ? t.common.yes : t.common.no)
    const condSep = lang === 'zh' ? '为' : ' is '
    const conds = names.inputLabels.map((l, i) => `${l}${condSep}${yn(((x >> i) & 1) === 1)}`).join(lang === 'zh' ? '，' : ', ')
    const exp = names.outputLabels.map((l, k) => `${l} = ${yn(((expected >> BigInt(k)) & 1n) === 1n)}`).join(lang === 'zh' ? '，' : ', ')
    return s_.failSentence(conds, exp)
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
            <h2 className="t-h3">{s_.heading}</h2>
            <span className="t-small t-muted">
              {bounty.win === 0 ? s_.subtitleFirst : s_.subtitleSmallest}
            </span>
          </div>
          {reserved && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={startOver}>
              {s_.startOver}
            </Button>
          )}
        </div>

        {!reserved ? (
          <>
            <div className="stack gap-3">
              <div className="var-chips">
                <span className="t-caption">{s_.useInputs}</span>
                {names.inputs.map((n, i) => (
                  <code key={n} className="chip" title={names.inputLabels[i]}>{n}</code>
                ))}
              </div>
              <div className="var-chips">
                <span className="t-caption">{s_.writeFor}</span>
                {names.outputs.map((n, k) => (
                  <code key={n} className="chip chip--accent" title={names.outputLabels[k]}>{n}</code>
                ))}
              </div>
            </div>
            <Field
              label={s_.answerLabel}
              hint={s_.answerHint}
              htmlFor="answer"
            >
              <textarea
                id="answer"
                className="ds-textarea ds-textarea--code"
                rows={Math.max(4, bounty.nOut + 3)}
                value={saved.existing ? `# Circuit #${saved.circuitId} imported from chain` : saved.src}
                disabled={saved.existing}
                placeholder={`${s_.examplePrefix}\n${example(bounty)}`}
                onChange={(e) => persist({ src: e.target.value })}
                spellCheck={false}
                aria-invalid={!!check.error || (check.bad !== undefined && check.bad >= 0)}
              />
            </Field>

            {'empty' in check ? (
              <Callout tone="info">{s_.emptyHint(rows)}</Callout>
            ) : check.error ? (
              <Callout tone="danger" title={s_.errorTitle}>{check.error}</Callout>
            ) : check.bad !== undefined && check.bad >= 0 ? (
              <Callout tone="danger" title={s_.caseWrongTitle(check.bad + 1, rows)}>
                {failSentence()}
                <Disclosure summary={s_.showInTable}>
                  <AnswerTable table={table} nIn={bounty.nIn} nOut={bounty.nOut} inputLabels={names.inputLabels} outputLabels={names.outputLabels} highlight={check.bad} pageSize={8} />
                </Disclosure>
              </Callout>
            ) : (
              <Callout tone="success" title={s_.passesAllTitle(rows)}>
                {s_.usesGates(check.gates!)}
                {overCap && s_.overCap(bounty.maxGates)}.
              </Callout>
            )}

            {passes && costs && bemCost !== undefined && (
              <Card variant="sunken">
                <div className="stack gap-2 t-small">
                  <span className="t-label">{s_.costsLabel}</span>
                  <div className="cluster between"><span className="t-muted">{check.gates} <Term k="gate">{s_.gatesWord}</Term></span><span>{formatUnits(bemCost, 8)} <Term k="bem">BEM</Term></span></div>
                  <div className="cluster between"><span className="t-muted"><Term k="tapeout" /></span><span>{formatEther(costs.tapeoutFee)} OKB</span></div>
                  <div className="cluster between"><span className="t-muted">{s_.networkFees}</span><span>{s_.shownInWallet}</span></div>
                </div>
              </Card>
            )}

            {!account ? (
              <Button size="lg" block icon={<Wallet size={18} />} onClick={() => connect().catch(() => {})}>
                {s_.connectToSubmit}
              </Button>
            ) : (
              <Button size="lg" block icon={<Send size={16} />} disabled={!passes || overCap || !commitOpen || !costs} onClick={submit}>
                {!commitOpen ? s_.closed : bounty.win === 0 ? s_.submitAnswer : s_.submitSealed}
              </Button>
            )}
            {bounty.win === 0 && passes && account && (
              <p className="t-caption" style={{ textAlign: 'center' }}>
                {s_.confirmSteps}
              </p>
            )}

            <Disclosure summary={s_.importSummary}>
              <div className="stack gap-3">
                <p>{s_.importBody}</p>
                <div className="grid-2" style={{ gap: 'var(--space-3)' }}>
                  <input className="ds-input" placeholder={s_.processorPlaceholder} value={importCpu} onChange={(e) => setImportCpu(e.target.value)} aria-label={s_.processorAria} />
                  <input className="ds-input" placeholder={s_.circuitNumberPlaceholder} value={importId} onChange={(e) => setImportId(e.target.value)} aria-label={s_.circuitNumberAria} />
                </div>
                <div><Button variant="secondary" size="sm" onClick={doImport}>{s_.loadCircuit}</Button></div>
                {importErr && <Callout tone="danger">{importErr}</Callout>}
                <Callout tone="warning">{s_.copyWarning}</Callout>
              </div>
            </Disclosure>
          </>
        ) : (
          <>
            <Steps>
              <Step n={1} state={stepState(0)} title={s_.steps.reserve} tech="commit">
                {stepState(0) === 'done' && <span>{s_.reservedAs(saved.subIndex! + 1)}</span>}
              </Step>
              <Step n={2} state={stepState(1)} title={s_.steps.publish} tech="tape out">
                {saved.circuitId && <span>{s_.publishedAs(saved.circuitId)}</span>}
              </Step>
              <Step n={3} state={stepState(2)} title={s_.steps.reveal} tech="reveal">
                {stepState(2) === 'current' && !canRevealNow && now < revealOpensAt && <span>{s_.revealsOpenIn(duration(revealOpensAt - now))}</span>}
                {stepState(2) === 'current' && now > revealClosesAt && <Callout tone="danger">{s_.revealExpired}</Callout>}
                {stepState(2) === 'current' && canRevealNow && <span>{s_.openForAnother(duration(revealClosesAt - now))}</span>}
              </Step>
              <Step n={4} state={stepState(3)} title={s_.steps.check} tech="eval × every case">
                {sub && sub.status >= SubStatus.REVEALED && (
                  <span>{s_.casesChecked(sub.checkedUpTo, rows)}</span>
                )}
              </Step>
            </Steps>

            {sub?.status === SubStatus.VALID && (
              <Callout tone="success" title={s_.passedEveryCase}>
                {bounty.best === sub.index + 1 ? <Badge tone="success" solid>{s_.inTheLead}</Badge> : s_.anotherAhead}
              </Callout>
            )}
            {sub?.status === SubStatus.INVALID && (
              <Callout tone="danger" title={s_.caseFailed(sub.checkedUpTo + 1)}>
                {s_.cannotWin}
              </Callout>
            )}

            {sub && (sub.status === SubStatus.COMMITTED || sub.status === SubStatus.REVEALED) && !(stepState(2) === 'current' && now > revealClosesAt) && (
              <Button size="lg" block onClick={resume} disabled={sub.status === SubStatus.COMMITTED && !canRevealNow}>
                {sub.status === SubStatus.COMMITTED ? (canRevealNow ? s_.publishRevealCheck : s_.revealOpensIn(duration(revealOpensAt - now))) : s_.continueChecking}
              </Button>
            )}
            {!sub && <p className="t-small t-muted">{s_.loadingSubmission}</p>}
          </>
        )}
      </div>
    </Card>
  )
}
