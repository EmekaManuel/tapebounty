import { ClipboardList, Code2, Coins, EyeOff, Lock, Plus, RotateCcw, ShieldCheck } from 'lucide-react'
import { Button, Card, Disclosure, Step, Steps } from '../design'
import { tableFromFunction } from '../lib/table'
import { AnswerTable } from '../components/AnswerTable'
import { useT } from '../i18n/context'

const EXAMPLE = tableFromFunction('member && (paid || invited)', 3, 1, ['member', 'paid', 'invited'])

const FAIR_ICONS = [Lock, EyeOff, ShieldCheck, RotateCcw]

export function HowItWorks() {
  const t = useT()
  const hw = t.howItWorks
  return (
    <div className="container">
      <section className="how-hero">
        <span className="t-label">{hw.pageLabel}</span>
        <h1 className="t-display">{hw.title}</h1>
        <p className="t-lead">{hw.lead}</p>
        <nav className="toc" aria-label={hw.pageLabel}>
          {hw.toc.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              onClick={(e) => {
                e.preventDefault()
                document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              {label}
            </a>
          ))}
        </nav>
      </section>

      <section className="grid-2" style={{ scrollMarginTop: 96 }}>
        <Card>
          <div className="role-card" id="posters" style={{ scrollMarginTop: 96 }}>
            <div className="stack gap-3">
              <span className="role-card__icon"><ClipboardList size={22} /></span>
              <h2 className="t-h3">{hw.posters.title}</h2>
              <p className="t-muted">{hw.posters.lead}</p>
            </div>
            <Steps>
              {hw.posters.steps.map((s, i) => (
                <Step key={s.title} n={i + 1} state="upcoming" title={s.title}>
                  {s.body}
                </Step>
              ))}
            </Steps>
            <Button to="/post" icon={<Plus size={16} />}>{hw.posters.cta}</Button>
          </div>
        </Card>

        <Card>
          <div className="role-card" id="solvers" style={{ scrollMarginTop: 96 }}>
            <div className="stack gap-3">
              <span className="role-card__icon"><Code2 size={22} /></span>
              <h2 className="t-h3">{hw.solvers.title}</h2>
              <p className="t-muted">{hw.solvers.lead}</p>
            </div>
            <Steps>
              {hw.solvers.steps.map((s, i) => (
                <Step key={s.title} n={i + 1} state="upcoming" title={s.title}>
                  {s.body}
                </Step>
              ))}
            </Steps>
            <Button to="/" variant="secondary">{hw.solvers.cta}</Button>
          </div>
        </Card>
      </section>

      <section className="section" id="example" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="stack gap-4">
            <span className="t-label">{hw.example.label}</span>
            <h2 className="t-h2">{hw.example.title}</h2>
            <p className="t-muted">{hw.example.p1}</p>
            <p className="t-muted">{hw.example.p2}</p>
            <p className="t-muted">{hw.example.p3}</p>
          </div>
          <Card>
            <AnswerTable table={EXAMPLE} nIn={3} nOut={1} inputLabels={['Member', 'Paid', 'Invited']} outputLabels={['Allow']} />
          </Card>
        </div>
      </section>

      <section className="section" id="fair" style={{ scrollMarginTop: 96 }}>
        <div className="section-title">
          <div className="stack gap-2">
            <span className="t-label">{hw.fair.label}</span>
            <h2 className="t-h2">{hw.fair.title}</h2>
          </div>
        </div>
        <div className="grid-4">
          {hw.fair.cards.map((c, i) => {
            const I = FAIR_ICONS[i]
            return (
              <Card key={c.title}>
                <div className="feature">
                  <I size={22} className="feature__icon" />
                  <strong>{c.title}</strong>
                  <p className="t-small t-muted">{c.body}</p>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="section" id="races" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">{hw.races.label}</span>
            <h2 className="t-h2">{hw.races.title}</h2>
          </div>
          <div className="stack gap-3 t-muted">
            <p>{hw.races.p1}</p>
            <p>{hw.races.p2}</p>
            <p>{hw.races.p3}</p>
          </div>
        </div>
      </section>

      <section className="section" id="costs" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">{hw.costs.label}</span>
            <h2 className="t-h2">{hw.costs.title}</h2>
            <p className="t-muted">{hw.costs.lead}</p>
          </div>
          <Card padded={false}>
            <table className="ds-table cost-table">
              <tbody>
                {hw.costs.rows.map(([a, b]) => (
                  <tr key={a}><td>{a}</td><td>{b}</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </section>

      <section className="section" id="glossary" style={{ scrollMarginTop: 96 }}>
        <div className="section-title">
          <div className="stack gap-2">
            <span className="t-label">{hw.glossaryLabel}</span>
            <h2 className="t-h2">{hw.glossaryTitle}</h2>
          </div>
        </div>
        <Card>
          <dl className="glossary">
            {Object.values(t.glossary).map((g) => (
              <div key={g.term} style={{ display: 'contents' }}>
                <dt>{g.term}</dt>
                <dd>{g.long}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section className="section" id="faq" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">{hw.faqLabel}</span>
            <h2 className="t-h2">{hw.faqTitle}</h2>
          </div>
          <div>
            {hw.faq.map(([q, a]) => (
              <Disclosure key={q} summary={q}>{a}</Disclosure>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <Card variant="sunken">
          <div className="cluster between gap-6">
            <div className="stack gap-2">
              <h2 className="t-h3">{hw.readyTitle}</h2>
              <p className="t-muted">{hw.readyBody}</p>
            </div>
            <div className="cluster gap-3">
              <Button to="/" variant="secondary" icon={<Coins size={16} />}>{hw.readyBrowse}</Button>
              <Button to="/post" icon={<Plus size={16} />}>{hw.readyPost}</Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}
