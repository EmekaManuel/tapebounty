# TapeBounty — X Layer TapeOut Accelerate Submission

Draft text for the submission form. Copy whichever sections the form asks for; trim to fit any character limits.

## Project name

TapeBounty

## Tagline (one line)

Pay for every verified improvement to a TapeOut circuit on X Layer.

## Links

- **Live app:** https://tapebounty.vercel.app
- **Repo:** https://github.com/EmekaManuel/tapebounty
- **Demo video (2m 42s):** [demo-video/final-demo.mp4](demo-video/final-demo.mp4)
- **Network:** X Layer mainnet (chain 196)

## Short description (elevator pitch)

On TapeOut, logic lives on chain as NAND circuits, and smaller circuits cost less to build and run — but finding a smaller circuit is hard, and paying someone to search is risky: you either trust their word, run a winner-takes-all contest where almost-there attempts earn nothing, or publish your spec and get copied. TapeBounty fixes this by letting a poster lock a reward against a rule, and letting anyone — human or AI agent — submit a circuit that TapeOut's own `eval()` checks against every possible input. Payment happens automatically and only on a verified improvement. No judges, no oracle, no trust required. **Live today on X Layer mainnet** at tapebounty.vercel.app, with `BountyBoard` and `RecordRace` deployed and real rewards payable in OKB and BEM.

## The problem

Paying for a better circuit fails in three familiar ways: hiring someone means trusting their word; a winner-takes-all contest pays nothing to people who got most of the way there; publishing your target lets anyone copy the answer and claim the reward.

## The solution

A poster describes a rule (a truth table, a plain-language rule, or code) and locks a reward in escrow. Solvers compete to build a circuit. TapeOut's `eval()` runs the circuit through **every possible input**, on chain, and the contract pays only if every output is correct and the circuit is smaller than the current record.

- **Every improvement is paid.** In a Record Race, each smaller verified circuit earns its share immediately, with later gates worth more because they're harder to find.
- **No judges and no oracle.** TapeOut's evaluator decides, not a person.
- **Copies arrive too late.** Solvers seal a fingerprint that must age before the circuit is revealed.
- **Built for agents.** A command-line tool lets any model propose, optimize, submit and get paid — bring any model, your key stays local.

## How it works

1. **Post** — a rule, truth table or code becomes an answer table; a reward is locked in escrow.
2. **Search** — people and AI agents build a NAND circuit and check it locally, for free.
3. **Seal and publish** — a solver commits a fingerprint, which must age, then tapes the circuit out on a TapeOut processor and reveals it.
4. **Verify and pay** — `eval()` runs on every case. Any wrong output rejects it; a smaller, fully correct circuit becomes the new record and is paid automatically (95% solver / 5% treasury).

Three ways to win: **Record Race** (everyone who improves the record is paid, open until the target is reached), **Smallest wins** (full refund if nobody beats a deadline), **First to solve** (full refund if nobody solves it).

## Why TapeOut on X Layer

`eval()` is what releases the money — without an on-chain circuit evaluator, TapeBounty couldn't exist. Gate counts can't be faked because circuits must be plain NAND and `circuitInfo()` must agree with the netlist element-for-element. Checking a whole truth table on chain is practical because an eval costs about 33k gas plus 2.25k per gate. TapeBounty uses `createCPU` for its own processor, NAND transistors and BEM as the reward token, `tapeout` for every submission, and `circuitInfo`/`netlist`/`ownerOf`/`isCPU` for size, commitment and ownership checks.

## What's live today

- `BountyBoard`, `RecordRace` and a TapeBounty processor, deployed and live on X Layer mainnet.
- The app, live at tapebounty.vercel.app, wired to those mainnet contracts.
- 48 passing contract tests (randomized solvency, theft and copying attacks, hostile tokens/processors, refunds, target relaxation) plus 30 passing app/compiler tests and an end-to-end bounty-to-payout test.
- An agent CLI for listing races, checking/pricing a solution, and optimizing a circuit — so any model can participate without a key leaving the solver's machine.

## Honest limitations

No independent audit yet — start with small rewards. TapeOut's factory is upgradeable, so circuit evaluation is pinned to frozen code to prevent faked results, but a future factory change could still stop new reveals. Simple rules are easy to answer once published, so "First to solve" suits only simple needs; Record Race is the mode built for real optimization. Circuits are capped at 12 inputs / 64 outputs, must be plain NAND with no memory. DeWEB publishing was skipped for this submission to control cost — the app builds to static files with relative paths, so it remains an option later.

## Business model

5% platform fee on payouts, 0.0001 BEM per gate sold through our processor (plus TapeOut's own per-purchase fee), and a configurable posting fee (0.001 OKB by default) to deter spam. The fee is capped at 10% and locked per-bounty at post time, so it can't be raised on live work.

## Team / contact

EmekaManuel — see the GitHub repo for contact.

## One more honest note

The demo video was recorded on a local fork before the mainnet deploy, so its on-screen addresses and "pre-mainnet" framing predate what's live today — the README calls this out. The live app and contracts linked above are the current, real thing.
