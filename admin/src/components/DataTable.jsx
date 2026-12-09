import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, Inbox } from 'lucide-react'

const sortValueOf = (c, r) => (c.sortValue ? c.sortValue(r) : c.key ? r[c.key] : undefined)
const isSortable = (c) => c.sortable !== false && !!(c.sortValue || c.key)

/**
 * columns:   [{ label, key?, render?, sortValue?, sortable?, className?, stop? }]
 *            stop: true  -> clicks inside this cell don't trigger onRowClick (use for buttons)
 * selection: { selected: [ids], onChange(ids) }   (optional checkboxes)
 */
export default function DataTable({
  columns, rows, loading, empty = 'Nothing to show', pageSize = 15, selection, onRowClick,
}) {
  const [sort, setSort] = useState(null)
  const [page, setPage] = useState(1)
  const list = rows || []

  const sorted = useMemo(() => {
    if (!sort) return list
    const col = columns[sort.index]
    if (!col) return list
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...list].sort((x, y) => {
      const a = sortValueOf(col, x)
      const b = sortValueOf(col, y)
      const an = a == null || a === ''
      const bn = b == null || b === ''
      if (an && bn) return 0
      if (an) return 1
      if (bn) return -1
      if (typeof a === 'number' && typeof b === 'number') return (a - b) * dir
      return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }) * dir
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, sort])

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * pageSize
  const pageRows = sorted.slice(start, start + pageSize)

  const toggleSort = (index) =>
    setSort((s) => {
      if (!s || s.index !== index) return { index, dir: 'asc' }
      if (s.dir === 'asc') return { index, dir: 'desc' }
      return null
    })

  const selected = selection?.selected || []
  const pageIds = pageRows.map((r) => r.id)
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id))
  const toggleAll = () =>
    selection.onChange(allSelected ? selected.filter((id) => !pageIds.includes(id)) : [...new Set([...selected, ...pageIds])])
  const toggleOne = (id) =>
    selection.onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  const colSpan = columns.length + (selection ? 1 : 0)

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-left text-[11px] uppercase tracking-wide text-gray-500">
            <tr>
              {selection && (
                <th className="w-10 px-4 py-3">
                  <input type="checkbox" className="h-4 w-4 rounded border-gray-300 accent-navy" checked={allSelected} onChange={toggleAll} aria-label="Select all on this page" />
                </th>
              )}
              {columns.map((c, i) => {
                const active = sort?.index === i
                const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ChevronUp : ChevronDown
                return (
                  <th key={i} className={`whitespace-nowrap px-4 py-3 font-semibold ${c.className || ''}`}>
                    {isSortable(c) ? (
                      <button type="button" onClick={() => toggleSort(i)} className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-navy ${active ? 'text-navy' : ''}`}>
                        {c.label}
                        <Icon size={12} className={active ? '' : 'opacity-40'} />
                      </button>
                    ) : c.label}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading && !list.length &&
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  <td colSpan={colSpan} className="px-4 py-3.5"><div className="h-5 animate-pulse rounded bg-gray-100" /></td>
                </tr>
              ))}

            {pageRows.map((r, i) => {
              const isSel = selected.includes(r.id)
              return (
                <tr
                  key={r.id ?? i}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  className={`transition-colors ${onRowClick ? 'cursor-pointer' : ''} ${isSel ? 'bg-accent/10' : 'hover:bg-gray-50'}`}
                >
                  {selection && (
                    <td className="px-4 py-3 align-middle" onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" className="h-4 w-4 rounded border-gray-300 accent-navy" checked={isSel} onChange={() => toggleOne(r.id)} aria-label="Select row" />
                    </td>
                  )}
                  {columns.map((c, j) => (
                    <td key={j} onClick={c.stop ? (e) => e.stopPropagation() : undefined} className={`px-4 py-3 align-middle ${c.className || ''}`}>
                      {c.render ? c.render(r) : (r[c.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              )
            })}

            {!loading && !list.length && (
              <tr>
                <td colSpan={colSpan} className="px-4 py-14 text-center">
                  <Inbox className="mx-auto mb-2 text-gray-300" size={32} />
                  <p className="text-sm text-gray-400">{empty}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {list.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/60 px-4 py-2.5 text-xs text-gray-500">
          <span>
            Showing {start + 1}–{Math.min(start + pageSize, sorted.length)} of {sorted.length}
          </span>
          {pageCount > 1 && (
            <div className="flex items-center gap-1">
              <button className="rounded-md p-1.5 hover:bg-white disabled:opacity-40" disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 font-medium text-gray-700">{current} / {pageCount}</span>
              <button className="rounded-md p-1.5 hover:bg-white disabled:opacity-40" disabled={current === pageCount} onClick={() => setPage(current + 1)} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}