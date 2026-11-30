import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Button, Callout, EmptyState, Skeleton } from '../design'
import { fetchBounties, statusOf, type Bounty } from '../lib/board'
import { fetchRaces, type Race } from '../lib/race'
import { errorMessage } from '../lib/tx'
import { Specimen } from '../components/Specimen'
import { formatAmount, relative, useNow } from '../components/ui'

type Filter = 'open' | 'done' | 'all'

export function Home() {
  const [bounties, setBounties] = useState<Bounty[]>()
  const [races, setRaces] = useState<Race[]>([])
  const [err, setErr] = useState<string>()
  const [filter, setFilter] = useState<Filter>('open')
  const now = useNow(10_000)

  useEffect(() => {
    Promise.all([fetchBounties(), fetchRaces()])
      .then(([b, r]) => {
        setRaces(r)
        setBounties(b)
      })
      .catch((e) => setErr(errorMessage(e)))
  }, [])

  const isOpen = (b: Bounty) => !b.settled && now <= b.deadline + 2 * b.revealWindow
  const openRaces = races.filter((r) => !r.solved)
  const shownRaces = filter === 'all' ? races : races.filter((r) => r.solved === (filter === 'done'))
  const counts = { open: (bounties?.filter(isOpen).length ?? 0) + openRaces.length, done: (bounties?.filter((b) => !isOpen(b)).length ?? 0) + races.length - openRaces.length, all: (bounties?.length ?? 0) + races.length }
  const shown = bounties?.filter((b) => (filter === 'all' ? true : filter === 'open' ? isOpen(b) : !isOpen(b)))

  return (
    <>
      <section className="container home-hero">
        <div className="home-hero__copy">
          <h1 className="t-display">
            Commission on‑chain logic. <em>Pay only when it’s proven.</em>
          </h1>
          <p className="t-lead">
            Post a rule and lock a reward. Designers compete to build it as a TapeOut circuit on X Layer, and a contract checks
            every possible input before anyone is paid.
          </p>
          <div className="cluster gap-3">
            <Button size="lg" to="/post">
              Post a bounty
            </Button>
            <Button size="lg" variant="ghost" to="/how" iconRight={<ArrowRight size={16} />}>
              How it works
            </Button>
          </div>
        </div>
        <Specimen />
      </section>

      <section className="container home-points">
        {[
          ['Every case is checked', 'The contract runs each answer through TapeOut on every possible input. One wrong case and it fails. No judges.'],
          ['The reward is held by code', 'Your reward sits in escrow from the moment you post. It goes to the winner, or back to you.'],
          ['Copies don’t win', 'Solvers seal their answer before publishing it, so the first person to solve it is the one who gets paid.'],
        ].map(([t, d]) => (
          <div key={t} className="home-point">
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </section>

      <section className="container home-list" aria-labelledby="bounties-title">
        <div className="home-list__head">
          <h2 className="t-h2" id="bounties-title">Bounties</h2>
          <div className="tabs" role="tablist" aria-label="Filter bounties">
            {(
              [
                ['open', 'Open'],
                ['done', 'Finished'],
                ['all', 'All'],
              ] as const
            ).map(([v, l]) => (
              <button key={v} role="tab" aria-selected={filter === v} className="tab" onClick={() => setFilter(v)}>
                {l} <span className="tab__count">{bounties ? counts[v] : '·'}</span>
              </button>
            ))}
          </div>
        </div>

        {err && <Callout tone="danger" title="Couldn’t load bounties">{err}</Callout>}

        <div className="btable" role="table" aria-label="Bounties">
          <div className="btable__row btable__row--head" role="row">
            <span role="columnheader">Bounty</span>
            <span role="columnheader">Cases</span>
            <span role="columnheader">Answers</span>
            <span role="columnheader">Status</span>
            <span role="columnheader" className="btable__num">Reward</span>
          </div>

          {!bounties &&
            !err &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="btable__row" role="row">
                <span className="stack gap-2"><Skeleton h={16} w="55%" /><Skeleton h={12} w="80%" /></span>
                <Skeleton h={14} w={40} />
                <Skeleton h={14} w={24} />
                <Skeleton h={14} w={70} />
                <Skeleton h={14} w={64} />
              </div>
            ))}

          {shown && shownRaces.map((r) => {
            const amt = formatAmount(r.solved ? r.reward : r.reward - r.paidOut, r.token)
            return (
              <Link key={`r${r.id}`} to={`/race/${r.id}`} className="btable__row btable__row--link" role="row">
                <span className="btable__title"><strong>{r.meta.title}</strong><span>{r.meta.description}</span></span>
                <span className="btable__mono">{(1 << r.nIn).toLocaleString()}</span>
                <span className="btable__mono">race</span>
                <span className="btable__status">
                  <i className={`dot dot--${r.solved ? 'neutral' : 'warning'}`} />
                  {r.solved ? 'Solved' : `Record ${r.record}`}
                  {!r.solved && <em>· target {r.target}</em>}
                </span>
                <span className="btable__num">{amt.n} <small>{amt.symbol}</small><ArrowUpRight size={14} className="btable__go" /></span>
              </Link>
            )
          })}

          {shown?.map((b) => {
            const st = statusOf(b, now, b.deadline + 2 * b.revealWindow)
            const amt = formatAmount(b.reward, b.token)
            return (
              <Link key={b.id} to={`/bounty/${b.id}`} className="btable__row btable__row--link" role="row">
                <span className="btable__title">
                  <strong>{b.meta.title}</strong>
                  <span>{b.meta.description}</span>
                </span>
                <span className="btable__mono" data-label="Cases">{(1 << b.nIn).toLocaleString()}</span>
                <span className="btable__mono" data-label="Answers">{b.commitCount}</span>
                <span className="btable__status" data-label="Status">
                  <i className={`dot dot--${st.tone}`} />
                  {st.label}
                  {!b.settled && !(b.win === 0 && b.best) && now <= b.deadline && <em>· {relative(b.deadline - now).replace('in ', '')} left</em>}
                </span>
                <span className="btable__num">
                  {amt.n} <small>{amt.symbol}</small>
                  <ArrowUpRight size={14} className="btable__go" />
                </span>
              </Link>
            )
          })}
        </div>

        {shown && shown.length + shownRaces.length === 0 && (
          <EmptyState
            icon={<ArrowUpRight size={20} />}
            title={filter === 'open' ? 'No open bounties right now' : 'Nothing here yet'}
            action={<Button to="/post">Post a bounty</Button>}
          >
            Bounties appear here as soon as someone posts one.
          </EmptyState>
        )}
      </section>
    </>
  )
}
