# Security

TapeBounty has been reviewed only by its own developer, working with an AI assistant. **It has not had an independent
audit.** Start with small rewards. Please report vulnerabilities privately to the maintainer, not in a public issue.

## What protects funds

- **Escrow is untouchable by the owner.** The owner can set the fee (10% maximum, locked per post), posting fee, treasury
  and allowed tokens, and nothing else. There is no pause, upgrade or withdrawal of rewards.
- **Only complete, wrong outputs reject a circuit.** A failed or out-of-gas `eval()` reverts and proves nothing.
- **Seals bind to real logic.** Only plain NAND circuits are accepted, so a seal can't point at someone else's future
  circuit.
- **The evaluator is pinned.** Processors must run the exact reviewed code, which embeds a TapeOut beacon that has no
  owner. Deployment refuses to proceed if that stops being true.
- **Payouts can't be blocked or diverted.** A payee that rejects or burns gas is credited for a manual claim instead.

## Findings from the November 30, 2026 review

Each was reproduced by a failing test before it was fixed, except where noted.

| # | Severity | Finding | Fix |
| :--- | :--- | :--- | :--- |
| 1 | Critical | Sealing a `REF` to a future, predictable circuit ID let a thief take the reward in all three modes | Plain NAND only |
| 2 | Critical | A compromised TapeOut factory could register a fake processor and drain every escrow | Processor code pinned |
| 3 | High | Anyone could call `verifyChunk` with little gas and have a correct answer rejected | Failed evals revert |
| 4 | High | Fee-on-transfer tokens left escrow short | Full receipt required |
| 5 | Medium | The fee could be raised on live work (by review) | Locked at posting |
| 6 | Medium | A deadline centuries away could lock escrow | 180-day limit |
| 7 | Medium | One malicious post could crash the app's pages (by review) | Metadata validated and bounded, error boundary |
| 8 | Medium | An agent could read `PRIVATE_KEY` from the CLI's process (by review) | CLI asks for the key after the agent exits |
| 9 | Low | Non-contract reward tokens, zero treasury, one-step ownership, unbounded metadata, unpaged reads | Validated, two-step, capped, paged |

## How it was tested

- Tests against TapeOut's real contracts on a fork of X Layer mainnet.
- Randomized sequences of actions, checking after each that escrow equals exactly what is owed.
- Mutation testing: nine deliberate bugs, all caught by the suite.
- Slither: 18 results, all reviewed and accepted (loops over `eval`, intended timestamp use, rounding up to whole bytes,
  a balance check guarded against reentrancy, and a pending owner that may be cleared).
- Hostile posts loaded in a real browser.

## Accepted risks

- **TapeOut's factory is upgradeable.** It can't fake results, but it could stop recognizing processors, which would block
  new reveals and so leave race rewards locked. Single-winner bounties would still refund.
- **An unreachable race target** locks the remainder until the poster relaxes it, with a day's notice.
- **Posters can compete in their own races.**
- **A solver who publishes and then stalls** past the sealed wait can be copied.
- **A solver can hold back a better circuit** and reveal it after someone else, who then earns less or nothing.
- **The owner is a single key** until ownership is moved to a multisig.
