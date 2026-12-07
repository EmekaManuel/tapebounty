import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { Button, Callout, EmptyState, Skeleton } from '../design'
import { fetchBounties, statusOf, type Bounty } from '../lib/board'
import { fetchRaces, type Race } from '../lib/race'
import { errorMessage } from '../lib/tx'
import { Specimen } from '../components/Specimen'
import { duration, formatAmount, useNow } from '../components/ui'
import { useT } from '../i18n/context'

type Filter = 'open' | 'done' | 'all'

// Bounties posted for/with a real partner project get top billing on the board.
const PARTNER_TITLE_PREFIXES = ['Agent Intents:', 'Cada Caso:']
const isPartnerBounty = (title: string) => PARTNER_TITLE_PREFIXES.some((p) => title.startsWith(p))

export function Home() {
  const t = useT()
  const h = t.home
  const [bounties, setBounties] = useState<Bounty[]>()
  const [races, setRaces] = useState<Race[]>([])
  const [err, setErr] = useState<string>()
  const [filter, setFilter] = useState<Filter>('all')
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
  const shown = bounties
    ?.filter((b) => (filter === 'all' ? true : filter === 'open' ? isOpen(b) : !isOpen(b)))
    .slice()
    .sort((a, b) => Number(isPartnerBounty(b.meta.title)) - Number(isPartnerBounty(a.meta.title)))

  return (
    <>
      <section className="container home-hero">
        <div className="home-hero__copy">
          <h1 className="t-display">{h.heroTitle}</h1>
          <p className="t-lead">{h.heroLead}</p>
          <div className="cluster gap-3">
            <Button size="lg" to="/post">
              {t.nav.post}
            </Button>
            <Button size="lg" variant="ghost" to="/how" iconRight={<ArrowRight size={16} />}>
              {t.nav.how}
            </Button>
          </div>
        </div>
        <Specimen />
      </section>

      <section className="container home-points">
        {h.points.map((p) => (
          <div key={p.title} className="home-point">
            <h3>{p.title}</h3>
            <p>{p.body}</p>
          </div>
        ))}
      </section>

      <section className="container home-list" aria-labelledby="bounties-title">
        <div className="home-list__head">
          <h2 className="t-h2" id="bounties-title">{h.bountiesTitle}</h2>
          <div className="tabs" role="tablist" aria-label={h.bountiesTitle}>
            {(
              [
                ['open', h.filterOpen],
                ['done', h.filterDone],
                ['all', h.filterAll],
              ] as const
            ).map(([v, l]) => (
              <button key={v} role="tab" aria-selected={filter === v} className="tab" onClick={() => setFilter(v)}>
                {l} <span className="tab__count">{bounties ? counts[v] : '·'}</span>
              </button>
            ))}
          </div>
        </div>

        {err && <Callout tone="danger" title={h.loadError}>{err}</Callout>}

        <div className="btable" role="table" aria-label={h.bountiesTitle}>
          <div className="btable__row btable__row--head" role="row">
            <span role="columnheader">{h.colBounty}</span>
            <span role="columnheader">{h.colCases}</span>
            <span role="columnheader">{h.colAnswers}</span>
            <span role="columnheader">{h.colStatus}</span>
            <span role="columnheader" className="btable__num">{h.colReward}</span>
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
                <span className="btable__mono">{h.raceLabel}</span>
                <span className="btable__status">
                  <i className={`dot dot--${r.solved ? 'neutral' : 'warning'}`} />
                  {r.solved ? h.raceSolved : h.raceRecord(r.record)}
                  {!r.solved && <em>· {h.raceTarget(r.target)}</em>}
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
                <span className="btable__mono" data-label={h.colCases}>{(1 << b.nIn).toLocaleString()}</span>
                <span className="btable__mono" data-label={h.colAnswers}>{b.commitCount}</span>
                <span className="btable__status" data-label={h.colStatus}>
                  <i className={`dot dot--${st.tone}`} />
                  {st.label}
                  {!b.settled && !(b.win === 0 && b.best) && now <= b.deadline && <em>· {h.daysLeftShort(duration(b.deadline - now))}</em>}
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
            title={filter === 'open' ? h.emptyTitleOpen : h.emptyTitleOther}
            action={<Button to="/post">{t.nav.post}</Button>}
          >
            {h.emptyBody}
          </EmptyState>
        )}
      </section>
    </>
  )
}
