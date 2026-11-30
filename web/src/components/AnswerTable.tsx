import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Bit, Button } from '../design'
import { rowValue, toBits } from '../lib/table'
import { useT } from '../i18n/context'

/**
 * The answer table: every input combination and the required answer.
 * Up to 6 inputs, each input gets its own labelled Yes/No column. Beyond that, inputs collapse to one binary column.
 * With `onToggle`, answer cells become buttons (the Yes/No editor on the post page).
 */
export function AnswerTable({
  table,
  nIn,
  nOut,
  inputLabels,
  outputLabels,
  highlight,
  onToggle,
  pageSize = 16,
}: {
  table: Uint8Array
  nIn: number
  nOut: number
  inputLabels: string[]
  outputLabels: string[]
  highlight?: number
  onToggle?: (row: number, output: number) => void
  pageSize?: number
}) {
  const t = useT().answerTable
  const rows = 1 << nIn
  const pages = Math.ceil(rows / pageSize)
  const [page, setPage] = useState(highlight !== undefined && highlight >= 0 ? Math.floor(highlight / pageSize) : 0)
  const start = page * pageSize
  const wide = nIn <= 6
  const showOuts = nOut <= 8

  return (
    <div className="stack gap-3">
      <div className="ds-table-wrap">
        <table className="ds-table answer-table">
          <thead>
            <tr>
              {wide ? inputLabels.map((l, i) => <th key={i}>{l}</th>) : <th>{t.inputsCount(inputLabels.length)}</th>}
              {showOuts ? outputLabels.map((l, k) => <th key={k} className="answer-col">{l}</th>) : <th className="answer-col">{t.answerBits}</th>}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.min(pageSize, rows - start) }, (_, j) => {
              const x = start + j
              const v = rowValue(table, x, nOut)
              return (
                <tr key={x} className={x === highlight ? 'is-error' : undefined}>
                  {wide ? (
                    Array.from({ length: nIn }, (_, i) => (
                      <td key={i}>
                        <Bit on={((x >> i) & 1) === 1} />
                      </td>
                    ))
                  ) : (
                    <td className="mono t-small">{toBits(BigInt(x), nIn)}</td>
                  )}
                  {showOuts ? (
                    Array.from({ length: nOut }, (_, k) => (
                      <td key={k} className="answer-col">
                        <Bit accent on={((v >> BigInt(k)) & 1n) === 1n} onToggle={onToggle ? () => onToggle(x, k) : undefined} />
                      </td>
                    ))
                  ) : (
                    <td className="mono t-small answer-col">{toBits(v, nOut)}</td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="cluster between">
          <span className="t-caption">
            {t.rowsRange(start + 1, Math.min(rows, start + pageSize), rows)}
          </span>
          <div className="cluster gap-2">
            <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={t.prevRows}>
              <ChevronLeft size={14} />
            </Button>
            <Button variant="secondary" size="sm" disabled={page === pages - 1} onClick={() => setPage(page + 1)} aria-label={t.nextRows}>
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
