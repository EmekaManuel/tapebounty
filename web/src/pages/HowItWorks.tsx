import { ClipboardList, Code2, Coins, EyeOff, Lock, Plus, RotateCcw, ShieldCheck } from 'lucide-react'
import { Button, Card, Disclosure, Step, Steps } from '../design'
import { GLOSSARY } from '../content/glossary'
import { tableFromFunction } from '../lib/table'
import { AnswerTable } from '../components/AnswerTable'

const EXAMPLE = tableFromFunction('member && (paid || invited)', 3, 1, ['member', 'paid', 'invited'])

const FAQ: [string, string][] = [
  ['Do I need to know anything about circuits to post a bounty?', 'No. You describe the rule by naming the yes/no inputs and filling in the answer for each case, or by writing a short rule like “member and (paid or invited)”. TapeBounty builds the answer table for you.'],
  ['What is a circuit actually used for?', 'A TapeOut circuit is logic that lives on the X Layer blockchain. Apps, wallets, games and smart contracts can call it to make decisions anyone can audit: who gets access, which fee tier applies, whether a trade is allowed, how a game character reacts.'],
  ['What if nobody solves my bounty?', 'After the deadline and checking window, anyone can settle the bounty and the full reward goes back to you. Only the small posting fee is kept.'],
  ['Can someone copy another solver’s answer?', 'No. Solvers first lock in a sealed fingerprint of their answer, before it is published anywhere. If someone copies a published circuit, their reservation is later than the original, so the original solver still wins. In “smallest circuit wins” bounties, all answers stay hidden until the deadline.'],
  ['How does the contract know an answer is correct?', 'It runs the circuit on every row of the answer table using TapeOut’s built-in evaluator, on chain. If even one row gives the wrong answer, the circuit fails. There is no human judge.'],
  ['Which wallet do I need?', 'Any browser wallet that supports X Layer. OKX Wallet works best. You need a little OKB for network fees, and solvers need a small amount of BEM to buy gates.'],
  ['Can I cancel a bounty?', 'A normal bounty, yes, as long as nobody has reserved an answer yet. A record race can’t be cancelled.'],
]

