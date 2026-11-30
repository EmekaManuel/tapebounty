import { compileExpressions } from '../lib/netlist'
import { rowValue, tableFromFunction } from '../lib/table'
import { CircuitDiagram } from './CircuitDiagram'
import { useT } from '../i18n/context'

const INPUTS = ['member', 'paid', 'invited']
const ELS = compileExpressions('allow = member and (paid or invited)', 3, 1, { inputs: INPUTS, outputs: ['allow'] })
const TABLE = tableFromFunction('member && (paid || invited)', 3, 1, INPUTS)

/** Hero visual: a real bounty, its answer table, the winning circuit, and the verification record. */
export function Specimen({ animate = true }: { animate?: boolean }) {
  const t = useT()
  const s = t.specimen
  return (
    <figure className="specimen" aria-label={s.example}>
      <div className="specimen__bar">
        <span className="specimen__dots" aria-hidden>
          <i /> <i /> <i />
        </span>
        <span className="t-label">bounty / members-only-access</span>
        <span className="specimen__status">
          {s.example}
        </span>
      </div>
      <div className="specimen__circuit">
        <div className="specimen__caption">
          <span>{s.winningCircuit}</span>
          <span className="t-label">{s.nandGates(ELS.length)}</span>
        </div>
        <CircuitDiagram els={ELS} nIn={3} nOut={1} inputLabels={INPUTS} outputLabels={['allow']} animate={animate} />
      </div>
      <div className="specimen__table">
        <div className="specimen__caption">
          <span>{s.answerTable}</span>
          <span className="t-label">{s.cases(8)}</span>
        </div>
        <table>
          <tbody>
            {[...INPUTS, 'allow'].map((name, r) => (
              <tr key={name} className={r === 3 ? 'specimen__out' : undefined}>
                <th scope="row">{name}</th>
                {Array.from({ length: 8 }, (_, x) => (
                  <td key={x}>
                    {r < 3 ? <span className={(x >> r) & 1 ? 'pip pip--on' : 'pip'} /> : <span className={rowValue(TABLE, x, 1) ? 'pip pip--accent' : 'pip'} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="specimen__foot">
        <div>
          <span className="t-label">{s.casesMatched}</span>
          <strong>8 / 8</strong>
        </div>
        <div>
          <span className="t-label">{s.checkedBy}</span>
          <strong>TapeOut eval()</strong>
        </div>
        <div>
          <span className="t-label">{s.exampleReward}</span>
          <strong>0.02 OKB</strong>
        </div>
      </div>
    </figure>
  )
}
