import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatEther, parseEventLogs, parseUnits, type Address } from 'viem'
import { ArrowLeft, ArrowRight, Braces, KeyRound, Percent, Plus, Sparkles, Table2, Trash2, Type, Vote } from 'lucide-react'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { recordRaceAbi } from '../abi/RecordRace'
import { erc20Abi } from '../abi/tapeout'
import { config, ZERO } from '../config'
import { Button, Callout, Card, Choice, Disclosure, Field, Segmented, Stepper } from '../design'
import { encodeMeta } from '../lib/board'
import { compileExpressions, toIdentifier } from '../lib/netlist'
import { MAX_TABLE_BYTES, rowBytes, rowValue, tableFromFunction, tableFromNetlist, tableFromRows, tableHex } from '../lib/table'
import { send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { AnswerTable } from '../components/AnswerTable'
import { useT } from '../i18n/context'

type Method = 'table' | 'rule' | 'code'

/**
 * Structural, language-invariant template data. `inputs`/`outputs`/`source` double as the identifiers the `source`
 * rule compiles against (see `toIdentifier`), so they stay in English in every language. Only the descriptive
 * `name`/`blurb`/`title`/`description` — which never touch the compiler — are translated, via `t.post.templates`.
 */
type TemplateBase = { id: 'access' | 'vote' | 'discount' | 'blank'; icon: typeof KeyRound; inputs: string[]; outputs: string[]; method: Method; source: string }

const TEMPLATE_BASE: TemplateBase[] = [
  {
    id: 'access',
    icon: KeyRound,
    inputs: ['Member', 'Paid', 'Invited'],
    outputs: ['Allow'],
    method: 'rule',
    source: 'allow = member and (paid or invited)',
  },
  {
    id: 'vote',
    icon: Vote,
    inputs: ['Voter 1', 'Voter 2', 'Voter 3', 'Voter 4', 'Voter 5'],
    outputs: ['Passes'],
    method: 'code',
    source: 'voter_1 + voter_2 + voter_3 + voter_4 + voter_5 >= 3',
  },
  {
    id: 'discount',
    icon: Percent,
    inputs: ['Holder', 'Referred', 'Big order'],
    outputs: ['Discount', 'VIP'],
    method: 'rule',
    source: 'discount = holder or referred\nvip = holder and big_order',
  },
  {
    id: 'blank',
    icon: Sparkles,
    inputs: ['Input 1', 'Input 2'],
    outputs: ['Answer'],
    method: 'table',
    source: '',
  },
]

function NameList({ values, set, max, kind }: { values: string[]; set: (v: string[]) => void; max: number; kind: 'input' | 'answer' }) {
  const t = useT().post
  return (
  <div className="stack gap-2">
    {values.map((v, i) => (
      <div className="name-row" key={i}>
        <span className="name-row__index">{i + 1}</span>
        <input
          className="ds-input"
          value={v}
          aria-label={t.nameAria(kind, i)}
          placeholder={t.namePlaceholder(kind)}
          onChange={(e) => set(values.map((x, j) => (j === i ? e.target.value : x)))}
        />
        <Button variant="ghost" size="sm" aria-label={t.removeAria(kind, i)} disabled={values.length <= 1} onClick={() => set(values.filter((_, j) => j !== i))}>
          <Trash2 size={15} />
        </Button>
      </div>
    ))}
    {values.length < max && (
      <div>
        <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => set([...values, kind === 'input' ? `Input ${values.length + 1}` : `Answer ${values.length + 1}`])}>
          {kind === 'input' ? t.addInput : t.addAnswer}
        </Button>
      </div>
    )}
  </div>
  )
}

