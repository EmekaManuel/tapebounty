# TapeBounty design system

A live reference of every token and component is at **`/#/design`** in the running app.

## Brand

- **Idea:** TapeBounty is about logic you can verify. The look is closer to an engineering notebook than a crypto dashboard:
  warm paper, ink, hairline rules, real schematics, and one signal-orange accent.
- **Mark:** a T whose crossbar is a NAND gate: two input prongs, the rounded body, and an orange output bubble. The
  geometry lives only in `src/brand/mark.ts`; `npm run brand` generates every file. Keep clear space of one bubble
  diameter, don't recolor the bubble, and don't go below 16px.
- **Type:** *Instrument Serif* for display and page titles (italic for the second clause of a headline), *Geist* for
  interface text, *Geist Mono* for labels, numbers in tables, identifiers and addresses. All self-hosted via
  `@fontsource`, so the static build works on DeWEB with no external requests.
- **Color:** ink (`--color-ink`) for primary actions; orange (`--color-accent`) only for the brand bubble, the
  “answer” column, the current step, and live signal pulses. Green is reserved for verified/success states.
- **Imagery:** never stock art or gradients. Visuals are real product objects drawn by code:
  `CircuitDiagram` (schematics from any netlist), `Specimen` (hero), answer tables.

### Assets

| File | Use |
|---|---|
| `public/favicon.svg` | Browser tab icon (ink tile) |
| `public/brand/mark.svg`, `mark-inverse.svg` | Mark on light and dark backgrounds |
| `public/brand/favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` | Icons (manifest, iOS) |
| `public/brand/og-image.png` | 1200×630 social card, rendered from the `/#/_og` route |
| `public/site.webmanifest` | PWA manifest |

Regenerate the PNGs after changing the mark or the social card: `npm run dev` then `npm run brand`.

## Principles

1. **Plain words first.** Write for someone who has never heard of a circuit. Say “Reserve your spot”, not “commit”;
   “Publish your circuit”, not “tape out”; “answer table”, not “truth table”. Technical names may appear only as small
   print (`Step tech="commit"`) or in a glossary tooltip (`<Term k="tapeout" />`).
2. **One primary action per view.** Exactly one `variant="primary"` button is visible at a time. Everything else is
   `secondary` or `ghost`.
3. **Show cost and outcome before every wallet prompt.** Users should never be surprised by what they sign. After a
   transaction, say what changed (`TxFlow` success state).
4. **Never greet a new user with an error.** Inputs start empty with an example placeholder, and validation messages
   appear only after the user acts (or presses Continue).
5. **Long tasks are numbered steps.** Use `Stepper` for wizards and `Steps`/`TxFlow` for multi-transaction work.
   Progress is always visible and resumable.

## Files

| File | Contains |
|---|---|
| `src/design/tokens.css` | All design tokens (color, type, space, radius, shadow, motion, layout, z-index), light and dark |
| `src/design/base.css` | Reset, type styles (`.t-*`), layout primitives (`.container`, `.stack`, `.cluster`, `.gap-*`) |
| `src/design/components.css` | Component styles, prefixed `ds-` |
| `src/design/index.tsx` | React components |
| `src/content/glossary.ts` | Plain-language definitions used by `<Term>` and the How it works page |
| `src/lib/txflow.tsx` | Multi-step transaction dialog (`useTxFlow().run(title, tasks, success)`) |
| `src/app.css` | App-level layouts and patterns. Tokens only, no raw values |

## Tokens

- **Color:** paper neutrals (`--color-bg`, `--color-surface`, `--color-surface-sunken`, `--color-border(-strong)`,
  `--color-text(-muted|-subtle)`), ink for primary actions (`--color-ink`, `--color-on-ink`), **one accent**
  (`--color-accent`, `-hover`, `-soft`, `-text`) used sparingly, and feedback colors (`success`, `danger`, `warning`,
  `info`, each with a `-soft` background) used only for status. Schematics use `--color-wire` and `--color-gate`.
- **Type:** `--font-display` / `--font-sans` / `--font-mono`, sizes `--text-xs` (12) … `--text-5xl` (72). Classes:
  `.t-display` and `.t-h1` (serif), `.t-h2`…`.t-h4`, `.t-lead`, `.t-body`, `.t-small`, `.t-caption`, `.t-label` (mono).
- **Space:** a 4px grid, `--space-1` (4) … `--space-20` (80). Cards use `--space-6` padding, and page sections are
  `--space-16` apart.
- **Radius:** `sm` 4 (badges, chips), `md` 6 (inputs, buttons), `lg` 10 (cards, dialogs), `xl` 14 (social card).
- **Elevation:** `--shadow-sm` (resting controls), `-md` (hovered cards), `-lg` (dialogs).
- **Motion:** `--duration-fast` 120ms (hover), `-base` 200ms, `-slow` 320ms (enter), easing `--ease-out`.
  `prefers-reduced-motion` disables animation.

Never write a raw color, font size or spacing value in a component. Add a token if one is missing.

## Components

| Component | Use for |
|---|---|
| `Button` | Actions. `variant`: primary (ink) / accent / secondary / ghost / danger. `size`: sm / md / lg. `loading`, `icon`, `to` (router link), `href` (external) |
| `Card` | Grouping content. `variant="sunken"` for supporting info, `to` makes it a link |
| `Badge` | Status. `tone`: neutral / success / warning / danger / info, plus `dot` and `solid` |
| `Field` | Label, hint and error around any input. Inputs use `.ds-input`, `.ds-select`, `.ds-textarea` (`--code` for code) |
| `Segmented` | Switching between 2–4 views or modes |
| `Choice` | A choice with an explanation (radio styled as a card) |
| `Callout` | Inline feedback. Tone sets the icon |
| `Stepper` | Horizontal wizard progress |
| `Steps` / `Step` | Vertical multi-step tasks with per-step content. `state`: done / current / upcoming / error |
| `Stat` | Label plus value (`size="lg"` for the headline number) |
| `Progress` | Long-running work with a known total |
| `Dialog` | Modal. Use only through `TxFlow`, or for confirmations |
| `Term` | A glossary word with a hover/focus definition |
| `Disclosure` | Optional detail (advanced settings, FAQ, big tables) |
| `EmptyState` | Lists with nothing in them. Always offer a next action |
| `Skeleton` | Loading placeholders shaped like the content |
| `Bit` | A Yes/No value (`accent` for answer columns). With `onToggle` it becomes an editable cell |
| `CircuitDiagram` | Schematic of a NAND netlist. `animate` adds signal pulses (hero only) |
| `Specimen` | The hero product visual |

## Voice

- Address the user as “you”. Use short sentences and active verbs.
- Status labels are words, not codes: *Open, Solved, Checking, Paid out, Refunded, Sealed, Passed, Failed, Leading,
  Winner*.
- Errors say what happened and what to do next: “This bounty is no longer accepting answers.” Contract error names
  are translated in `src/lib/tx.ts`.
- Amounts always show their token. Times are relative (“in 3 days”, “2 hours ago”).

## Accessibility

- All interactive elements are keyboard-reachable, with a visible focus ring (`--color-focus`).
- Dialogs trap Tab, restore focus on close, and close with Escape when idle. Radios, segmented controls and toggles set `aria-checked` /
  `aria-pressed`.
- Text token pairs meet WCAG AA in both themes, measured by `npm run contrast`. Status is never shown by color alone: badges always carry a word.
- There is a skip link to the main content, and layouts collapse to one column below 900px.
