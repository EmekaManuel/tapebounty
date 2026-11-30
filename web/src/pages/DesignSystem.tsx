import { useState } from 'react'
import { KeyRound, Plus, Send, Inbox } from 'lucide-react'
import {
  Badge, Bit, Button, Callout, Card, Choice, Dialog, Disclosure, EmptyState, Field, PageHeader, Progress, Segmented, Skeleton, Stat, Step, Stepper, Steps, Term,
} from '../design'
import { useT } from '../i18n/context'

const COLORS = [
  ['--color-bg', 'Background'],
  ['--color-surface', 'Surface'],
  ['--color-surface-sunken', 'Sunken'],
  ['--color-border', 'Border'],
  ['--color-text', 'Text'],
  ['--color-text-muted', 'Text muted'],
  ['--color-text-subtle', 'Text subtle'],
  ['--color-accent', 'Accent'],
  ['--color-accent-soft', 'Accent soft'],
  ['--color-success', 'Success'],
  ['--color-danger', 'Danger'],
  ['--color-warning', 'Warning'],
  ['--color-info', 'Info'],
]

const SPACE = [1, 2, 3, 4, 6, 8, 12, 16]

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="section">
      <div className="stack gap-2" style={{ marginBottom: 'var(--space-6)' }}>
        <h2 className="t-h2">{title}</h2>
        {description && <p className="t-muted" style={{ maxWidth: 640 }}>{description}</p>}
      </div>
      {children}
    </section>
  )
}

