import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatEther, parseEventLogs, parseUnits, type Address } from 'viem'
import { ArrowLeft, ArrowRight, Braces, KeyRound, Percent, Plus, Sparkles, Table2, Trash2, Type, Vote } from 'lucide-react'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { recordRaceAbi } from '../abi/RecordRace'
import { erc20Abi } from '../abi/tapeout'
import { config, ZERO } from '../config'
import { Button, Callout, Card, Choice, Disclosure, Field, Segmented, Stepper, Term } from '../design'
import { encodeMeta } from '../lib/board'
import { compileExpressions, toIdentifier } from '../lib/netlist'
import { MAX_TABLE_BYTES, rowBytes, rowValue, tableFromFunction, tableFromNetlist, tableFromRows, tableHex } from '../lib/table'
import { send } from '../lib/tx'
import { useTxFlow } from '../lib/txflow'
import { publicClient, useWallet } from '../lib/wallet'
import { AnswerTable } from '../components/AnswerTable'

type Method = 'table' | 'rule' | 'code'

type Template = {
  id: string
  icon: typeof KeyRound
  name: string
  blurb: string
  title: string
  description: string
  inputs: string[]
  outputs: string[]
  method: Method
  source: string
}

const TEMPLATES: Template[] = [
  {
    id: 'access',
    icon: KeyRound,
    name: 'Access rule',
    blurb: 'Who gets in?',
    title: 'Members-only access rule',
    description: 'Allow someone in if they are a member and have either paid or been invited.',
    inputs: ['Member', 'Paid', 'Invited'],
    outputs: ['Allow'],
    method: 'rule',
    source: 'allow = member and (paid or invited)',
  },
  {
    id: 'vote',
    icon: Vote,
    name: 'Majority vote',
    blurb: 'Does a proposal pass?',
    title: '5-member majority vote',
    description: 'A proposal passes when at least 3 of the 5 voters say yes.',
    inputs: ['Voter 1', 'Voter 2', 'Voter 3', 'Voter 4', 'Voter 5'],
    outputs: ['Passes'],
    method: 'code',
    source: 'voter_1 + voter_2 + voter_3 + voter_4 + voter_5 >= 3',
  },
  {
    id: 'discount',
    icon: Percent,
    name: 'Discount tiers',
    blurb: 'Several answers at once',
    title: 'Checkout discount rule',
    description: 'Give a discount to token holders or referred customers. Give VIP status to holders placing a big order.',
    inputs: ['Holder', 'Referred', 'Big order'],
    outputs: ['Discount', 'VIP'],
    method: 'rule',
    source: 'discount = holder or referred\nvip = holder and big_order',
  },
  {
    id: 'blank',
    icon: Sparkles,
    name: 'Start from scratch',
    blurb: 'Your own rule',
    title: '',
    description: '',
    inputs: ['Input 1', 'Input 2'],
    outputs: ['Answer'],
    method: 'table',
    source: '',
  },
]

const STEPS = ['Describe', 'Inputs', 'Answers', 'Reward', 'Review']
const DURATIONS = [
  { value: 24, label: '1 day' },
  { value: 72, label: '3 days' },
  { value: 168, label: '1 week' },
  { value: 336, label: '2 weeks' },
]

function NameList({ values, set, max, kind }: { values: string[]; set: (v: string[]) => void; max: number; kind: 'input' | 'answer' }) {
  return (
  <div className="stack gap-2">
    {values.map((v, i) => (
      <div className="name-row" key={i}>
        <span className="name-row__index">{i + 1}</span>
        <input
          className="ds-input"
          value={v}
          aria-label={`${kind} ${i + 1} name`}
          placeholder={kind === 'input' ? 'e.g. Is a member' : 'e.g. Allow'}
          onChange={(e) => set(values.map((x, j) => (j === i ? e.target.value : x)))}
        />
        <Button variant="ghost" size="sm" aria-label={`Remove ${kind} ${i + 1}`} disabled={values.length <= 1} onClick={() => set(values.filter((_, j) => j !== i))}>
          <Trash2 size={15} />
        </Button>
      </div>
    ))}
    {values.length < max && (
      <div>
        <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => set([...values, kind === 'input' ? `Input ${values.length + 1}` : `Answer ${values.length + 1}`])}>
          Add {kind}
        </Button>
      </div>
    )}
  </div>
  )
}

