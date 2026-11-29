import { useState } from 'react'
import { KeyRound, Plus, Send, Inbox } from 'lucide-react'
import {
  Badge, Bit, Button, Callout, Card, Choice, Dialog, Disclosure, EmptyState, Field, PageHeader, Progress, Segmented, Skeleton, Stat, Step, Stepper, Steps, Term,
} from '../design'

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

const TYPE = [
  ['t-display', 'Display', 'Hero headlines, once per page'],
  ['t-h1', 'Heading 1', 'Page titles'],
  ['t-h2', 'Heading 2', 'Section titles'],
  ['t-h3', 'Heading 3', 'Card titles'],
  ['t-h4', 'Heading 4', 'Sub-sections'],
  ['t-lead', 'Lead paragraph', 'Intro text under a title'],
  ['t-body', 'Body text', 'Default reading text'],
  ['t-small', 'Small text', 'Secondary information'],
  ['t-caption', 'Caption', 'Metadata and hints'],
  ['t-label', 'Label', 'Eyebrows and group labels'],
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
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a')
  const [choice, setChoice] = useState(0)
  const [dialog, setDialog] = useState(false)
  const [bit, setBit] = useState(true)

  return (
    <div className="container">
      <PageHeader
        eyebrow="Design system"
        title="TapeBounty design system"
        description="Tokens, type and components that every screen is built from. One accent color, generous spacing, plain language. Light and dark themes follow the operating system."
      />

      <Section title="Principles">
        <div className="grid-3">
          {[
            ['Plain words first', 'Say “Reserve your spot”, not “commit”. Technical terms appear only as small print or in tooltips.'],
            ['One thing at a time', 'Each screen has one primary action. Long tasks are broken into numbered steps with visible progress.'],
            ['Show the cost and the outcome', 'Before any wallet prompt, show what it costs and what will happen. After it, say what changed.'],
          ].map(([t, d]) => (
            <Card key={t}><div className="stack gap-2"><strong>{t}</strong><p className="t-small t-muted">{d}</p></div></Card>
          ))}
        </div>
      </Section>

      <Section title="Color" description="Neutrals carry the interface. The single green accent marks primary actions, success and money. Feedback colors are only used for status.">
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

      <Section title="Typography" description="System sans-serif for interface text, monospace only for code and addresses. Tight tracking on headings.">
        <Card>
          {TYPE.map(([cls, name, use]) => (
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

      <Section title="Spacing, radius, elevation" description="A 4px grid. Cards use 24px padding; sections are 64px apart.">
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

      <Section title="Buttons" description="One primary button per view. Secondary for alternatives, ghost for low-emphasis actions.">
        <Card>
          <div className="stack gap-4">
            <div className="cluster gap-3">
              <Button icon={<Plus size={16} />}>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger">Danger</Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="cluster gap-3">
              <Button size="sm">Small</Button>
              <Button>Medium</Button>
              <Button size="lg" icon={<Send size={16} />}>Large</Button>
            </div>
          </div>
        </Card>
      </Section>

      <Section title="Status and feedback">
        <div className="stack gap-4">
          <div className="cluster gap-2">
            <Badge dot tone="success">Open</Badge>
            <Badge tone="warning">Checking 40%</Badge>
            <Badge tone="danger">Failed</Badge>
            <Badge tone="info">Info</Badge>
            <Badge>Sealed</Badge>
            <Badge tone="success" solid>Winner</Badge>
          </div>
          <div className="grid-2">
            <Callout title="Neutral">General information.</Callout>
            <Callout tone="info" title="Info">Helpful context about what happens next.</Callout>
            <Callout tone="success" title="Success">Your answer passed all 64 cases.</Callout>
            <Callout tone="warning" title="Warning">Reveals open after the deadline.</Callout>
            <Callout tone="danger" title="Error">Case 5 of 8 is wrong.</Callout>
          </div>
          <Card>
            <div className="grid-2">
              <Progress value={40} max={64} label="Checking cases" />
              <div className="cluster gap-6">
                <Stat label="Reward" value="0.05 OKB" hint="Held in escrow" />
                <Stat label="Answers" value="3" />
              </div>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Forms">
        <div className="grid-2">
          <Card>
            <div className="stack gap-5">
              <Field label="Name" hint="A short title solvers will see.">
                <input className="ds-input" placeholder="e.g. Members-only access rule" />
              </Field>
              <Field label="Reward" error="Enter a reward greater than zero.">
                <input className="ds-input" aria-invalid="true" defaultValue="0" />
              </Field>
              <Field label="Notes" optional>
                <textarea className="ds-textarea" rows={3} />
              </Field>
            </div>
          </Card>
          <Card>
            <div className="stack gap-5">
              <Segmented value={seg} onChange={setSeg} options={[{ value: 'a', label: 'Fill in a table' }, { value: 'b', label: 'Write a rule' }, { value: 'c', label: 'Code' }]} />
              <div className="stack gap-2" role="radiogroup">
                <Choice checked={choice === 0} onSelect={() => setChoice(0)} icon={<KeyRound size={20} />} title="The first working answer" description="Pays out as soon as a circuit passes." />
                <Choice checked={choice === 1} onSelect={() => setChoice(1)} title="The smallest working answer" description="Sealed until the deadline." />
              </div>
              <div className="cluster gap-2">
                <Bit on={bit} onToggle={() => setBit(!bit)} /> <Bit on={false} /> <span className="t-caption">Yes/No cell (click the first)</span>
              </div>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Progress patterns" description="A horizontal stepper for wizards, vertical steps for long multi-transaction tasks.">
        <div className="grid-2">
          <Card><Stepper steps={['Describe', 'Inputs', 'Answers', 'Reward', 'Review']} current={2} /></Card>
          <Card>
            <Steps>
              <Step n={1} state="done" title="Reserve your spot" tech="commit" />
              <Step n={2} state="current" title="Publish your circuit" tech="tape out">Confirm in your wallet.</Step>
              <Step n={3} state="upcoming" title="Reveal your answer" />
              <Step n={4} state="error" title="Get checked">Case 5 failed.</Step>
            </Steps>
          </Card>
        </div>
      </Section>

      <Section title="Overlays, disclosure, empty and loading states">
        <div className="grid-2">
          <Card>
            <div className="stack gap-4">
              <div><Button variant="secondary" onClick={() => setDialog(true)}>Open dialog</Button></div>
              <p className="t-small">Glossary terms explain themselves on hover: <Term k="tapeout" /> · <Term k="escrow" /> · <Term k="gate" /></p>
              <div>
                <Disclosure summary="What happens if nobody wins?">The reward goes back to the poster.</Disclosure>
                <Disclosure summary="Can I cancel?">Yes, before anyone reserves an answer.</Disclosure>
              </div>
              <div className="stack gap-2"><Skeleton h={20} w="50%" /><Skeleton h={14} /><Skeleton h={14} w="70%" /></div>
            </div>
          </Card>
          <EmptyState icon={<Inbox size={22} />} title="No open bounties right now" action={<Button size="sm">Post the first one</Button>}>
            Bounties appear here as soon as someone posts one.
          </EmptyState>
        </div>
        <Dialog open={dialog} title="Submitting your answer" onClose={() => setDialog(false)} footer={<Button onClick={() => setDialog(false)}>Done</Button>}>
          <ol className="ds-tasks">
            <li className="ds-task ds-task--done"><span className="ds-task__icon">✓</span><span className="ds-task__title">Reserve your spot</span></li>
            <li className="ds-task ds-task--active"><span className="ds-task__icon"><span className="ds-spinner" /></span><div className="stack"><span className="ds-task__title">Publish your circuit</span><span className="ds-task__hint">Confirm in your wallet…</span></div></li>
            <li className="ds-task ds-task--pending"><span className="ds-task__icon">3</span><span className="ds-task__title">Reveal your answer</span></li>
          </ol>
        </Dialog>
      </Section>
    </div>
  )
}