export function DesignSystem() {
  const t = useT()
  const d = t.designSystem
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a')
  const [choice, setChoice] = useState(0)
  const [dialog, setDialog] = useState(false)
  const [bit, setBit] = useState(true)

  return (
    <div className="container">
      <PageHeader
        eyebrow={d.title}
        title={d.title}
        description={d.description}
      />

      <Section title={d.principles.title}>
        <div className="grid-3">
          {d.principles.items.map((it) => (
            <Card key={it.title}><div className="stack gap-2"><strong>{it.title}</strong><p className="t-small t-muted">{it.body}</p></div></Card>
          ))}
        </div>
      </Section>

      <Section title={d.color.title} description={d.color.description}>
        <div className="ds-grid">
          {COLORS.map(([v, l]) => (
            <div key={v} className="swatch">
              <div className="swatch__chip" style={{ background: `var(${v})` }} />
              <strong>{l}</strong>
              <code className="t-subtle">{v}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title={d.typography.title} description={d.typography.description}>
        <Card>
          {d.typography.rows.map(([cls, name, use]) => (
            <div key={cls} className="spec-row">
              <code className="t-caption">.{cls}</code>
              <div className="stack gap-1">
                <span className={cls}>{name}</span>
                <span className="t-caption">{use}</span>
              </div>
            </div>
          ))}
        </Card>
      </Section>

      <Section title={d.spacing.title} description={d.spacing.description}>
        <div className="grid-2">
          <Card>
            <div className="stack gap-3">
              {SPACE.map((s) => (
                <div key={s} className="cluster gap-4">
                  <code className="t-caption" style={{ width: 80 }}>--space-{s}</code>
                  <div style={{ height: 12, width: `var(--space-${s})`, background: 'var(--color-accent)', borderRadius: 3 }} />
                </div>
              ))}
            </div>
          </Card>
          <div className="stack gap-4">
            <div className="cluster gap-4">
              {['sm', 'md', 'lg', 'xl'].map((r) => (
                <div key={r} className="stack gap-2" style={{ alignItems: 'center' }}>
                  <div style={{ width: 64, height: 64, background: 'var(--color-surface)', border: '1px solid var(--color-border-strong)', borderRadius: `var(--radius-${r})` }} />
                  <code className="t-caption">radius-{r}</code>
                </div>
              ))}
            </div>
            <div className="cluster gap-4">
              {['sm', 'md', 'lg'].map((e) => (
                <div key={e} className="stack gap-2" style={{ alignItems: 'center' }}>
                  <div style={{ width: 64, height: 64, background: 'var(--color-surface)', borderRadius: 'var(--radius-md)', boxShadow: `var(--shadow-${e})` }} />
                  <code className="t-caption">shadow-{e}</code>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section title={d.buttons.title} description={d.buttons.description}>
        <Card>
          <div className="stack gap-4">
            <div className="cluster gap-3">
              <Button icon={<Plus size={16} />}>{d.buttons.primary}</Button>
              <Button variant="secondary">{d.buttons.secondary}</Button>
              <Button variant="ghost">{d.buttons.ghost}</Button>
              <Button variant="danger">{d.buttons.danger}</Button>
              <Button loading>{d.buttons.loading}</Button>
              <Button disabled>{d.buttons.disabled}</Button>
            </div>
            <div className="cluster gap-3">
              <Button size="sm">{d.buttons.small}</Button>
              <Button>{d.buttons.medium}</Button>
              <Button size="lg" icon={<Send size={16} />}>{d.buttons.large}</Button>
            </div>
          </div>
        </Card>
      </Section>

      <Section title={d.status.title}>
        <div className="stack gap-4">
          <div className="cluster gap-2">
            <Badge dot tone="success">{d.status.open}</Badge>
            <Badge tone="warning">{d.status.checking(40)}</Badge>
            <Badge tone="danger">{d.status.failed}</Badge>
            <Badge tone="info">{d.status.info}</Badge>
            <Badge>{d.status.sealed}</Badge>
            <Badge tone="success" solid>{d.status.winner}</Badge>
          </div>
          <div className="grid-2">
            <Callout title={d.status.neutral}>General information.</Callout>
            <Callout tone="info" title={d.status.info}>{d.status.calloutInfo}</Callout>
            <Callout tone="success" title="Success">{d.status.calloutSuccess}</Callout>
            <Callout tone="warning" title="Warning">{d.status.calloutWarning}</Callout>
            <Callout tone="danger" title="Error">{d.status.calloutError}</Callout>
          </div>
          <Card>
            <div className="grid-2">
              <Progress value={40} max={64} label={d.status.checkingCases} />
              <div className="cluster gap-6">
                <Stat label={d.status.reward} value="0.05 OKB" hint="Held in escrow" />
                <Stat label={d.status.answers} value="3" />
              </div>
            </div>
          </Card>
        </div>
      </Section>

      <Section title={d.forms.title}>
        <div className="grid-2">
          <Card>
            <div className="stack gap-5">
              <Field label={t.post.step0.nameLabel} hint={d.forms.nameHint}>
                <input className="ds-input" placeholder={d.forms.namePlaceholder} />
              </Field>
              <Field label={t.post.step3.rewardLabel} error={d.forms.rewardError}>
                <input className="ds-input" aria-invalid="true" defaultValue="0" />
              </Field>
              <Field label={d.forms.notes} optional>
                <textarea className="ds-textarea" rows={3} />
              </Field>
            </div>
          </Card>
          <Card>
            <div className="stack gap-5">
              <Segmented value={seg} onChange={setSeg} options={[{ value: 'a', label: d.forms.fillTable }, { value: 'b', label: d.forms.writeRule }, { value: 'c', label: d.forms.code }]} />
              <div className="stack gap-2" role="radiogroup">
                <Choice checked={choice === 0} onSelect={() => setChoice(0)} icon={<KeyRound size={20} />} title={d.forms.winFirstTitle} description={d.forms.winFirstDesc} />
                <Choice checked={choice === 1} onSelect={() => setChoice(1)} title={d.forms.winSmallestTitle} description={d.forms.winSmallestDesc} />
              </div>
              <div className="cluster gap-2">
                <Bit on={bit} onToggle={() => setBit(!bit)} /> <Bit on={false} /> <span className="t-caption">{d.forms.bitCaption}</span>
              </div>
            </div>
          </Card>
        </div>
      </Section>

      <Section title={d.progress.title} description={d.progress.description}>
        <div className="grid-2">
          <Card><Stepper steps={t.post.steps} current={2} /></Card>
          <Card>
            <Steps>
              <Step n={1} state="done" title={t.solve.steps.reserve} tech="commit" />
              <Step n={2} state="current" title={t.solve.steps.publish} tech="tape out">{d.progress.confirmWallet}</Step>
              <Step n={3} state="upcoming" title={t.solve.steps.reveal} />
              <Step n={4} state="error" title={t.solve.steps.check}>Case 5 failed.</Step>
            </Steps>
          </Card>
        </div>
      </Section>

      <Section title={d.overlays.title}>
        <div className="grid-2">
          <Card>
            <div className="stack gap-4">
              <div><Button variant="secondary" onClick={() => setDialog(true)}>{d.overlays.openDialog}</Button></div>
              <p className="t-small">{d.overlays.glossaryHint} <Term k="tapeout" /> · <Term k="escrow" /> · <Term k="gate" /></p>
              <div>
                <Disclosure summary={d.overlays.faq1}>{d.overlays.faq1a}</Disclosure>
                <Disclosure summary={d.overlays.faq2}>{d.overlays.faq2a}</Disclosure>
              </div>
              <div className="stack gap-2"><Skeleton h={20} w="50%" /><Skeleton h={14} /><Skeleton h={14} w="70%" /></div>
            </div>
          </Card>
          <EmptyState icon={<Inbox size={22} />} title={d.overlays.emptyTitle} action={<Button size="sm">{d.overlays.postFirst}</Button>}>
            {d.overlays.emptyBody}
          </EmptyState>
        </div>
        <Dialog open={dialog} title={d.overlays.dialogTitle} onClose={() => setDialog(false)} footer={<Button onClick={() => setDialog(false)}>{t.txflow.done}</Button>}>
          <ol className="ds-tasks">
            <li className="ds-task ds-task--done"><span className="ds-task__icon">✓</span><span className="ds-task__title">{t.solve.steps.reserve}</span></li>
            <li className="ds-task ds-task--active"><span className="ds-task__icon"><span className="ds-spinner" /></span><div className="stack"><span className="ds-task__title">{t.solve.steps.publish}</span><span className="ds-task__hint">{t.txflow.confirmInWallet}</span></div></li>
            <li className="ds-task ds-task--pending"><span className="ds-task__icon">3</span><span className="ds-task__title">{t.solve.steps.reveal}</span></li>
          </ol>
        </Dialog>
      </Section>
    </div>
  )
}
