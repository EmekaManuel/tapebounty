import { useState } from 'react'
import { rowValue, toBits } from '../lib/table'

/** Paged truth-table viewer. `highlight` marks a failing row. */
export function TruthTable({
  table,
  nIn,
  nOut,
  highlight,
  inputs,
  outputs,
}: {
  table: Uint8Array
  nIn: number
  nOut: number
  highlight?: number
  inputs?: string
  outputs?: string
}) {
  const rows = 1 << nIn
  const pageSize = 32
  const [page, setPage] = useState(highlight !== undefined && highlight >= 0 ? Math.floor(highlight / pageSize) : 0)
  const pages = Math.ceil(rows / pageSize)
  const start = page * pageSize
  const ones = Array.from({ length: rows }, (_, x) => rowValue(table, x, nOut)).filter((v) => v !== 0n).length
  return (
    <div className="tt">
      <div className="tt-head">
        <span>
          {rows.toLocaleString()} rows · {nIn} in → {nOut} out · {ones} non-zero
        </span>
        {pages > 1 && (
          <span className="tt-pager">
            <button className="btn-ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>
              ‹
            </button>
            {page + 1}/{pages}
            <button className="btn-ghost" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>
              ›
            </button>
          </span>
        )}
      </div>
      <table>
        <thead>
          <tr>
            <th>x</th>
            <th title={inputs}>inputs (i{nIn - 1}…i0)</th>
            <th title={outputs}>outputs (o{nOut - 1}…o0)</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.min(pageSize, rows - start) }, (_, k) => {
            const x = start + k
            const v = rowValue(table, x, nOut)
            return (
              <tr key={x} className={x === highlight ? 'row-bad' : v !== 0n ? 'row-on' : ''}>
                <td className="mono dim">{x}</td>
                <td className="mono">{toBits(BigInt(x), nIn)}</td>
                <td className="mono">{toBits(v, nOut)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
