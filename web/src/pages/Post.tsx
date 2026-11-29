import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { parseEventLogs, parseUnits, type Address } from 'viem'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { erc20Abi } from '../abi/tapeout'
import { config, ZERO } from '../config'
import { encodeMeta } from '../lib/board'
import { compileExpressions } from '../lib/netlist'
import { MAX_TABLE_BYTES, rowBytes, tableFromFunction, tableFromNetlist, tableHex } from '../lib/table'
import { errorMessage, send } from '../lib/tx'
import { publicClient, useWallet } from '../lib/wallet'
import { TruthTable } from '../components/TruthTable'
import { Notice } from '../components/ui'

type SpecKind = 'js' | 'expr'

const EXAMPLES: { name: string; nIn: number; nOut: number; kind: SpecKind; src: string; title: string; desc: string; inputs: string; outputs: string }[] = [
  {
    name: 'Fee tier',
    title: 'Fee-tier rule for a DEX',
    desc: 'Inputs: 4-bit volume bucket (i0..i3), holder flag (i4), referral flag (i5). Output a 2-bit tier: 3 if volume >= 12 and holder, 2 if volume >= 8 or (holder and referral), 1 if volume >= 4, else 0.',
    nIn: 6,
    nOut: 2,
    kind: 'js',
    src: `const vol = x & 15, holder = bits[4], ref = bits[5];
if (vol >= 12 && holder) return 3;
if (vol >= 8 || (holder && ref)) return 2;
if (vol >= 4) return 1;
return 0;`,
    inputs: 'i0..i3 volume bucket, i4 holder, i5 referral',
    outputs: '2-bit tier',
  },
  {
    name: 'Majority vote',
    title: '5-voter majority',
    desc: 'Output 1 when at least 3 of the 5 inputs are 1.',
    nIn: 5,
    nOut: 1,
    kind: 'js',
    src: 'bits.reduce((a, b) => a + b, 0) >= 3',
    inputs: 'five votes',
    outputs: 'majority',
  },
  {
    name: '4-bit adder',
    title: '4-bit adder with carry out',
    desc: 'a = i0..i3, b = i4..i7. Output a + b as 5 bits.',
    nIn: 8,
    nOut: 5,
    kind: 'js',
    src: '(x & 15) + (x >> 4)',
    inputs: 'a = i0..i3, b = i4..i7',
    outputs: 'sum o0..o4',
  },
  {
    name: 'Parity (expr)',
    title: '8-bit parity',
    desc: 'Output the XOR of all 8 inputs.',
    nIn: 8,
    nOut: 1,
    kind: 'expr',
    src: 'out = i0 ^ i1 ^ i2 ^ i3 ^ i4 ^ i5 ^ i6 ^ i7',
    inputs: 'i0..i7',
    outputs: 'parity',
  },
]

