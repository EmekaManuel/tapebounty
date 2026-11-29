import { useEffect, useState } from 'react'
import { ArrowRight, Inbox, Plus } from 'lucide-react'
import { Button, Callout, Card, EmptyState, Segmented, Skeleton } from '../design'
import { fetchBounties, type Bounty } from '../lib/board'
import { errorMessage } from '../lib/tx'
import { BountyCard } from '../components/BountyCard'
import { useNow } from '../components/ui'

type Filter = 'open' | 'done' | 'all'

export function Home() {
  const [bounties, setBounties] = useState<Bounty[]>()
  const [err, setErr] = useState<string>()
  const [filter, setFilter] = useState<Filter>('open')
  const now = useNow(10_000)

  useEffect(() => {
    fetchBounties().then(setBounties).catch((e) => setErr(errorMessage(e)))
  }, [])

  const isOpen = (b: Bounty) => !b.settled && now <= b.deadline + 2 * b.revealWindow
  const shown = bounties?.filter((b) => (filter === 'all' ? true : filter === 'open' ? isOpen(b) : !isOpen(b)))
  const openCount = bounties?.filter(isOpen).length ?? 0

  return (
    <div className="container">
      <section className="hero">
        <span className="t-label">Bounties for on-chain logic</span>
        <h1 className="t-display">
          Get the logic you need, <span className="t-accent">and pay only if it works.</span>
        </h1>
        <p className="t-lead">
          Describe a rule your app needs. Designers compete to build it as a TapeOut circuit, and a smart contract checks every
          possible input before anyone gets paid.
        </p>
        <div className="hero__actions">
          <Button size="lg" to="/post" icon={<Plus size={18} />}>
            Post a bounty
          </Button>
          <Button size="lg" variant="secondary" to="/how">
            How it works
          </Button>
        </div>
      </section>

      <Card variant="sunken">
        <div className="flow-strip">
          {[
            ['Describe the rule', 'Say what should happen for each yes/no situation. No coding needed.'],
            ['Designers compete', 'Anyone can submit a circuit. Answers stay sealed so nobody can copy them.'],
            ['Pay only for a match', 'The contract tests every case. Your reward is refunded if nobody succeeds.'],
          ].map(([t, d], i) => (
            <div key={t} className="flow-strip__item">
              <span className="flow-strip__num">{i + 1}</span>
              <div className="stack gap-1">
                <strong className="t-small">{t}</strong>
                <span className="t-small t-muted">{d}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <section className="section" aria-labelledby="bounties-title">
        <div className="section-title">
          <div className="stack gap-1">
            <h2 className="t-h3" id="bounties-title">Bounties</h2>
            <span className="t-small t-muted">{bounties ? `${openCount} open right now` : 'Loading from X Layer…'}</span>
          </div>
          <Segmented<Filter>
            label="Filter bounties"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'open', label: 'Open' },
              { value: 'done', label: 'Finished' },
              { value: 'all', label: 'All' },
            ]}
          />
        </div>

        {err && <Callout tone="danger" title="Couldn’t load bounties">{err}</Callout>}

        {!bounties && !err && (
          <div className="grid-cards">
            {[0, 1, 2].map((i) => (
              <Card key={i}>
                <div className="stack gap-3">
                  <Skeleton w={80} h={22} />
                  <Skeleton h={22} w="70%" />
                  <Skeleton h={14} />
                  <Skeleton h={14} w="60%" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {shown && shown.length === 0 && (
          <EmptyState
            icon={<Inbox size={22} />}
            title={filter === 'open' ? 'No open bounties right now' : 'Nothing here yet'}
            action={
              <Button to="/post" iconRight={<ArrowRight size={16} />}>
                Post the first one
              </Button>
            }
          >
            Bounties appear here as soon as someone posts one.
          </EmptyState>
        )}

        {shown && shown.length > 0 && (
          <div className="grid-cards">
            {shown.map((b) => (
              <BountyCard key={b.id} b={b} now={now} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
