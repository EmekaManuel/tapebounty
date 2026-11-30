# Storyboard

1920×1080, 60 fps. Timings come from the narration's word timestamps.

| Time | Scene | What we see |
|---|---|---|
| 0:00.0–0:06.9 | Hook | Sixty NAND gates snap in and re-wire themselves faster and faster. A counter climbs to 10^160. |
| 0:06.9–0:12.9 | The question | The chaos clears to one real circuit: the 32-gate adder that wins later. “Who gets paid to find it?” |
| 0:12.9–0:33.8 | Problem | Why paying for a better circuit fails today: no proof, winner takes all, anyone can copy. |
| 0:33.8–0:45.0 | Reveal | The mark draws itself, the name slides out, the real home page tilts into view. |
| 0:45.0–1:02.7 | Demo: post | Real recording. Majority-vote rule to answer table, 94-gate baseline, 4 BEM, target 15. |
| 1:02.7–1:14.9 | Demo: solve | A wrong answer fails at case 8 of 32. The right one shows its price before anything is spent. |
| 1:14.9–1:25.4 | Demo: seal | The commit, the real countdown, and why a copier is always behind. |
| 1:25.4–1:35.7 | Demo: verify and pay | Buy gates, publish, reveal, eval every case, paid. |
| 1:35.7–1:42.7 | Demo: the circuit | The verified 20-gate schematic and its record. |
| 1:42.7–1:53.2 | Record race | Real records 80 → 44 → 36 and what each saved gate paid. |
| 1:53.2–2:04.0 | AI agents | Real CLI output from a real Claude run, with the circuit it proposed. |
| 2:04.0–2:08.5 | Race over | The solved race page: 32 gates, 10 BEM fully paid. |
| 2:08.5–2:19.0 | Innovation | 256 cases light up. Three payouts plus the fee make exactly 10 BEM. |
| 2:19.0–2:32.0 | Users and revenue | Both sides of the market, the 5% fee, gate sales, and the TapeOut features used. |
| 2:32.0–2:41.8 | Close | Any person. Any agent. Any swarm can search. TapeBounty verifies, and pays. |

## Creative direction

An engineering notebook, not a crypto ad. Warm paper and ink for the product, near-black for the two moments of scale
(the search space, the agents). Signal orange marks only what matters: outputs, records, money. Instrument Serif
carries the argument, Geist Mono carries evidence. The camera moves only to show you something.

## What is real

- App footage is the running product, filmed at 3200×1800 on a local fork of X Layer mainnet with TapeOut's real
  contracts. Every caption figure (94, 20, 2.4 BEM, 44, 36, 32, 10 BEM) was produced on that fork.
- The agent scene replays output from a real Claude run. The command is shortened and waits are trimmed.
- The schematics are drawn from netlists read back from the contract (`assets/footage/final-netlist.json`).
- The sealed waits were fast-forwarded by advancing the fork's clock. On-screen notes say so.
- Diagrams, not recordings: the opening field, the problem cards, the author/copier bars, the 256-dot sweep, charts.