export function Post() {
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
      if ((1 << nIn) * rowBytes(nOut) > MAX_TABLE_BYTES) throw new Error('This many inputs and answers is too large to store on chain.')
      if (method === 'table') return { table: tableFromRows(rows.length === 1 << nIn ? rows : Array(1 << nIn).fill(0n), nOut) }
      if (!source.trim()) return { error: method === 'rule' ? 'Write a rule for each answer.' : 'Write the code that computes the answer.' }
      if (method === 'rule') return { table: tableFromNetlist(compileExpressions(source, nIn, nOut, { inputs: inIds, outputs: outIds }), nIn, nOut) }
      return { table: tableFromFunction(source, nIn, nOut, inIds) }
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [method, rows, source, nIn, nOut, inIds, outIds])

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

  const tokenMeta = config.tokens.find((t) => t.address === token)!
  let rewardWei: bigint | undefined
  try {
    rewardWei = parseUnits(reward || '0', tokenMeta.decimals)
  } catch {
    rewardWei = undefined
  }

  // ------------------------------------------------------------------ validation per step
  const problems: string[][] = [
    [!title.trim() && 'Give your bounty a short name.', !description.trim() && 'Describe what the rule should do.'].filter(Boolean) as string[],
    [
      inputs.some((l) => !l.trim()) && 'Every input needs a name.',
      outputs.some((l) => !l.trim()) && 'Every answer needs a name.',
      new Set(inIds).size !== inIds.length && 'Two inputs have the same name.',
      new Set(outIds).size !== outIds.length && 'Two answers have the same name.',
      inIds.some((n) => outIds.includes(n)) && 'An input and an answer share a name.',
    ].filter(Boolean) as string[],
    [spec.error].filter(Boolean) as string[],
    [
      !rewardWei || rewardWei <= 0n ? 'Enter a reward greater than zero.' : '',
      win === 2 && !(Number.isInteger(start) && Number.isInteger(goal) && goal >= 1 && start > goal) ? 'Enter a target smaller than the starting size.' : '',
      win === 2 && !(minAgeMin >= 5 && minAgeMin <= 1440) ? 'The sealed wait must be 5 minutes to 1 day.' : '',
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

  const applyTemplate = (t: Template) => {
    setTemplate(t.id)
    setTitle(t.title)
    setDescription(t.description)
    setInputs(t.inputs)
    setOutputs(t.outputs)
    setMethod(t.method)
    setSource(t.source)
    setRows(Array(1 << t.inputs.length).fill(0n))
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
        tasks.push({ label: `Allow TapeBounty to hold ${reward} ${tokenMeta.symbol}`, run: (s: never) => send(wallet, { address: token, abi: erc20Abi, functionName: 'approve', args: [win === 2 ? config.race : config.board, rewardWei] }, s) })
    }
    tasks.push({
      label: 'Post the bounty and lock the reward',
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
    const ok = await tx.run('Posting your bounty', tasks as never, {
      title: 'Your bounty is live',
      body: 'Solvers can now see it and start submitting answers. You’ll find it on the Bounties page.',
    })
    if (ok && bountyId !== undefined) nav(`/${win === 2 ? 'race' : 'bounty'}/${bountyId}`)
  }

  // ------------------------------------------------------------------ render helpers

  const errors = showErrors && problems[step].length > 0 && (
    <Callout tone="danger" title="Before you continue">
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {problems[step].map((p) => <li key={p}>{p}</li>)}
      </ul>
    </Callout>
  )

  const fmtFee = postingFee !== undefined ? `${formatEther(postingFee)} OKB` : '…'

  return (
    <div className="container">
      <header className="ds-page-header">
        <span className="t-label">Post a bounty</span>
        <h1 className="t-h1">Describe the rule you need</h1>
        <p className="t-lead">Five short steps. Nothing is sent until the review screen.</p>
      </header>

      <div className="stack gap-8">
        <Stepper steps={STEPS} current={step} />

        <div className="wizard">
          <div className="stack gap-6">
            {/* ---------------- Step 0: Describe ---------------- */}
            {step === 0 && (
              <>
                <div className="stack gap-3">
                  <h2 className="t-h4">Start from an example, or from scratch</h2>
                  <div className="template-grid" role="radiogroup" aria-label="Templates">
                    {TEMPLATES.map((t) => (
                      <Choice key={t.id} checked={template === t.id} onSelect={() => applyTemplate(t)} icon={<t.icon size={20} />} title={t.name} description={t.blurb} />
                    ))}
                  </div>
                </div>
                <Field label="Name" hint="A short title solvers will see." htmlFor="title">
                  <input id="title" className="ds-input" value={title} placeholder="e.g. Members-only access rule" onChange={(e) => setTitle(e.target.value)} aria-invalid={showErrors && !title.trim()} />
                </Field>
                <Field label="What should it do?" hint="Explain it in plain words, as you would to a colleague." htmlFor="desc">
                  <textarea id="desc" className="ds-textarea" rows={4} value={description} placeholder="e.g. Allow someone in if they are a member and have either paid or been invited." onChange={(e) => setDescription(e.target.value)} aria-invalid={showErrors && !description.trim()} />
                </Field>
              </>
            )}

            {/* ---------------- Step 1: Inputs ---------------- */}
            {step === 1 && (
              <>
                <div className="stack gap-2">
                  <h2 className="t-h4">What does the rule look at?</h2>
                  <p className="t-muted t-small">
                    List the yes/no questions your rule depends on, like “Is a member” or “Has paid”. Up to 12.
                  </p>
                </div>
                <NameList values={inputs} set={setInputs} max={12} kind="input" />
                <div className="ds-divider" />
                <div className="stack gap-2">
                  <h2 className="t-h4">What should it answer?</h2>
                  <p className="t-muted t-small">Usually one yes/no answer, like “Allow”. You can add more if the rule gives several answers at once.</p>
                </div>
                <NameList values={outputs} set={setOutputs} max={8} kind="answer" />
                <Callout tone="info">
                  {nIn} yes/no input{nIn === 1 ? '' : 's'} means <strong>{(1 << nIn).toLocaleString()} possible cases</strong>. Every one will be checked.
                </Callout>
              </>
            )}

            {/* ---------------- Step 2: Answers ---------------- */}
            {step === 2 && (
              <>
                <div className="stack gap-3">
                  <h2 className="t-h4">What should the answer be in each case?</h2>
                  <Segmented<Method>
                    label="How to define answers"
                    value={method}
                    onChange={switchMethod}
                    options={[
                      { value: 'table', label: 'Fill in a table', icon: <Table2 size={15} /> },
                      { value: 'rule', label: 'Write a rule', icon: <Type size={15} /> },
                      { value: 'code', label: 'Code', icon: <Braces size={15} /> },
                    ]}
                  />
                </div>

                {method === 'table' &&
                  (nIn > 6 ? (
                    <Callout tone="warning" title="Too many cases to fill in by hand">
                      With {nIn} inputs there are {(1 << nIn).toLocaleString()} cases. Use “Write a rule” instead.
                    </Callout>
                  ) : (
                    <>
                      <p className="t-small t-muted">Click an answer to switch it between Yes and No.</p>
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
                        {method === 'rule' ? (
                          <>
                            Write one line per answer using <strong>and</strong>, <strong>or</strong>, <strong>not</strong> and parentheses. For example{' '}
                            <code>{outIds[0]} = {inIds[0]} and not {inIds[1] ?? inIds[0]}</code>.
                          </>
                        ) : (
                          <>A JavaScript expression or function body. Inputs are 0 or 1. Return true/false, a number, or a list of answers.</>
                        )}
                      </p>
                      <div className="var-chips">
                        <span className="t-caption">Inputs:</span>
                        {inIds.map((n) => <code key={n} className="chip">{n}</code>)}
                        <span className="t-caption" style={{ marginLeft: 8 }}>Answers:</span>
                        {outIds.map((n) => <code key={n} className="chip chip--accent">{n}</code>)}
                      </div>
                    </div>
                    <textarea className="ds-textarea ds-textarea--code" rows={Math.max(4, nOut + 2)} value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} aria-label="Rule" aria-invalid={!!spec.error} />
                    {spec.error ? (
                      <Callout tone="danger">{spec.error}</Callout>
                    ) : (
                      <Card padded={false}>
                        <div style={{ padding: 'var(--space-4)' }} className="stack gap-3">
                          <span className="t-label">Preview of the answer table</span>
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
                <Field label="Reward" hint={<>Locked in <Term k="escrow">escrow</Term> {win === 2 ? 'and paid out as records fall. It can’t be withdrawn.' : 'until someone wins, or refunded if nobody does.'}</>} htmlFor="reward">
                  <div className="ds-input-group">
                    <input id="reward" className="ds-input" inputMode="decimal" value={reward} onChange={(e) => setReward(e.target.value)} aria-invalid={showErrors && (!rewardWei || rewardWei <= 0n)} />
                    <select className="ds-select" value={token} onChange={(e) => setToken(e.target.value as Address)} aria-label="Token">
                      {config.tokens.map((t) => <option key={t.address} value={t.address}>{t.symbol}</option>)}
                    </select>
                  </div>
                </Field>

                <div className="stack gap-3">
                  <span className="ds-field__label">Who wins?</span>
                  <div className="stack gap-2" role="radiogroup" aria-label="Who wins">
                    <Choice checked={win === 0} onSelect={() => setWin(0)} title="The first working answer" description="Pays the first circuit that passes every case. Your rule is public, so simple rules can be answered by anyone." />
                    <Choice checked={win === 1} onSelect={() => setWin(1)} title="The smallest working answer" description="Answers stay sealed until the deadline, then the circuit with the fewest gates wins. Best when size or cost matters." />
                    <Choice checked={win === 2} onSelect={() => setWin(2)} title="Record race: everyone who improves it" description="Every smaller circuit is paid for the gates it saves, until your target size is reached. Best for hard optimization, and for AI agents building on each other." />
                  </div>
                </div>

                {win === 2 && (
                  <>
                    <div className="grid-2">
                      <Field label="Starting size (gates)" hint={suggested ? `A simple version takes ${suggested}.` : 'Gates in the circuit you have today.'} htmlFor="start-gates">
                        <input id="start-gates" className="ds-input" type="number" min={2} value={startGates} placeholder={suggested ? String(suggested) : ''} onChange={(e) => setStartGates(e.target.value)} />
                      </Field>
                      <Field label="Target size (gates)" hint="Reaching it ends the race." htmlFor="target-gates">
                        <input id="target-gates" className="ds-input" type="number" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
                      </Field>
                    </div>
                    <Field label="Sealed wait (minutes)" hint="How long circuits stay sealed before publishing. Protects solvers from copies.">
                      <input className="ds-input" type="number" min={5} max={1440} value={minAgeMin} onChange={(e) => setMinAgeMin(Number(e.target.value))} />
                    </Field>
                    <Callout tone="warning" title="You can’t cancel or withdraw a race">
                      There is no deadline. If the target turns out to be impossible, the rest stays locked unless you make the target easier, which takes a day. Set a target you believe is reachable.
                    </Callout>
                  </>
                )}

                {win !== 2 && <div className="stack gap-3">
                  <span className="ds-field__label">How long should it stay open?</span>
                  <Segmented<number> label="Duration" value={hours} onChange={setHours} options={DURATIONS} />
                </div>}

                {win !== 2 && <Disclosure summary="Advanced settings">
                  <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                    <Field label="Reveal window (minutes)" hint="Time solvers get to reveal and get checked.">
                      <input className="ds-input" type="number" min={5} max={10080} value={revealMin} onChange={(e) => setRevealMin(Number(e.target.value))} />
                    </Field>
                    <Field label="Maximum gates" hint="0 means no limit." optional>
                      <input className="ds-input" type="number" min={0} value={maxGates} onChange={(e) => setMaxGates(Number(e.target.value))} />
                    </Field>
                  </div>
                </Disclosure>}
              </>
            )}

            {/* ---------------- Step 4: Review ---------------- */}
            {step === 4 && (
              <>
                <h2 className="t-h4">Check everything, then post</h2>
                <Card>
                  <dl className="review-list">
                    <dt>Name</dt><dd>{title}</dd>
                    <dt>Description</dt><dd style={{ fontWeight: 400 }}>{description}</dd>
                    <dt>Inputs</dt><dd>{inputs.join(', ')}</dd>
                    <dt>Answers</dt><dd>{outputs.join(', ')}</dd>
                    <dt>Cases checked</dt><dd>{(1 << nIn).toLocaleString()}</dd>
                    <dt>Winner</dt><dd>{['First working answer', 'Smallest working answer', `Record race, ${start} → ${goal} gates`][win]}</dd>
                    <dt>Open for</dt><dd>{win === 2 ? 'Until the target is reached' : (DURATIONS.find((d) => d.value === hours)?.label ?? `${hours} hours`)}</dd>
                  </dl>
                </Card>
                <Card variant="sunken">
                  <dl className="review-list">
                    <dt>Reward (locked now)</dt><dd>{reward} {tokenMeta.symbol}</dd>
                    <dt>Posting fee</dt><dd>{fmtFee}</dd>
                    <dt>Platform fee</dt><dd style={{ fontWeight: 400 }}>5% of what is paid to solvers</dd>
                    <dt>If nobody wins</dt><dd style={{ fontWeight: 400 }}>{win === 2 ? 'It stays locked. You can only make the target easier.' : 'Your reward is refunded in full'}</dd>
                  </dl>
                </Card>
                {!account && <Callout tone="info">You’ll be asked to connect a wallet when you post.</Callout>}
              </>
            )}

            {errors}

            <div className="wizard__nav">
              {step > 0 ? (
                <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={back}>Back</Button>
              ) : <span />}
              {step < STEPS.length - 1 ? (
                <Button onClick={next} iconRight={<ArrowRight size={16} />}>Continue</Button>
              ) : (
                <Button size="lg" onClick={submit}>{account ? `Post bounty · ${reward} ${tokenMeta.symbol}` : 'Connect wallet to post'}</Button>
              )}
            </div>
          </div>

          {/* ---------------- Summary aside ---------------- */}
          <aside className="sticky-aside">
            <Card variant="sunken">
              <div className="stack gap-4">
                <span className="t-label">Your bounty</span>
                <div className="stack gap-1">
                  <strong>{title || 'Untitled bounty'}</strong>
                  <span className="t-small t-muted clamp-2">{description || 'No description yet.'}</span>
                </div>
                <div className="ds-divider" />
                <div className="stack gap-2 t-small">
                  <div className="cluster between"><span className="t-muted">Inputs</span><span>{nIn}</span></div>
                  <div className="cluster between"><span className="t-muted">Answers</span><span>{nOut}</span></div>
                  <div className="cluster between"><span className="t-muted">Cases checked</span><span>{(1 << nIn).toLocaleString()}</span></div>
                  <div className="cluster between"><span className="t-muted">Reward</span><span>{reward || '0'} {tokenMeta.symbol}</span></div>
                </div>
                <div className="ds-divider" />
                <p className="t-caption">
                  {[
                    'Tip: the description is what solvers read first. Be specific about edge cases.',
                    'Tip: name inputs as yes/no questions. Solvers use these names in their answers.',
                    'Tip: the answer table is the contract. Solvers are judged only on it.',
                    'Tip: bigger rewards attract solvers faster.',
                    win === 2 ? 'A race can’t be cancelled once posted.' : 'You can cancel and get your reward back as long as nobody has reserved an answer.',
                  ][step]}
                </p>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </div>
  )
}
