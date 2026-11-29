import { useEffect, useMemo, useState } from 'react'
import { encodeAbiParameters, keccak256, parseEventLogs, toHex, type Address, type Hex } from 'viem'
import { bountyBoardAbi } from '../abi/BountyBoard'
import { circuitsAbi, erc20Abi, transistorsAbi } from '../abi/tapeout'
import { config } from '../config'
import { rowsPerChunk, SubStatus, type Bounty, type Submission } from '../lib/board'
import { encode, NetlistError, parseSolution, stats, validate, type Element } from '../lib/netlist'
import { firstMismatch, rowValue, toBits } from '../lib/table'
import { errorMessage, send } from '../lib/tx'
import { publicClient, useWallet } from '../lib/wallet'
import { duration, Notice, Pill, TxLink } from './ui'

type Saved = {
  src: string
  netlist?: Hex
  salt?: Hex
  subIndex?: number
  cpu?: Address
  circuitId?: string
  existing?: boolean // the circuit was imported from chain, not taped out here
}

const keyOf = (bountyId: number, account: string) => `tb:sol:${config.board}:${bountyId}:${account.toLowerCase()}`

const STARTER = `# Write boolean expressions with i0.. as inputs (or a, b, c…).
# Operators: ~ (not)  & (and)  ^ (xor)  | (or)
# Name the result "out" (or out0, out1… for several outputs).
out = i0 ^ i1`

