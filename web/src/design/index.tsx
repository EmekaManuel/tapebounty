/**
 * TapeBounty design system: React primitives.
 * Styles live in tokens.css / base.css / components.css. See DESIGN.md for usage rules.
 */
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Check, CheckCircle2, ChevronDown, Info, X, XCircle } from 'lucide-react'
import { useT } from '../i18n/context'
import type { Dict } from '../i18n/dictionary'

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

// ------------------------------------------------------------------ Button

type ButtonProps = {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  block?: boolean
  loading?: boolean
  icon?: ReactNode
  iconRight?: ReactNode
  to?: string
  href?: string
} & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({ variant = 'primary', size = 'md', block, loading, icon, iconRight, to, href, className, children, disabled, ...rest }: ButtonProps) {
  const cls = cx('ds-btn', `ds-btn--${variant}`, size !== 'md' && `ds-btn--${size}`, block && 'ds-btn--block', className)
  const content = (
    <>
      {loading ? <span className="ds-spinner" aria-hidden /> : icon}
      {children}
      {!loading && iconRight}
    </>
  )
  if (to) return <Link className={cls} to={to}>{content}</Link>
  if (href) return <a className={cls} href={href} target="_blank" rel="noreferrer">{content}</a>
  return (
    <button className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  )
}

export const Spinner = () => <span className="ds-spinner" role="status" aria-label="Loading" />

// ------------------------------------------------------------------ Card

export function Card({ children, className, variant, padded = true, to }: { children: ReactNode; className?: string; variant?: 'sunken'; padded?: boolean; to?: string }) {
  const cls = cx('ds-card', !padded && 'ds-card--flush', variant === 'sunken' && 'ds-card--sunken', to && 'ds-card--interactive', className)
  if (to) return <Link to={to} className={cls}>{children}</Link>
  return <div className={cls}>{children}</div>
}

// ------------------------------------------------------------------ Badge

export type Tone = 'neutral' | 'accent' | 'success' | 'danger' | 'warning' | 'info'

export function Badge({ tone = 'neutral', dot, solid, children }: { tone?: Tone; dot?: boolean; solid?: boolean; children: ReactNode }) {
  return (
    <span className={cx('ds-badge', `ds-badge--${tone}`, solid && 'ds-badge--solid')}>
      {dot && <span className="ds-badge__dot" aria-hidden />}
      {children}
    </span>
  )
}

// ------------------------------------------------------------------ Forms

export function Field({ label, hint, error, optional, children, htmlFor }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; optional?: boolean; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="ds-field">
      <label className="ds-field__label" htmlFor={htmlFor}>
        {label} {optional && <span className="ds-field__optional">(optional)</span>}
      </label>
      {children}
      {error ? <span className="ds-field__error" role="alert">{error}</span> : hint && <span className="ds-field__hint">{hint}</span>}
    </div>
  )
}

export function Segmented<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; icon?: ReactNode }[]; label?: string }) {
  return (
    <div className="ds-segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" className="ds-segmented__item" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Choice({ checked, onSelect, icon, title, description }: { checked: boolean; onSelect: () => void; icon?: ReactNode; title: ReactNode; description?: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={checked} className="ds-choice" onClick={onSelect}>
      {icon && <span className="ds-choice__icon">{icon}</span>}
      <span className="stack gap-1">
        <span className="ds-choice__title">{title}</span>
        {description && <span className="ds-choice__desc">{description}</span>}
      </span>
    </button>
  )
}

// ------------------------------------------------------------------ Callout

const CALLOUT_ICON = { neutral: Info, info: Info, success: CheckCircle2, danger: XCircle, warning: AlertTriangle } as const

export function Callout({ tone = 'neutral', title, children, icon }: { tone?: keyof typeof CALLOUT_ICON; title?: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  const Icon = CALLOUT_ICON[tone]
  return (
    <div className={cx('ds-callout', `ds-callout--${tone}`)} role={tone === 'danger' ? 'alert' : undefined}>
      <span className="ds-callout__icon">{icon ?? <Icon size={18} />}</span>
      <div className="stack gap-1">
        {title && <div className="ds-callout__title">{title}</div>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Stepper / Steps

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="ds-stepper" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} className={cx('ds-stepper__item', i < current && 'ds-stepper__item--done', i === current && 'ds-stepper__item--current')} aria-current={i === current ? 'step' : undefined}>
          <span className="ds-stepper__bar" />
          <span className="ds-stepper__label">
            {i + 1}. {s}
          </span>
        </li>
      ))}
    </ol>
  )
}

export type StepState = 'done' | 'current' | 'upcoming' | 'error'

export function Steps({ children }: { children: ReactNode }) {
  return <ol className="ds-steps">{children}</ol>
}

