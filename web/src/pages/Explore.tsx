import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchBounties, phaseOf, WIN, type Bounty } from '../lib/board'
import { Amount, duration, Notice, Pill, useNow } from '../components/ui'
import { errorMessage } from '../lib/tx'

const PHASE_LABEL = { open: 'Open', revealing: 'Revealing', settling: 'Settling', settled: 'Settled' } as const
const PHASE_TONE = { open: 'good', revealing: 'warn', settling: 'warn', settled: 'neutral' } as const

export function Explore() {
  const [bounties, setBounties] = useState<Bounty[]>()
  const [err, setErr] = useState<string>()
  const [filter, setFilter] = useState<'all' | 'open' | 'settled'>('open')
  const now = useNow(5000)

  useEffect(() => {
    fetchBounties().then(setBounties).catch((e) => setErr(errorMessage(e)))
  }, [])

  const shown = bounties?.filter((b) => {
    const p = phaseOf(b, now)
    return filter === 'all' || (filter === 'open' ? p !== 'settled' : p === 'settled')
  })

  return (
    <div className="page">
      <section className="hero">
        <h1>
          Commission a circuit. <span className="accent">Pay only for logic that's proven correct.</span>
        </h1>
        <p>
          Post a truth table and lock a reward. Designers tape out NAND circuits on TapeOut, and an X Layer contract runs{' '}
          <code>eval()</code> on every input before it releases the money.
        </p>
        <div className="hero-cta">
          <Link className="btn" to="/post">
            Post a bounty
          </Link>
          <a className="btn-ghost" href="#how">
            How it works
          </a>
        </div>
      </section>

      <div className="section-head">
        <h2>Bounties</h2>
        <div className="tabs">
          {(['open', 'settled', 'all'] as const).map((f) => (
            <button key={f} className={filter === f ? 'tab tab-on' : 'tab'} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {err && <Notice tone="bad">Could not load bounties: {err}</Notice>}
      {!bounties && !err && <p className="dim">Loading from X Layer…</p>}
      {shown?.length === 0 && <p className="dim">No bounties here yet.</p>}

      <div className="grid">
        {shown?.map((b) => {
          const p = phaseOf(b, now)
          return (
            <Link key={b.id} to={`/bounty/${b.id}`} className="card">
              <div className="card-top">
                <Pill tone={PHASE_TONE[p]}>{PHASE_LABEL[p]}</Pill>
                <Pill>{WIN[b.win]}</Pill>
              </div>
              <h3>{b.meta.title}</h3>
              <p className="dim clamp">{b.meta.description}</p>
              <div className="card-foot">
                <Amount value={b.reward} token={b.token} />
                <span className="mono dim">
                  {b.nIn}→{b.nOut} · {b.commitCount} solver{b.commitCount === 1 ? '' : 's'}
                </span>
                <span className="dim">{p === 'open' ? `${duration(b.deadline - now)} left` : `#${b.id}`}</span>
              </div>
            </Link>
          )
        })}
      </div>

      <section id="how" className="how">
        <h2>How it works</h2>
        <ol>
          <li>
            <b>Post.</b> Describe the rule as a JS function or a grid. TapeBounty turns it into a truth table, stores it on chain
            and escrows your reward.
          </li>
          <li>
            <b>Commit.</b> A solver locks in a hash of their netlist first, so nobody can copy it once it's public.
          </li>
          <li>
            <b>Tape out and reveal.</b> The solver tapes the circuit out on TapeOut and reveals its ID. The contract checks that it
            matches the commit.
          </li>
          <li>
            <b>Verify.</b> The contract runs TapeOut <code>eval()</code> on every row of the table. A single wrong row disqualifies
            the submission.
          </li>
          <li>
            <b>Paid.</b> The winner (first valid, or fewest gates) gets the reward minus 5%. If nobody passes, the requester gets a
            refund.
          </li>
        </ol>
      </section>
    </div>
  )
}
