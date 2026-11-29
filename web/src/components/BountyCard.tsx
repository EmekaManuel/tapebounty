import { ArrowRight, Clock, Users } from 'lucide-react'
import { Badge, Card } from '../design'
import { namesOf, statusOf, WIN_SHORT, type Bounty } from '../lib/board'
import { Amount, relative } from './ui'

export function BountyCard({ b, now }: { b: Bounty; now: number }) {
  const status = statusOf(b, now, b.deadline + 2 * b.revealWindow)
  const { inputLabels } = namesOf(b)
  return (
    <Card to={`/bounty/${b.id}`} className="bounty-card">
      <div className="stack gap-4" style={{ height: '100%' }}>
        <div className="cluster between gap-2">
          <Badge tone={status.tone === 'neutral' ? 'neutral' : status.tone} dot>
            {status.label}
          </Badge>
          <span className="t-caption">{WIN_SHORT[b.win]}</span>
        </div>
        <div className="stack gap-2">
          <h3 className="ds-card__title">{b.meta.title}</h3>
          <p className="t-small t-muted clamp-2">{b.meta.description}</p>
        </div>
        <div className="cluster gap-2 t-caption">
          {inputLabels.slice(0, 4).map((l, i) => (
            <span key={i} className="chip">{l}</span>
          ))}
          {inputLabels.length > 4 && <span className="chip">+{inputLabels.length - 4}</span>}
        </div>
        <div className="cluster between gap-3 bounty-card__foot">
          <Amount value={b.reward} token={b.token} />
          <span className="cluster gap-3 t-caption">
            <span className="cluster gap-1">
              <Users size={13} /> {b.commitCount}
            </span>
            {!b.settled && now <= b.deadline && (
              <span className="cluster gap-1">
                <Clock size={13} /> {relative(b.deadline - now).replace('in ', '')} left
              </span>
            )}
            <ArrowRight size={14} className="bounty-card__arrow" />
          </span>
        </div>
      </div>
    </Card>
  )
}
