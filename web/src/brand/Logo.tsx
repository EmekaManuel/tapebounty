/**
 * TapeBounty mark: a NAND gate (the only building block of a TapeOut circuit) with a signal-orange bubble.
 * Geometry lives here so the app logo, favicons and social images stay identical.
 */
export const MARK_D = 'M4.5 7h7a9 9 0 0 1 0 18h-7z'
export const MARK_BUBBLE = { cx: 24.4, cy: 16, r: 2.5 }

export function Mark({ size = 22, tile = false }: { size?: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="mark">
      {tile && <rect width="32" height="32" rx="7" fill="var(--color-ink)" />}
      <path d={MARK_D} fill="none" stroke={tile ? 'var(--color-bg)' : 'currentColor'} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M0.5 12h4M0.5 20h4" stroke={tile ? 'var(--color-bg)' : 'currentColor'} strokeWidth="2.6" strokeLinecap="round" opacity={tile ? 0 : 1} />
      <circle {...MARK_BUBBLE} fill="var(--color-accent)" />
    </svg>
  )
}

export function Logo({ size = 22 }: { size?: number }) {
  return (
    <span className="logo-lockup">
      <Mark size={size} />
      <span className="logo-lockup__word">TapeBounty</span>
    </span>
  )
}