export function Solve({
  bounty,
  table,
  subs,
  now,
  onChange,
}: {
  bounty: Bounty
  table: Uint8Array
  subs: Submission[]
  now: number
  onChange: () => void
}) {
  const { wallet, account, connect } = useWallet()
  const [saved, setSaved] = useState<Saved>({ src: STARTER })
  const [busy, setBusy] = useState<string>()
  const [err, setErr] = useState<string>()
  const [lastTx, setLastTx] = useState<string>()
  const [progress, setProgress] = useState<{ done: number; total: number }>()
  const [importCpu, setImportCpu] = useState('')
  const [importId, setImportId] = useState('')

  useEffect(() => {
    if (!account) return
    const raw = localStorage.getItem(keyOf(bounty.id, account))
    setSaved(raw ? JSON.parse(raw) : { src: STARTER })
  }, [account, bounty.id])

  const save = (s: Saved) => {
    setSaved(s)
    if (account) localStorage.setItem(keyOf(bounty.id, account), JSON.stringify(s))
  }

  const committed = saved.subIndex !== undefined
  const sub = committed ? subs[saved.subIndex!] : undefined

  // Live compile and local check
  const compiled = useMemo(() => {
    try {
      const els: Element[] = parseSolution(saved.src, bounty.nIn, bounty.nOut)
      validate(els, bounty.nIn, bounty.nOut)
      const st = stats(els)
      if (st.latch) return { els, st, error: 'Bounties require combinational circuits (no LATCH).' }
      const bad = st.ref ? -2 : firstMismatch(els, table, bounty.nIn, bounty.nOut)
      return { els, st, bad, hex: encode(els) }
    } catch (e) {
      return { error: e instanceof NetlistError || e instanceof Error ? e.message : String(e) }
    }
  }, [saved.src, bounty.nIn, bounty.nOut, table])

  const rows = 1 << bounty.nIn
  const commitOpen = now <= bounty.deadline && !bounty.settled
  const revealOpensAt = bounty.win === 0 ? (sub?.committedAt ?? 0) : bounty.deadline + 1
  const revealClosesAt = bounty.win === 0 ? (sub?.committedAt ?? 0) + bounty.revealWindow : bounty.deadline + bounty.revealWindow

  async function run(label: string, fn: () => Promise<void>) {
    setErr(undefined)
    setBusy(label)
    try {
      await fn()
    } catch (e) {
      setErr(errorMessage(e))
    } finally {
      setBusy(undefined)
      setProgress(undefined)
      onChange()
    }
  }

  const doCommit = () =>
    run('Committing…', async () => {
      if (!wallet || !account || !compiled.hex) return
      const salt = toHex(crypto.getRandomValues(new Uint8Array(32)))
      const netlist = saved.existing ? saved.netlist! : compiled.hex
      // Save the salt BEFORE sending so a crash can never lose it.
      const pending = { ...saved, netlist, salt }
      save(pending)
      const hash = keccak256(
        encodeAbiParameters(
          [{ type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }],
          [BigInt(bounty.id), account, keccak256(netlist), salt],
        ),
      )
      const r = await send(wallet, { address: config.board, abi: bountyBoardAbi, functionName: 'commit', args: [BigInt(bounty.id), hash] })
      setLastTx(r.transactionHash)
      const [ev] = parseEventLogs({ abi: bountyBoardAbi, eventName: 'Committed', logs: r.logs })
      save({ ...pending, subIndex: Number(ev.args.subIndex) })
    })

  const doTapeout = () =>
    run('Taping out…', async () => {
      if (!wallet || !account || !saved.netlist) return
      const cpu = config.cpu
      const els = parseSolution(saved.netlist, bounty.nIn, bounty.nOut)
      const gates = BigInt(stats(els).nand)
      const transistors = await publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' })
      const have = await publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'balanceOf', args: [account, 0n] })
      if (have < gates) {
        const need = gates - have
        const [price, fee] = await Promise.all([
          publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }),
          publicClient.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }),
        ])
        const cost = need * price + fee
        const allowance = await publicClient.readContract({ address: config.bem, abi: erc20Abi, functionName: 'allowance', args: [account, transistors] })
        if (allowance < cost) {
          setBusy('Approving BEM for NAND transistors…')
          await send(wallet, { address: config.bem, abi: erc20Abi, functionName: 'approve', args: [transistors, cost] })
        }
        setBusy(`Minting ${need} NAND…`)
        await send(wallet, { address: transistors, abi: transistorsAbi, functionName: 'mint', args: [0n, need] })
      }
      setBusy('Taping out circuit…')
      const fee = await publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' })
      const r = await send(wallet, {
        address: cpu,
        abi: circuitsAbi,
        functionName: 'tapeout',
        args: [saved.netlist, bounty.nIn, bounty.nOut],
        value: fee,
      })
      setLastTx(r.transactionHash)
      const mint = parseEventLogs({ abi: circuitsAbi, eventName: 'Transfer', logs: r.logs }).find(
        (l) => l.address.toLowerCase() === cpu.toLowerCase() && BigInt(l.args.from) === 0n,
      )
      if (!mint) throw new Error('Could not find the new circuit ID in the receipt')
      save({ ...saved, cpu, circuitId: mint.args.tokenId.toString() })
    })

  const doReveal = () =>
    run('Revealing…', async () => {
      if (!wallet || saved.subIndex === undefined || !saved.cpu || !saved.circuitId || !saved.salt) return
      const r = await send(wallet, {
        address: config.board,
        abi: bountyBoardAbi,
        functionName: 'reveal',
        args: [BigInt(bounty.id), BigInt(saved.subIndex), saved.cpu, BigInt(saved.circuitId), saved.salt],
      })
      setLastTx(r.transactionHash)
    })

  const doVerify = (subIndex: number, gateCount: number, from: number) =>
    run('Verifying on chain…', async () => {
      if (!wallet) return
      const chunk = rowsPerChunk(gateCount, rows)
      let done = from
      setProgress({ done, total: rows })
      while (done < rows) {
        const r = await send(wallet, {
          address: config.board,
          abi: bountyBoardAbi,
          functionName: 'verifyChunk',
          args: [BigInt(bounty.id), BigInt(subIndex), chunk],
          gas: config.verifyGasTarget + 5_000_000n,
        })
        setLastTx(r.transactionHash)
        const invalid = parseEventLogs({ abi: bountyBoardAbi, eventName: 'SubmissionInvalid', logs: r.logs })
        if (invalid.length) throw new Error(`Row ${invalid[0].args.failedRow} did not match. The submission is invalid.`)
        done = Math.min(rows, done + chunk)
        setProgress({ done, total: rows })
      }
    })

  const doImport = () =>
    run('Loading circuit from chain…', async () => {
      const cpu = importCpu as Address
      const id = BigInt(importId)
      const [nl, info, owner] = await Promise.all([
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [id] }),
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'circuitInfo', args: [id] }),
        publicClient.readContract({ address: cpu, abi: circuitsAbi, functionName: 'ownerOf', args: [id] }),
      ])
      if (info[0] !== bounty.nIn || info[1] !== bounty.nOut) throw new Error(`Circuit is ${info[0]}→${info[1]}, bounty needs ${bounty.nIn}→${bounty.nOut}`)
      if (account && owner.toLowerCase() !== account.toLowerCase()) throw new Error('You must own this circuit NFT to reveal it')
      save({ src: nl, netlist: nl, cpu, circuitId: id.toString(), existing: true })
    })

  const reset = () => account && (localStorage.removeItem(keyOf(bounty.id, account)), setSaved({ src: STARTER }))

  // ------------------------------------------------------------------ render

  if (!account)
    return (
      <div className="panel">
        <h3>Solve this bounty</h3>
        <button className="btn" onClick={connect}>
          Connect wallet to solve
        </button>
      </div>
    )

  const step = !committed ? 1 : !saved.circuitId ? 2 : !sub || sub.status === SubStatus.COMMITTED ? 3 : 4

  return (
    <div className="panel solve">
      <div className="section-head">
        <h3>Solve this bounty</h3>
        {committed && (
          <button className="btn-ghost small" onClick={reset} title="Forget local progress for this bounty">
            reset
          </button>
        )}
      </div>

      <ol className="steps">
        {['Write circuit', 'Commit', 'Tape out', 'Reveal', 'Verify'].map((s, i) => (
          <li key={s} className={i < step ? 'done' : i === step ? 'current' : ''}>
            {s}
          </li>
        ))}
      </ol>

      {!committed && (
        <>
          <textarea
            className="code"
            rows={8}
            value={saved.src}
            onChange={(e) => save({ src: e.target.value })}
            spellCheck={false}
            disabled={saved.existing}
          />
          <p className="hint">
            Accepts boolean expressions, a gate list (<code>n = NAND i0 i1</code>), or raw netlist hex, e.g. exported from Hardline
            or ForgeOut.
          </p>
          {compiled.error ? (
            <Notice tone="bad">{compiled.error}</Notice>
          ) : compiled.bad === -1 ? (
            <Notice tone="good">
              ✓ Passes all {rows.toLocaleString()} rows locally · <b>{compiled.st!.nand} NAND gates</b>
              {bounty.maxGates > 0 && compiled.st!.nand > bounty.maxGates && <> · over the {bounty.maxGates}-gate cap</>}
            </Notice>
          ) : compiled.bad === -2 ? (
            <Notice tone="warn">Contains REF elements, so it can only be checked on chain.</Notice>
          ) : (
            <Notice tone="bad">
              ✗ Row {compiled.bad} fails: input {toBits(BigInt(compiled.bad!), bounty.nIn)} should give{' '}
              {toBits(rowValue(table, compiled.bad!, bounty.nOut), bounty.nOut)}
            </Notice>
          )}

          <details className="import">
            <summary>Already taped out? Import an existing circuit</summary>
            <div className="row">
              <input placeholder="CPU circuits address 0x…" value={importCpu} onChange={(e) => setImportCpu(e.target.value)} />
              <input placeholder="circuit ID" value={importId} onChange={(e) => setImportId(e.target.value)} />
              <button className="btn-ghost" onClick={doImport} disabled={!!busy}>
                Load
              </button>
            </div>
            <p className="hint warn">
              Its netlist is already public, so someone could copy it and commit first. For the best protection, commit before you
              tape out.
            </p>
          </details>

          <button
            className="btn"
            disabled={!!busy || !commitOpen || !!compiled.error || (compiled.bad !== -1 && compiled.bad !== -2)}
            onClick={doCommit}
          >
            {busy ?? (commitOpen ? 'Commit (locks in a hash of your netlist)' : 'Commits are closed')}
          </button>
        </>
      )}

      {committed && (
        <div className="kv">
          <span>Submission</span>
          <span>
            #{saved.subIndex} {sub && <Pill tone={sub.status === SubStatus.VALID ? 'good' : sub.status === SubStatus.INVALID ? 'bad' : 'neutral'}>{['', 'committed', 'revealed', 'valid', 'invalid'][sub.status]}</Pill>}
          </span>
          <span>Netlist</span>
          <span className="mono">
            {stats(parseSolution(saved.netlist!, bounty.nIn, bounty.nOut)).nand} gates · {keccak256(saved.netlist!).slice(0, 18)}…
          </span>
          {saved.circuitId && (
            <>
              <span>Circuit</span>
              <span className="mono">
                #{saved.circuitId} on {saved.cpu?.slice(0, 10)}…
              </span>
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <button className="btn" disabled={!!busy} onClick={doTapeout}>
          {busy ?? 'Tape out on TapeBounty CPU (mints NAND with BEM + 0.0013 OKB)'}
        </button>
      )}

      {step === 3 && (
        <>
          {now < revealOpensAt ? (
            <Notice>Reveals open after the deadline, in {duration(revealOpensAt - now)}. Submissions stay sealed until then.</Notice>
          ) : now > revealClosesAt ? (
            <Notice tone="bad">The reveal window closed. This submission expired.</Notice>
          ) : (
            <p className="hint">Reveal closes in {duration(revealClosesAt - now)}.</p>
          )}
          <button className="btn" disabled={!!busy || now < revealOpensAt || now > revealClosesAt} onClick={doReveal}>
            {busy ?? 'Reveal circuit'}
          </button>
        </>
      )}

      {step === 4 && sub && sub.status === SubStatus.REVEALED && (
        <>
          <p className="hint">
            Verification runs <code>eval()</code> on all {rows.toLocaleString()} rows, about{' '}
            {Math.ceil((rows - sub.checkedUpTo) / rowsPerChunk(sub.gateCount, rows))} transaction(s).
          </p>
          <button className="btn" disabled={!!busy} onClick={() => doVerify(sub.index, sub.gateCount, sub.checkedUpTo)}>
            {busy ?? `Verify on chain (${sub.checkedUpTo}/${rows} done)`}
          </button>
        </>
      )}

      {sub?.status === SubStatus.VALID && <Notice tone="good">✓ Verified on every row. Wait for settlement, then anyone can finalize.</Notice>}
      {sub?.status === SubStatus.INVALID && <Notice tone="bad">✗ Failed on row {sub.checkedUpTo}.</Notice>}

      {progress && (
        <div className="progress">
          <div style={{ width: `${(100 * progress.done) / progress.total}%` }} />
          <span>
            {progress.done}/{progress.total} rows
          </span>
        </div>
      )}
      {err && <Notice tone="bad">{err}</Notice>}
      {lastTx && (
        <p className="hint">
          Last transaction: <TxLink hash={lastTx} />
        </p>
      )}
    </div>
  )
}
