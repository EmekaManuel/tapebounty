import { Logo } from '../brand/Logo'
import { CircuitDiagram } from '../components/CircuitDiagram'
import { compileExpressions } from '../lib/netlist'

const INPUTS = ['member', 'paid', 'invited']
const ELS = compileExpressions('allow = member and (paid or invited)', 3, 1, { inputs: INPUTS, outputs: ['allow'] })

/** 1200×630 social image. Rendered by scripts/brand-assets.mjs at /#/_og. Not linked in the app. */
export function OgImage() {
  return (
    <div className="og">
      <div className="og__copy">
        <Logo size={30} />
        <h1 className="og__title">
          Commission on‑chain logic. <em>Pay only when it’s proven.</em>
        </h1>
        <span className="og__meta">Bounties for verified circuits · X Layer × TapeOut</span>
      </div>
      <div className="og__art">
        <CircuitDiagram els={ELS} nIn={3} nOut={1} inputLabels={INPUTS} outputLabels={['allow']} />
        <div className="og__receipt">
          <span>8 / 8 cases verified</span>
          <span>5 gates</span>
          <span>reward released</span>
        </div>
      </div>
    </div>
  )
}