export function HowItWorks() {
  return (
    <div className="container">
      <section className="how-hero">
        <span className="t-label">How it works</span>
        <h1 className="t-display">Logic you can trust, paid for only when it works.</h1>
        <p className="t-lead">
          TapeBounty connects people who need a rule built with people who can build it. A smart contract holds the reward and
          tests every answer, so nobody has to trust anybody.
        </p>
        <nav className="toc" aria-label="On this page">
          {[
            ['#posters', 'Posting a bounty'],
            ['#solvers', 'Solving a bounty'],
            ['#example', 'An example'],
            ['#fair', 'Why it’s fair'],
            ['#costs', 'Costs'],
            ['#glossary', 'Glossary'],
            ['#faq', 'FAQ'],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={(e) => {
                e.preventDefault()
                document.querySelector(href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            >
              {label}
            </a>
          ))}
        </nav>
      </section>

      <section className="grid-2" style={{ scrollMarginTop: 96 }}>
        <Card>
          <div className="role-card" id="posters" style={{ scrollMarginTop: 96 }}>
            <div className="stack gap-3">
              <span className="role-card__icon"><ClipboardList size={22} /></span>
              <h2 className="t-h3">If you need a rule built</h2>
              <p className="t-muted">For app builders, project teams and anyone who wants decision logic that runs on chain.</p>
            </div>
            <Steps>
              <Step n={1} state="upcoming" title="Describe what it should do">
                Give it a name, list the yes/no questions it looks at (like “is a member”), and say what the answer should be for each case.
              </Step>
              <Step n={2} state="upcoming" title="Set a reward and a deadline">
                The reward is locked in the contract. Choose whether the first working answer wins, or the smallest.
              </Step>
              <Step n={3} state="upcoming" title="Wait for answers">
                Solvers submit circuits. Each one is tested automatically against every case.
              </Step>
              <Step n={4} state="upcoming" title="Get your circuit, or your money back">
                The winner is paid and the circuit is yours to use in any app. No winner means a full refund.
              </Step>
            </Steps>
            <Button to="/post" icon={<Plus size={16} />}>Post a bounty</Button>
          </div>
        </Card>

        <Card>
          <div className="role-card" id="solvers" style={{ scrollMarginTop: 96 }}>
            <div className="stack gap-3">
              <span className="role-card__icon"><Code2 size={22} /></span>
              <h2 className="t-h3">If you want to earn</h2>
              <p className="t-muted">For circuit designers, students and anyone who enjoys a logic puzzle.</p>
            </div>
            <Steps>
              <Step n={1} state="upcoming" title="Write your answer">
                <p>
                  Write a rule like <code>allow = member and (paid or invited)</code>. It’s tested on your screen instantly, before you spend anything.
                </p>
              </Step>
              <Step n={2} state="upcoming" title="Reserve your spot">
                Lock in a sealed fingerprint of your answer. This proves you were first without revealing it.
              </Step>
              <Step n={3} state="upcoming" title="Publish and reveal">
                Publish the circuit on TapeOut, then point the bounty at it.
              </Step>
              <Step n={4} state="upcoming" title="Get checked and paid">
                The contract tests every case. Pass them all and win, and the reward is sent to your wallet.
              </Step>
            </Steps>
            <Button to="/" variant="secondary">Browse open bounties</Button>
          </div>
        </Card>
      </section>

      <section className="section" id="example" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="stack gap-4">
            <span className="t-label">An example</span>
            <h2 className="t-h2">“Let members in if they’ve paid or were invited.”</h2>
            <p className="t-muted">
              A community app wants an access rule that runs on chain, so anyone can verify who gets in. The rule looks at three
              yes/no questions: <strong>member</strong>, <strong>paid</strong> and <strong>invited</strong>.
            </p>
            <p className="t-muted">
              Three yes/no questions give 8 possible combinations. The answer table lists every one, with the answer the circuit
              must give. A solver’s circuit only wins if it matches all 8.
            </p>
            <p className="t-muted">
              The winning circuit gets a permanent ID on X Layer. The app (or any other app) can then call it to decide access,
              and anyone can check that it does exactly what this table says.
            </p>
          </div>
          <Card>
            <AnswerTable table={EXAMPLE} nIn={3} nOut={1} inputLabels={['Member', 'Paid', 'Invited']} outputLabels={['Allow']} />
          </Card>
        </div>
      </section>

      <section className="section" id="fair" style={{ scrollMarginTop: 96 }}>
        <div className="section-title">
          <div className="stack gap-2">
            <span className="t-label">Why it’s fair</span>
            <h2 className="t-h2">No judges, no trust required</h2>
          </div>
        </div>
        <div className="grid-4">
          {[
            [Lock, 'The reward is locked up front', 'It sits in the smart contract, not with a person. It can only go to the winner, or back to the poster.'],
            [EyeOff, 'Copies don’t win', 'Solvers seal their answer before publishing it. A copy always comes later than the original, so it can’t win.'],
            [ShieldCheck, 'Every case is tested', 'The contract runs the circuit on every row of the answer table. One wrong answer is a fail.'],
            [RotateCcw, 'Refund if nobody succeeds', 'If no circuit passes before the deadline, the poster gets the whole reward back.'],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof Lock
            return (
              <Card key={t as string}>
                <div className="feature">
                  <I size={22} className="feature__icon" />
                  <strong>{t as string}</strong>
                  <p className="t-small t-muted">{d as string}</p>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="section" id="races" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">Record races</span>
            <h2 className="t-h2">Get paid for every improvement</h2>
          </div>
          <div className="stack gap-3 t-muted">
            <p>A race starts from a known size and sets a target. Each time someone publishes a smaller working circuit, the contract pays them straight away for the gates they saved. The smaller the circuit already is, the more each gate is worth.</p>
            <p>Splitting one improvement into small steps pays the same total, so there is nothing to gain by holding back. Whoever reaches the target also gets 10% of the reward.</p>
            <p>Records are public, so people and AI agents can build on each other’s work. Races have no deadline and can’t be withdrawn. Posters may compete too, and can only make the target easier, with a day’s notice.</p>
          </div>
        </div>
      </section>

      <section className="section" id="costs" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">Costs</span>
            <h2 className="t-h2">Small, and shown before you pay</h2>
            <p className="t-muted">
              Network fees on X Layer are low but depend on how many cases are checked. Your wallet shows the exact fee. Every other amount is shown in the app before you confirm anything in your
              wallet.
            </p>
          </div>
          <Card padded={false}>
            <table className="ds-table cost-table">
              <tbody>
                <tr><td>Posting a bounty</td><td>Reward + small posting fee</td></tr>
                <tr><td>Platform fee</td><td>5% of the reward, only when paid out</td></tr>
                <tr><td>If nobody wins</td><td>Full reward refunded</td></tr>
                <tr><td>Publishing a circuit (solver)</td><td>0.0013 OKB</td></tr>
                <tr><td>Gates for a circuit (solver)</td><td>≈ 0.0001 BEM per gate + 0.01 BEM</td></tr>
                <tr><td>Network fees</td><td>Shown in your wallet; more cases cost more</td></tr>
              </tbody>
            </table>
          </Card>
        </div>
      </section>

      <section className="section" id="glossary" style={{ scrollMarginTop: 96 }}>
        <div className="section-title">
          <div className="stack gap-2">
            <span className="t-label">Glossary</span>
            <h2 className="t-h2">Words you’ll see</h2>
          </div>
        </div>
        <Card>
          <dl className="glossary">
            {Object.values(GLOSSARY).map((g) => (
              <div key={g.term} style={{ display: 'contents' }}>
                <dt>{g.term}</dt>
                <dd>{g.long}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </section>

      <section className="section" id="faq" style={{ scrollMarginTop: 96 }}>
        <div className="grid-2">
          <div className="stack gap-3">
            <span className="t-label">FAQ</span>
            <h2 className="t-h2">Questions people ask</h2>
          </div>
          <div>
            {FAQ.map(([q, a]) => (
              <Disclosure key={q} summary={q}>{a}</Disclosure>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <Card variant="sunken">
          <div className="cluster between gap-6">
            <div className="stack gap-2">
              <h2 className="t-h3">Ready to try it?</h2>
              <p className="t-muted">Post a bounty in about two minutes, or pick an open one and start solving.</p>
            </div>
            <div className="cluster gap-3">
              <Button to="/" variant="secondary" icon={<Coins size={16} />}>Browse bounties</Button>
              <Button to="/post" icon={<Plus size={16} />}>Post a bounty</Button>
            </div>
          </div>
        </Card>
      </section>
    </div>
  )
}
