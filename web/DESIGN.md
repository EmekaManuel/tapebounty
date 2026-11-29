# TapeBounty design system

A live reference of every token and component is at **`/#/design`** in the running app.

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

- **Color:** neutrals (`--color-bg`, `--color-surface`, `--color-surface-sunken`, `--color-border(-strong)`,
  `--color-text(-muted|-subtle)`), **one accent** (`--color-accent`, `-hover`, `-soft`, `-text`, `--color-on-accent`),
  and feedback colors (`success`, `danger`, `warning`, `info`, each with a `-soft` background). The accent marks primary
  actions, success and money. Use feedback colors only for status.
- **Type:** `--text-xs` (12) … `--text-4xl` (48). Use the classes `.t-display`, `.t-h1`…`.t-h4`, `.t-lead`,
  `.t-body`, `.t-small`, `.t-caption`, `.t-label`. Monospace only for code, addresses and identifiers.
- **Space:** a 4px grid, `--space-1` (4) … `--space-20` (80). Cards use `--space-6` padding, and page sections are
  `--space-16` apart.
- **Radius:** `sm` 6 (badges, small buttons), `md` 10 (inputs, buttons), `lg` 14 (cards), `xl` 20 (dialogs).
- **Elevation:** `--shadow-sm` (resting controls), `-md` (hovered cards), `-lg` (dialogs).
- **Motion:** `--duration-fast` 120ms (hover), `-base` 200ms, `-slow` 320ms (enter), easing `--ease-out`.
  `prefers-reduced-motion` disables animation.

Never write a raw color, font size or spacing value in a component. Add a token if one is missing.

## Components

| Component | Use for |
|---|---|
| `Button` | Actions. `variant`: primary / secondary / ghost / danger. `size`: sm / md / lg. `loading`, `icon`, `to` (router link), `href` (external) |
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
| `Bit` | A Yes/No value. With `onToggle` it becomes an editable cell |

## Voice

- Address the user as “you”. Use short sentences and active verbs.
- Status labels are words, not codes: *Open, Solved, Checking, Paid out, Refunded, Sealed, Passed, Failed, Leading,
  Winner*.
- Errors say what happened and what to do next: “This bounty is no longer accepting answers.” Contract error names
  are translated in `src/lib/tx.ts`.
- Amounts always show their token. Times are relative (“in 3 days”, “2 hours ago”).

## Accessibility

- All interactive elements are keyboard-reachable, with a visible focus ring (`--color-focus`).
- Dialogs trap focus on open and close with Escape. Radios, segmented controls and toggles set `aria-checked` /
  `aria-pressed`.
- Text contrast meets WCAG AA in both themes. Status is never shown by color alone: badges always carry a word.
- There is a skip link to the main content, and layouts collapse to one column below 900px.