export function Post() {
  const { wallet, account, connect } = useWallet()
  const nav = useNavigate()

  const [title, setTitle] = useState(EXAMPLES[0].title)
  const [description, setDescription] = useState(EXAMPLES[0].desc)
  const [inputs, setInputs] = useState(EXAMPLES[0].inputs)
  const [outputs, setOutputs] = useState(EXAMPLES[0].outputs)
  const [nIn, setNIn] = useState(EXAMPLES[0].nIn)
  const [nOut, setNOut] = useState(EXAMPLES[0].nOut)
  const [kind, setKind] = useState<SpecKind>(EXAMPLES[0].kind)
  const [src, setSrc] = useState(EXAMPLES[0].src)

  const [token, setToken] = useState<Address>(config.tokens[0].address)
  const [reward, setReward] = useState('0.05')
  const [win, setWin] = useState<0 | 1>(0)
  const [hours, setHours] = useState(48)
  const [revealMin, setRevealMin] = useState(60)
  const [maxGates, setMaxGates] = useState(0)

  const [busy, setBusy] = useState<string>()
  const [err, setErr] = useState<string>()

  const spec = useMemo(() => {
    try {
      if (nIn < 1 || nIn > 12 || nOut < 1 || nOut > 64) throw new Error('Inputs must be 1–12 and outputs 1–64')
      if ((1 << nIn) * rowBytes(nOut) > MAX_TABLE_BYTES) throw new Error('Table too large for on-chain storage')
      const table = kind === 'js' ? tableFromFunction(src, nIn, nOut) : tableFromNetlist(compileExpressions(src, nIn, nOut), nIn, nOut)
      return { table }
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [src, nIn, nOut, kind])

  const tokenMeta = config.tokens.find((t) => t.address === token)!

  const load = (i: number) => {
    const e = EXAMPLES[i]
    setTitle(e.title)
    setDescription(e.desc)
    setNIn(e.nIn)
    setNOut(e.nOut)
    setKind(e.kind)
    setSrc(e.src)
    setInputs(e.inputs)
    setOutputs(e.outputs)
  }

  async function submit() {
    setErr(undefined)
    try {
      if (!wallet || !account) return connect()
      if (!spec.table) throw new Error(spec.error)
      const amount = parseUnits(reward, tokenMeta.decimals)
      if (amount <= 0n) throw new Error('Reward must be positive')

      const postingFee = await publicClient.readContract({ address: config.board, abi: bountyBoardAbi, functionName: 'postingFee' })
      const deadline = BigInt(Math.floor(Date.now() / 1000) + hours * 3600)

      if (token !== ZERO) {
        const allowance = await publicClient.readContract({ address: token, abi: erc20Abi, functionName: 'allowance', args: [account, config.board] })
        if (allowance < amount) {
          setBusy(`Approving ${tokenMeta.symbol}…`)
          await send(wallet, { address: token, abi: erc20Abi, functionName: 'approve', args: [config.board, amount] })
        }
      }

      setBusy('Posting bounty and escrowing reward…')
      const receipt = await send(wallet, {
        address: config.board,
        abi: bountyBoardAbi,
        functionName: 'createBounty',
        args: [
          {
            token,
            reward: amount,
            nIn,
            nOut,
            win,
            maxGates,
            revealWindow: revealMin * 60,
            deadline,
            metadataURI: encodeMeta({ title, description, spec: { kind: kind === 'js' ? 'js' : 'grid', source: src }, inputs, outputs }),
          },
          tableHex(spec.table),
        ],
        value: token === ZERO ? amount + postingFee : postingFee,
      })
      const [ev] = parseEventLogs({ abi: bountyBoardAbi, eventName: 'BountyCreated', logs: receipt.logs })
      nav(`/bounty/${ev.args.bountyId}`)
    } catch (e) {
      setErr(errorMessage(e))
    } finally {
      setBusy(undefined)
    }
  }

  return (
    <div className="page">
      <h1>Post a bounty</h1>
      <p className="dim">
        Describe what the circuit must do. It's turned into a truth table, stored on chain, and every row is checked against
        submissions with TapeOut <code>eval()</code>.
      </p>

      <div className="examples">
        <span className="dim">Start from:</span>
        {EXAMPLES.map((e, i) => (
          <button key={e.name} className="btn-ghost" onClick={() => load(i)}>
            {e.name}
          </button>
        ))}
      </div>

      <div className="two-col">
        <div className="panel">
          <h3>1 · Specification</h3>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Description
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="row">
            <label>
              Inputs (bits)
              <input type="number" min={1} max={12} value={nIn} onChange={(e) => setNIn(Number(e.target.value))} />
            </label>
            <label>
              Outputs (bits)
              <input type="number" min={1} max={64} value={nOut} onChange={(e) => setNOut(Number(e.target.value))} />
            </label>
          </div>
          <div className="row">
            <label>
              Input meaning
              <input value={inputs} onChange={(e) => setInputs(e.target.value)} />
            </label>
            <label>
              Output meaning
              <input value={outputs} onChange={(e) => setOutputs(e.target.value)} />
            </label>
          </div>
          <div className="tabs">
            <button className={kind === 'js' ? 'tab tab-on' : 'tab'} onClick={() => setKind('js')}>
              JS function
            </button>
            <button className={kind === 'expr' ? 'tab tab-on' : 'tab'} onClick={() => setKind('expr')}>
              Boolean expression
            </button>
          </div>
          <p className="hint">
            {kind === 'js' ? (
              <>
                Gets <code>x</code> (the input value) and <code>bits</code> (bits[0] = i0). Return a number, a boolean or a bit
                array. It runs only in your browser.
              </>
            ) : (
              <>
                Write <code>out = …</code> (or <code>out0</code>, <code>out1</code>…) using <code>i0…</code>, <code>~ & ^ |</code> and
                parentheses.
              </>
            )}
          </p>
          <textarea className="code" rows={7} value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} />
          {spec.error && <Notice tone="bad">{spec.error}</Notice>}
        </div>

        <div className="panel">
          <h3>Truth table preview</h3>
          {spec.table ? (
            <TruthTable table={spec.table} nIn={nIn} nOut={nOut} inputs={inputs} outputs={outputs} />
          ) : (
            <p className="dim">Fix the specification to see the table.</p>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>2 · Reward and rules</h3>
        <div className="row">
          <label>
            Reward
            <div className="input-group">
              <input value={reward} onChange={(e) => setReward(e.target.value)} />
              <select value={token} onChange={(e) => setToken(e.target.value as Address)}>
                {config.tokens.map((t) => (
                  <option key={t.address} value={t.address}>
                    {t.symbol}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label>
            Winner
            <select value={win} onChange={(e) => setWin(Number(e.target.value) as 0 | 1)}>
              <option value={0}>First valid solution</option>
              <option value={1}>Fewest gates (sealed until deadline)</option>
            </select>
          </label>
        </div>
        <div className="row">
          <label>
            Open for (hours)
            <input type="number" min={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} />
          </label>
          <label>
            Reveal window (minutes)
            <input type="number" min={5} max={10080} value={revealMin} onChange={(e) => setRevealMin(Number(e.target.value))} />
          </label>
          <label>
            Max gates (0 = no cap)
            <input type="number" min={0} value={maxGates} onChange={(e) => setMaxGates(Number(e.target.value))} />
          </label>
        </div>
        <p className="hint">
          {win === 0
            ? 'The earliest-committed submission that passes every row wins. It can be paid out before the deadline.'
            : 'Submissions stay sealed until the deadline. Then they are revealed, and the passing circuit with the fewest gates wins.'}{' '}
          5% platform fee on payout. If nobody passes, your reward is refunded.
        </p>
        {err && <Notice tone="bad">{err}</Notice>}
        <button className="btn" disabled={!!busy || !!spec.error} onClick={submit}>
          {busy ?? (account ? 'Post bounty' : 'Connect wallet to post')}
        </button>
      </div>
    </div>
  )
}