export function Step({ n, state, title, tech, children }: { n: number; state: StepState; title: ReactNode; tech?: string; children?: ReactNode }) {
  return (
    <li className={cx('ds-step', `ds-step--${state}`)} aria-current={state === 'current' ? 'step' : undefined}>
      <span className="ds-step__marker">{state === 'done' ? <Check size={16} strokeWidth={3} /> : state === 'error' ? <X size={16} strokeWidth={3} /> : n}</span>
      <div className="stack">
        <div className="ds-step__title">
          {title}
          {tech && <span className="ds-step__tech">{tech}</span>}
        </div>
        {children && <div className="ds-step__body">{children}</div>}
      </div>
    </li>
  )
}

// ------------------------------------------------------------------ Stat / Progress

export function Stat({ label, value, hint, size }: { label: ReactNode; value: ReactNode; hint?: ReactNode; size?: 'lg' }) {
  return (
    <div className={cx('ds-stat', size === 'lg' && 'ds-stat--lg')}>
      <span className="ds-stat__label">{label}</span>
      <span className="ds-stat__value">{value}</span>
      {hint && <span className="ds-stat__hint">{hint}</span>}
    </div>
  )
}

export function Progress({ value, max, label }: { value: number; max: number; label?: ReactNode }) {
  const pct = max ? Math.min(100, (100 * value) / max) : 0
  return (
    <div className="ds-progress">
      <div className="ds-progress__track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className="ds-progress__fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="ds-progress__meta">
        <span>{label}</span>
        <span>{Math.round(pct)}%</span>
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Dialog

export function Dialog({ open, title, children, onClose, footer }: { open: boolean; title: ReactNode; children: ReactNode; onClose?: () => void; footer?: ReactNode }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  const id = useId()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return closeRef.current?.()
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea')]
      if (!items.length) {
        e.preventDefault()
        return ref.current.focus()
      }
      const at = items.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey ? at <= 0 : at === -1 || at === items.length - 1) {
        e.preventDefault()
        items[e.shiftKey ? items.length - 1 : 0].focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => {
      before?.focus()
    }
  }, [open])
  if (!open) return null
  return (
    <div className="ds-dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="ds-dialog" role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} ref={ref}>
        <div className="cluster between gap-3">
          <h2 className="ds-dialog__title" id={id}>{title}</h2>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} aria-label={t.common.close}>
              <X size={16} />
            </Button>
          )}
        </div>
        {children}
        {footer && <div className="cluster gap-3" style={{ justifyContent: 'flex-end' }}>{footer}</div>}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Term (glossary tooltip)

export type GlossaryKey = keyof Dict['glossary']

export function Term({ k, children }: { k: GlossaryKey; children?: ReactNode }) {
  const t = useT()
  const g = t.glossary[k]
  return (
    <span className="ds-term" tabIndex={0}>
      {children ?? g.term}
      <span className="ds-term__tip" role="tooltip">{g.short}</span>
    </span>
  )
}

// ------------------------------------------------------------------ Disclosure / Empty / Skeleton / Header

export function Disclosure({ summary, children, defaultOpen }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="ds-disclosure" open={defaultOpen}>
      <summary>
        {summary}
        <ChevronDown size={18} />
      </summary>
      <div className="ds-disclosure__body">{children}</div>
    </details>
  )
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="ds-empty">
      <span className="ds-empty__icon">{icon}</span>
      <div className="ds-empty__title">{title}</div>
      {children && <div className="ds-empty__body">{children}</div>}
      {action}
    </div>
  )
}

export const Skeleton = ({ h = 16, w = '100%' }: { h?: number; w?: number | string }) => <div className="ds-skeleton" style={{ height: h, width: w }} />

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="ds-page-header">
      {eyebrow && <span className="t-label">{eyebrow}</span>}
      <h1 className="t-h1">{title}</h1>
      {description && <p className="t-lead" style={{ maxWidth: 640 }}>{description}</p>}
      {actions && <div className="ds-page-header__actions">{actions}</div>}
    </header>
  )
}

export function Bit({ on, onToggle, accent, labels }: { on: boolean; onToggle?: () => void; accent?: boolean; labels?: [string, string] }) {
  const t = useT()
  const lbls = labels ?? [t.common.no, t.common.yes]
  const cls = cx('ds-bit', on ? 'ds-bit--on' : 'ds-bit--off', accent && 'ds-bit--accent')
  if (onToggle)
    return (
      <button type="button" className={cls} onClick={onToggle} aria-pressed={on}>
        {lbls[on ? 1 : 0]}
      </button>
    )
  return <span className={cls}>{lbls[on ? 1 : 0]}</span>
}
