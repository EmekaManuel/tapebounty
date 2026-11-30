import { useEffect, useMemo, useState } from 'react'
import { encodeAbiParameters, keccak256, parseEventLogs, toHex, type Hex } from 'viem'
import { recordRaceAbi } from '../abi/RecordRace'
import { config } from '../config'
import { Button, Callout, Card, Field } from '../design'
import { namesOf, rowsPerChunk } from '../lib/board'
import { encode, parseSolution, stats, validate } from '../lib/netlist'
import { buyGates, fetchEntries, fetchQuote, RaceStatus, tapeOut, type Race } from '../lib/race'
import { firstMismatch } from '../lib/table'
import { send } from '../lib/tx'
import { useTxFlow, type TxTask } from '../lib/txflow'
import { useWallet } from '../lib/wallet'
import { duration, formatAmount } from './ui'

type Saved = { src: string; netlist?: Hex; salt?: Hex; entry?: number; committedAt?: number; circuitId?: string }
const keyOf = (id: number, a: string) => `tb:race:${config.race}:${id}:${a.toLowerCase()}`

export function RaceSolve({ race, table, now, onChange }: { race: Race; table: Uint8Array; now: number; onChange: () => void }) {
  const { wallet, account, connect } = useWallet()
  const tx = useTxFlow()
  const names = useMemo(() => namesOf(race), [race])
  const [saved, setSaved] = useState<Saved>({ src: '' })
  const [quote, setQuote] = useState<bigint>()
  const rows = 1 << race.nIn

  useEffect(() => {
    if (!account) return
    const raw = localStorage.getItem(keyOf(race.id, account))
    if (raw) setSaved(JSON.parse(raw))
    else setSaved((s) => (s.entry === undefined ? s : { src: '' })) // keep a draft written before connecting
  }, [account, race.id])

  const persist = (s: Saved) => {
    setSaved({ ...s })
    if (account) localStorage.setItem(keyOf(race.id, account), JSON.stringify(s))
  }
  const reset = () => {
    if (account) localStorage.removeItem(keyOf(race.id, account))
    setSaved({ src: '' })
  }

  const check = useMemo(() => {
    if (!saved.src.trim()) return undefined
    try {
      const els = parseSolution(saved.src, race.nIn, race.nOut, { inputs: names.inputs, outputs: names.outputs })
      validate(els, race.nIn, race.nOut)
      const st = stats(els)
      if (st.latch || st.ref) return { error: 'Use NAND gates only. REF and LATCH aren’t supported here.' }
      return { gates: st.nand, hex: encode(els), bad: firstMismatch(els, table, race.nIn, race.nOut) }
    } catch (e) {
      return { error: (e as Error).message }
    }
  }, [saved.src, race.nIn, race.nOut, names, table])

  const ok = check && check.bad === -1 && check.gates! < race.record
  useEffect(() => {
    setQuote(undefined)
    if (ok) fetchQuote(race.id, check.gates!).then(setQuote).catch(() => {})
  }, [ok, check?.gates, race.id, race.record])

  async function reserve() {
    if (!wallet || !account) return connect()
    const st = { ...saved, netlist: check!.hex!, salt: toHex(crypto.getRandomValues(new Uint8Array(32))) }
    persist(st) // the salt is saved before anything is sent
    await tx.run('Reserving your improvement', [
      {
        label: 'Seal your circuit’s fingerprint',
        run: async (stage) => {
          const hash = keccak256(
            encodeAbiParameters(
              [{ type: 'address' }, { type: 'uint256' }, { type: 'address' }, { type: 'bytes32' }, { type: 'bytes32' }],
              [config.race, BigInt(race.id), account, keccak256(st.netlist), st.salt],
            ),
          )
          const r = await send(wallet, { address: config.race, abi: recordRaceAbi, functionName: 'commit', args: [BigInt(race.id), hash] }, stage)
          const entry = Number(parseEventLogs({ abi: recordRaceAbi, eventName: 'Committed', logs: r.logs })[0].args.entry)
          persist({ ...st, entry, committedAt: now })
        },
      },
    ], { title: 'Sealed', body: `Wait ${duration(race.minAge)} before publishing. That head start is what stops anyone copying you.` })
    onChange()
  }

  async function publish() {
    if (!wallet || !account || saved.entry === undefined) return connect()
    const st = { ...saved }
    const e = (await fetchEntries(race.id))[st.entry!]
    const gates = stats(parseSolution(st.netlist!, race.nIn, race.nOut)).nand
    const tasks: TxTask[] = []
    if (e.status === RaceStatus.COMMITTED) {
      if (!st.circuitId) {
        tasks.push({ label: `Buy ${gates} gates`, run: (s) => buyGates(wallet, account, BigInt(gates), s) })
        tasks.push({
          label: 'Publish your circuit on TapeOut',
          run: async (s) => {
            st.circuitId = await tapeOut(wallet, st.netlist!, race.nIn, race.nOut, s)
            persist(st)
          },
        })
      }
      tasks.push({
        label: 'Reveal it',
        run: (s) => send(wallet, { address: config.race, abi: recordRaceAbi, functionName: 'reveal', args: [BigInt(race.id), BigInt(st.entry!), config.cpu, BigInt(st.circuitId!), st.salt!] }, s),
      })
    }
    const chunk = rowsPerChunk(gates, rows)
    for (let a = e.checkedUpTo; a < rows; a += chunk)
      tasks.push({
        label: rows <= chunk ? `Check all ${rows} cases` : `Check cases ${a + 1}–${Math.min(rows, a + chunk)}`,
        run: async (s) => {
          const r = await send(wallet, { address: config.race, abi: recordRaceAbi, functionName: 'verifyChunk', args: [BigInt(race.id), BigInt(st.entry!), chunk], gas: config.verifyGasTarget + 5_000_000n }, s)
          if (parseEventLogs({ abi: recordRaceAbi, eventName: 'Invalid', logs: r.logs }).length) throw new Error('A case gave the wrong answer, so this entry failed.')
          if (parseEventLogs({ abi: recordRaceAbi, eventName: 'Stale', logs: r.logs }).length) throw new Error('Someone set a smaller record first, so this entry earns nothing. Start over to beat the new record.')
        },
      })
    const done = await tx.run('Claiming the record', tasks, { title: 'New record', body: 'Your circuit passed every case and the reward for the gates you saved has been paid.' })
    if (done) reset()
    onChange()
  }

  if (race.solved) return null
  const reserved = saved.entry !== undefined
  const opens = (saved.committedAt ?? 0) + race.minAge
  const amt = quote !== undefined ? formatAmount(quote, race.token) : undefined

  return (
    <Card>
      <div className="stack gap-5" id="solve">
        <div className="cluster between">
          <h2 className="t-h3">Beat the record</h2>
          {reserved && <Button variant="ghost" size="sm" onClick={reset}>Start over</Button>}
        </div>
        {!reserved ? (
          <>
            <div className="var-chips">
              <span className="t-caption">Inputs:</span>
              {names.inputs.map((n) => <code key={n} className="chip">{n}</code>)}
              <span className="t-caption">Answers:</span>
              {names.outputs.map((n) => <code key={n} className="chip chip--accent">{n}</code>)}
            </div>
            <Field label="Your circuit" hint={<>Rules with <strong>and</strong>, <strong>or</strong>, <strong>xor</strong>, <strong>not</strong>, a gate list, or netlist hex. Tested as you type; nothing is sent.</>} htmlFor="race-answer">
              <textarea id="race-answer" className="ds-textarea ds-textarea--code" rows={8} spellCheck={false} value={saved.src} onChange={(e) => persist({ src: e.target.value })} placeholder={names.outputs.map((o) => `${o} = …`).join('\n')} />
            </Field>
            {!check ? (
              <Callout tone="info">Write a circuit under {race.record} gates that passes all {rows} cases.</Callout>
            ) : check.error ? (
              <Callout tone="danger" title="This doesn’t work yet">{check.error}</Callout>
            ) : check.bad !== -1 ? (
              <Callout tone="danger">Case {check.bad! + 1} of {rows} is wrong.</Callout>
            ) : !ok ? (
              <Callout tone="warning">Correct, but {check.gates} gates doesn’t beat the record of {race.record}.</Callout>
            ) : (
              <Callout tone="success" title={`Correct with ${check.gates} gates`}>
                Saves {race.record - check.gates!} gates{amt && <>. Pays <strong>{amt.n} {amt.symbol}</strong> at the current record</>}.
              </Callout>
            )}
            <Button size="lg" block disabled={!!account && !ok} onClick={() => reserve()}>
              {account ? 'Seal this circuit' : 'Connect wallet to compete'}
            </Button>
          </>
        ) : (
          <>
            <Callout tone="info" title={now < opens ? `Publish in ${duration(opens - now)}` : 'Ready to publish'}>
              Your circuit is sealed. Once you publish it becomes public, so finish every step promptly: you have a {duration(race.minAge)} head start on anyone copying it.
            </Callout>
            <Button size="lg" block disabled={now < opens} onClick={publish}>Publish, reveal and get paid</Button>
          </>
        )}
      </div>
    </Card>
  )
}
