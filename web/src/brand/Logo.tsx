import { MARK_BUBBLE, MARK_PATH } from './mark'

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="mark">
      <path d={MARK_PATH} fill="currentColor" />
      <circle {...MARK_BUBBLE} fill="var(--color-accent)" />
    </svg>
  )
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span className="logo-lockup">
      <Mark size={size} />
      <span className="logo-lockup__word">TapeBounty</span>
    </span>
  )
}