export function Post() {
  const t = useT()
  const p = t.post
  const { wallet, account, connect } = useWallet()
  const tx = useTxFlow()
  const nav = useNavigate()

  const [step, setStep] = useState(0)
  const [template, setTemplate] = useState<string>()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [inputs, setInputs] = useState<string[]>(['Input 1', 'Input 2'])
  const [outputs, setOutputs] = useState<string[]>(['Answer'])
  const [method, setMethod] = useState<Method>('table')
  const [source, setSource] = useState('')
  const [rows, setRows] = useState<bigint[]>(() => Array(4).fill(0n))

  const [token, setToken] = useState<Address>(config.tokens[0].address)
  const [reward, setReward] = useState('0.05')
  const [win, setWin] = useState<0 | 1 | 2>(0)
  const [startGates, setStartGates] = useState('')
  const [target, setTarget] = useState('')
  const [minAgeMin, setMinAgeMin] = useState(10)
  const [hours, setHours] = useState(72)
  const [revealMin, setRevealMin] = useState(60)
  const [maxGates, setMaxGates] = useState(0)
  const [postingFee, setPostingFee] = useState<bigint>()
  const [showErrors, setShowErrors] = useState(false)

  useEffect(() => {
    publicClient.readContract({ address: win === 2 ? config.race : config.board, abi: bountyBoardAbi, functionName: 'postingFee' }).then(setPostingFee).catch(() => {})
  }, [win])

  const nIn = inputs.length
  const nOut = outputs.length
  const inIds = useMemo(() => inputs.map((l, i) => toIdentifier(l, `i${i}`)), [inputs])
  const outIds = useMemo(() => outputs.map((l, k) => toIdentifier(l, `out${k}`)), [outputs])

  // Keep the Yes/No grid sized to the inputs.
  useEffect(() => {
    setRows((r) => (r.length === 1 << nIn ? r : Array(1 << nIn).fill(0n)))
  }, [nIn])

  const spec = useMemo(() => {
    try {
      if ((1 << nIn) * rowBytes(nOut) > MAX_TABLE_BYTES) throw new Error(p.errors.tooLarge)
      if (method === 'table') return { table: tableFromRows(rows.length === 1 << nIn ? rows : Array(1 << nIn).fill(0n), nOut) }
      if (!source.trim()) return { error: method === 'rule' ? p.errors.writeRule : p.errors.writeCode }
      if (method === 'rule') return { table: tableFromNetlist(compileExpressions(source, nIn, nOut, { inputs: inIds, outputs: outIds }), nIn, nOut) }
      return { table: tableFromFunction(source, nIn, nOut, inIds) }
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [method, rows, source, nIn, nOut, inIds, outIds, p.errors])

  // A straightforward (unoptimized) circuit for this table, as a suggested starting size.
  const suggested = useMemo(() => {
    if (win !== 2 || !spec.table || nIn > 8 || nOut > 8) return undefined
    try {
      if (method === 'rule') return compileExpressions(source, nIn, nOut, { inputs: inIds, outputs: outIds }).length
      const lines = Array.from({ length: nOut }, (_, k) => {
        const terms: string[] = []
        for (let x = 0; x < 1 << nIn; x++)
          if ((rowValue(spec.table!, x, nOut) >> BigInt(k)) & 1n) terms.push('(' + Array.from({ length: nIn }, (_, i) => `${(x >> i) & 1 ? '' : '~'}i${i}`).join('&') + ')')
        return `out${k} = ${terms.join('|') || '0'}`
      })
      return compileExpressions(lines.join('\n'), nIn, nOut).length
    } catch {
      return undefined
    }
  }, [win, spec.table, nIn, nOut, method, source, inIds, outIds])
  const start = Number(startGates || suggested || 0)
  const goal = Number(target)

  const tokenMeta = config.tokens.find((tk) => tk.address === token)!
  let rewardWei: bigint | undefined
  try {
    rewardWei = parseUnits(reward || '0', tokenMeta.decimals)
  } catch {
    rewardWei = undefined
  }

  // ------------------------------------------------------------------ validation per step
  const problems: string[][] = [
    [!title.trim() && p.errors.giveName, !description.trim() && p.errors.describeRule].filter(Boolean) as string[],
    [
      inputs.some((l) => !l.trim()) && p.errors.inputNeedsName,
      outputs.some((l) => !l.trim()) && p.errors.answerNeedsName,
      new Set(inIds).size !== inIds.length && p.errors.dupInputName,
      new Set(outIds).size !== outIds.length && p.errors.dupAnswerName,
      inIds.some((n) => outIds.includes(n)) && p.errors.sharedName,
    ].filter(Boolean) as string[],
    [spec.error].filter(Boolean) as string[],
    [
      !rewardWei || rewardWei <= 0n ? p.errors.rewardPositive : '',
      win === 2 && !(Number.isInteger(start) && Number.isInteger(goal) && goal >= 1 && start > goal) ? p.errors.targetSmaller : '',
      win === 2 && !(minAgeMin >= 5 && minAgeMin <= 1440) ? p.errors.sealedWaitRange : '',
    ].filter(Boolean),
    [],
  ]

  const next = () => {
    if (problems[step].length) return setShowErrors(true)
    setShowErrors(false)
    setStep(step + 1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const back = () => {
    setShowErrors(false)
    setStep(step - 1)
  }

  const applyTemplate = (tpl: TemplateBase) => {
    const text = p.templates[tpl.id]
    setTemplate(tpl.id)
    setTitle(text.title)
    setDescription(text.description)
    setInputs(tpl.inputs)
    setOutputs(tpl.outputs)
    setMethod(tpl.method)
    setSource(tpl.source)
    setRows(Array(1 << tpl.inputs.length).fill(0n))
  }

  const switchMethod = (m: Method) => {
    // Carry the current answers into the grid so nothing is lost.
    if (m === 'table' && spec.table) setRows(Array.from({ length: 1 << nIn }, (_, x) => rowValue(spec.table!, x, nOut)))
    if (m === 'rule' && !source.trim()) setSource(outIds.map((o) => `${o} = ${inIds[0]} and ${inIds[1] ?? inIds[0]}`).join('\n'))
    setMethod(m)
  }

  const toggle = (x: number, k: number) => setRows((r) => r.map((v, i) => (i === x ? v ^ (1n << BigInt(k)) : v)))

  async function submit() {
    if (!wallet || !account) return connect()
    if (!spec.table || !rewardWei) return
    const fee = postingFee ?? 0n
    const deadline = BigInt(Math.floor(Date.now() / 1000) + hours * 3600)
    let bountyId: bigint | undefined
    const tasks = []
    if (token !== ZERO) {
      const allowance = await publicClient.readContract({ address: token, abi: erc20Abi, functionName: 'allowance', args: [account, win === 2 ? config.race : config.board] })
      if (allowance < rewardWei)
        tasks.push({ label: p.submitFlow.allowHold(reward, tokenMeta.symbol), run: (s: never) => send(wallet, { address: token, abi: erc20Abi, functionName: 'approve', args: [win === 2 ? config.race : config.board, rewardWei] }, s) })
    }
    tasks.push({
      label: p.submitFlow.postTask,
      run: async (s: Parameters<typeof send>[2]) => {
        const metadataURI = encodeMeta({
          title: title.trim(),
          description: description.trim(),
          inputLabels: inputs.map((l) => l.trim()),
          outputLabels: outputs.map((l) => l.trim()),
          spec: { kind: method === 'code' ? 'js' : method, source: method === 'table' ? '' : source },
        })
        const value = token === ZERO ? rewardWei + fee : fee
        if (win === 2) {
          const r = await send(wallet, { address: config.race, abi: recordRaceAbi, functionName: 'createRace', args: [{ token, reward: rewardWei, nIn, nOut, startGates: start, target: goal, minAge: minAgeMin * 60, metadataURI }, tableHex(spec.table!)], value }, s)
          bountyId = parseEventLogs({ abi: recordRaceAbi, eventName: 'RaceCreated', logs: r.logs })[0].args.raceId
          return
        }
        const r = await send(
          wallet,
          {
            address: config.board,
            abi: bountyBoardAbi,
            functionName: 'createBounty',
            args: [
              {
                token,
                reward: rewardWei,
                nIn,
                nOut,
                win,
                maxGates,
                revealWindow: revealMin * 60,
                deadline,
                metadataURI: encodeMeta({
                  title: title.trim(),
                  description: description.trim(),
                  inputLabels: inputs.map((l) => l.trim()),
                  outputLabels: outputs.map((l) => l.trim()),
                  spec: { kind: method === 'code' ? 'js' : method, source: method === 'table' ? '' : source },
                }),
              },
              tableHex(spec.table!),
            ],
            value: token === ZERO ? rewardWei + fee : fee,
          },
          s,
        )
        bountyId = parseEventLogs({ abi: bountyBoardAbi, eventName: 'BountyCreated', logs: r.logs })[0].args.bountyId
      },
    })
    const ok = await tx.run(p.submitFlow.posting, tasks as never, {
      title: p.submitFlow.liveTitle,
      body: p.submitFlow.liveBody,
    })
    if (ok && bountyId !== undefined) nav(`/${win === 2 ? 'race' : 'bounty'}/${bountyId}`)
  }

  // ------------------------------------------------------------------ render helpers

  const errors = showErrors && problems[step].length > 0 && (
    <Callout tone="danger" title={p.beforeContinue}>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {problems[step].map((pr) => <li key={pr}>{pr}</li>)}
      </ul>
    </Callout>
  )

  const fmtFee = postingFee !== undefined ? `${formatEther(postingFee)} OKB` : '…'

  return (
    <div className="container">
      <header className="ds-page-header">
        <span className="t-label">{p.pageLabel}</span>
        <h1 className="t-h1">{p.title}</h1>
        <p className="t-lead">{p.lead}</p>
      </header>

      <div className="stack gap-8">
        <Stepper steps={p.steps} current={step} />

        <div className="wizard">
          <div className="stack gap-6">
            {/* ---------------- Step 0: Describe ---------------- */}
            {step === 0 && (
              <>
                <div className="stack gap-3">
                  <h2 className="t-h4">{p.step0.chooseTemplate}</h2>
                  <div className="template-grid" role="radiogroup" aria-label={p.step0.templatesAria}>
                    {TEMPLATE_BASE.map((tpl) => (
                      <Choice key={tpl.id} checked={template === tpl.id} onSelect={() => applyTemplate(tpl)} icon={<tpl.icon size={20} />} title={p.templates[tpl.id].name} description={p.templates[tpl.id].blurb} />
                    ))}
                  </div>
                </div>
                <Field label={p.step0.nameLabel} hint={p.step0.nameHint} htmlFor="title">
                  <input id="title" className="ds-input" value={title} placeholder={p.step0.namePlaceholder} onChange={(e) => setTitle(e.target.value)} aria-invalid={showErrors && !title.trim()} />
                </Field>
                <Field label={p.step0.whatLabel} hint={p.step0.whatHint} htmlFor="desc">
                  <textarea id="desc" className="ds-textarea" rows={4} value={description} placeholder={p.step0.whatPlaceholder} onChange={(e) => setDescription(e.target.value)} aria-invalid={showErrors && !description.trim()} />
                </Field>
              </>
            )}

            {/* ---------------- Step 1: Inputs ---------------- */}
            {step === 1 && (
              <>
                <div className="stack gap-2">
                  <h2 className="t-h4">{p.step1.inputsTitle}</h2>
                  <p className="t-muted t-small">{p.step1.inputsBody}</p>
                </div>
                <NameList values={inputs} set={setInputs} max={12} kind="input" />
                <div className="ds-divider" />
                <div className="stack gap-2">
                  <h2 className="t-h4">{p.step1.answersTitle}</h2>
                  <p className="t-muted t-small">{p.step1.answersBody}</p>
                </div>
                <NameList values={outputs} set={setOutputs} max={8} kind="answer" />
                <Callout tone="info">
                  {p.step1.caseCount(nIn, (1 << nIn).toLocaleString())}
                </Callout>
              </>
            )}

            {/* ---------------- Step 2: Answers ---------------- */}
            {step === 2 && (
              <>
                <div className="stack gap-3">
                  <h2 className="t-h4">{p.step2.title}</h2>
                  <Segmented<Method>
                    label={p.step2.methodLabel}
                    value={method}
                    onChange={switchMethod}
                    options={[
                      { value: 'table', label: p.step2.methodTable, icon: <Table2 size={15} /> },
                      { value: 'rule', label: p.step2.methodRule, icon: <Type size={15} /> },
                      { value: 'code', label: p.step2.methodCode, icon: <Braces size={15} /> },
                    ]}
                  />
                </div>

                {method === 'table' &&
                  (nIn > 6 ? (
                    <Callout tone="warning" title={p.step2.tooManyTitle}>
                      {p.step2.tooManyBody(nIn, (1 << nIn).toLocaleString())}
                    </Callout>
                  ) : (
                    <>
                      <p className="t-small t-muted">{p.step2.clickHint}</p>
                      <Card padded={false}>
                        <div style={{ padding: 'var(--space-4)' }}>
                          <AnswerTable table={spec.table ?? tableFromRows(rows, nOut)} nIn={nIn} nOut={nOut} inputLabels={inputs} outputLabels={outputs} onToggle={toggle} pageSize={nIn <= 4 ? 16 : 32} />
                        </div>
                      </Card>
                    </>
                  ))}

                {method !== 'table' && (
                  <>
                    <div className="stack gap-2">
                      <p className="t-small t-muted">
                        {method === 'rule' ? p.step2.ruleHint(outIds[0], inIds[0], inIds[1] ?? inIds[0]) : p.step2.codeHint}
                      </p>
                      <div className="var-chips">
                        <span className="t-caption">{p.step2.inputsLabel}</span>
                        {inIds.map((n) => <code key={n} className="chip">{n}</code>)}
                        <span className="t-caption" style={{ marginLeft: 8 }}>{p.step2.answersLabel}</span>
                        {outIds.map((n) => <code key={n} className="chip chip--accent">{n}</code>)}
                      </div>
                    </div>
                    <textarea className="ds-textarea ds-textarea--code" rows={Math.max(4, nOut + 2)} value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} aria-label={p.step2.ruleAria} aria-invalid={!!spec.error} />
                    {spec.error ? (
                      <Callout tone="danger">{spec.error}</Callout>
                    ) : (
                      <Card padded={false}>
                        <div style={{ padding: 'var(--space-4)' }} className="stack gap-3">
                          <span className="t-label">{p.step2.previewLabel}</span>
                          <AnswerTable table={spec.table!} nIn={nIn} nOut={nOut} inputLabels={inputs} outputLabels={outputs} />
                        </div>
                      </Card>
                    )}
                  </>
                )}
              </>
            )}

            {/* ---------------- Step 3: Reward ---------------- */}
            {step === 3 && (
              <>
                <Field label={p.step3.rewardLabel} hint={p.step3.rewardHint(win === 2)} htmlFor="reward">
                  <div className="ds-input-group">
                    <input id="reward" className="ds-input" inputMode="decimal" value={reward} onChange={(e) => setReward(e.target.value)} aria-invalid={showErrors && (!rewardWei || rewardWei <= 0n)} />
                    <select className="ds-select" value={token} onChange={(e) => setToken(e.target.value as Address)} aria-label={p.step3.tokenAria}>
                      {config.tokens.map((tk) => <option key={tk.address} value={tk.address}>{tk.symbol}</option>)}
                    </select>
                  </div>
                </Field>

                <div className="stack gap-3">
                  <span className="ds-field__label">{p.step3.whoWinsLabel}</span>
                  <div className="stack gap-2" role="radiogroup" aria-label={p.step3.whoWinsAria}>
                    <Choice checked={win === 0} onSelect={() => setWin(0)} title={p.step3.winFirstTitle} description={p.step3.winFirstDesc} />
                    <Choice checked={win === 1} onSelect={() => setWin(1)} title={p.step3.winSmallestTitle} description={p.step3.winSmallestDesc} />
                    <Choice checked={win === 2} onSelect={() => setWin(2)} title={p.step3.winRaceTitle} description={p.step3.winRaceDesc} />
                  </div>
                </div>

                {win === 2 && (
                  <>
                    <div className="grid-2">
                      <Field label={p.step3.startGatesLabel} hint={p.step3.startGatesHint(suggested)} htmlFor="start-gates">
                        <input id="start-gates" className="ds-input" type="number" min={2} value={startGates} placeholder={suggested ? String(suggested) : ''} onChange={(e) => setStartGates(e.target.value)} />
                      </Field>
                      <Field label={p.step3.targetGatesLabel} hint={p.step3.targetGatesHint} htmlFor="target-gates">
                        <input id="target-gates" className="ds-input" type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
                      </Field>
                    </div>
                    <Field label={p.step3.sealedWaitLabel} hint={p.step3.sealedWaitHint}>
                      <input className="ds-input" type="number" min={5} max={1440} value={minAgeMin} onChange={(e) => setMinAgeMin(Number(e.target.value))} />
                    </Field>
                    <Callout tone="warning" title={p.step3.raceWarnTitle}>
                      {p.step3.raceWarnBody}
                    </Callout>
                  </>
                )}

                {win !== 2 && <div className="stack gap-3">
                  <span className="ds-field__label">{p.step3.openForLabel}</span>
                  <Segmented<number> label={p.step3.openForLabel} value={hours} onChange={setHours} options={p.durations} />
                </div>}

                {win !== 2 && <Disclosure summary={p.step3.advanced}>
                  <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                    <Field label={p.step3.revealWindowLabel} hint={p.step3.revealWindowHint}>
                      <input className="ds-input" type="number" min={5} max={10080} value={revealMin} onChange={(e) => setRevealMin(Number(e.target.value))} />
                    </Field>
                    <Field label={p.step3.maxGatesLabel} hint={p.step3.maxGatesHint} optional>
                      <input className="ds-input" type="number" min={0} value={maxGates} onChange={(e) => setMaxGates(Number(e.target.value))} />
                    </Field>
                  </div>
                </Disclosure>}
              </>
            )}

            {/* ---------------- Step 4: Review ---------------- */}
            {step === 4 && (
              <>
                <h2 className="t-h4">{p.step4.title}</h2>
                <Card>
                  <dl className="review-list">
                    <dt>{p.step4.name}</dt><dd>{title}</dd>
                    <dt>{p.step4.description}</dt><dd style={{ fontWeight: 400 }}>{description}</dd>
                    <dt>{p.step4.inputs}</dt><dd>{inputs.join(', ')}</dd>
                    <dt>{p.step4.answers}</dt><dd>{outputs.join(', ')}</dd>
                    <dt>{p.step4.casesChecked}</dt><dd>{(1 << nIn).toLocaleString()}</dd>
                    <dt>{p.step4.winner}</dt><dd>{win === 2 ? p.step4.winnerRace(start, goal) : win === 0 ? t.common.winFirst : t.common.winSmallest}</dd>
                    <dt>{p.step4.openFor}</dt><dd>{win === 2 ? p.step4.untilTarget : (p.durations.find((d) => d.value === hours)?.label ?? `${hours}h`)}</dd>
                  </dl>
                </Card>
                <Card variant="sunken">
                  <dl className="review-list">
                    <dt>{p.step4.rewardNow}</dt><dd>{reward} {tokenMeta.symbol}</dd>
                    <dt>{p.step4.postingFee}</dt><dd>{fmtFee}</dd>
                    <dt>{p.step4.platformFee}</dt><dd style={{ fontWeight: 400 }}>{p.step4.platformFeeValue}</dd>
                    <dt>{p.step4.ifNobodyWins}</dt><dd style={{ fontWeight: 400 }}>{win === 2 ? p.step4.ifNobodyWinsRace : p.step4.ifNobodyWinsNormal}</dd>
                  </dl>
                </Card>
                {!account && <Callout tone="info">{p.step4.connectNote}</Callout>}
              </>
            )}

            {errors}

            <div className="wizard__nav">
              {step > 0 ? (
                <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={back}>{p.back}</Button>
              ) : <span />}
              {step < p.steps.length - 1 ? (
                <Button onClick={next} iconRight={<ArrowRight size={16} />}>{p.continue}</Button>
              ) : (
                <Button size="lg" onClick={submit}>{account ? p.postButton(reward, tokenMeta.symbol) : p.connectToPost}</Button>
              )}
            </div>
          </div>

          {/* ---------------- Summary aside ---------------- */}
          <aside className="sticky-aside">
            <Card variant="sunken">
              <div className="stack gap-4">
                <span className="t-label">{p.asideTitle}</span>
                <div className="stack gap-1">
                  <strong>{title || p.untitled}</strong>
                  <span className="t-small t-muted clamp-2">{description || p.noDescription}</span>
                </div>
                <div className="ds-divider" />
                <div className="stack gap-2 t-small">
                  <div className="cluster between"><span className="t-muted">{p.step4.inputs}</span><span>{nIn}</span></div>
                  <div className="cluster between"><span className="t-muted">{p.step4.answers}</span><span>{nOut}</span></div>
                  <div className="cluster between"><span className="t-muted">{p.step4.casesChecked}</span><span>{(1 << nIn).toLocaleString()}</span></div>
                  <div className="cluster between"><span className="t-muted">{p.step3.rewardLabel}</span><span>{reward || '0'} {tokenMeta.symbol}</span></div>
                </div>
                <div className="ds-divider" />
                <p className="t-caption">
                  {[...p.tips, win === 2 ? p.tipCancelRace : p.tipCancelNormal][step]}
                </p>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  )
}
