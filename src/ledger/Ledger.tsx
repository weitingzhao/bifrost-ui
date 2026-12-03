import { useEffect, useMemo, useRef, useState } from 'react'
import './ledger.css'
import { CardView } from '../city/CardView'
import type { Block } from '../city/cards'
import { cellText, ledgerRows } from './sort'
import { objectsIn, pathKey, readingView, type ObservationContext, type ObservationSnapshot } from '../city/observation'

type Table = Extract<Block, { kind: 'table' }>
export type LedgerGridProps = {
  table: Table
  selected: string
  onSelect: (key: string) => void
  scope: string
  /**
   * The picked row opened: blocks (a sub-table, facts, a note) the Ledger draws under the table for the selected key
   * (2026-11-24, Ledger line, for Console's law register: each law's standards under it). The host supplies the
   * blocks from what it already holds; null or absent draws nothing. Selection stays the host's.
   */
  detail?: (key: string) => Block[] | null
  /**
   * Open the picked row beside the table instead of under it (opt-in; default under). From a grid 960 px wide the
   * table is a list on the left and the detail stays in view on the right; narrower, the opened row replaces the list
   * and a back pill (onSelect('')) returns to it. Design system rule 31 (list → inspector / pushed page).
   */
  detailBeside?: boolean
  /** The back pill's words, naming what it returns to ("All lines"); default "All rows". */
  backLabel?: string
}
const PAGE_SIZE = 50
const STICKY_GAP = 8

/** Where a held-in-view detail may sit in the window: below its scroller's top padding, above its visible bottom. */
function inset(el: HTMLElement): { scroller: Element; top: number; bottom: number } {
  let p = el.parentElement
  while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement
  if (!p) return { scroller: document.scrollingElement ?? document.documentElement, top: STICKY_GAP, bottom: window.innerHeight }
  const r = p.getBoundingClientRect()
  return { scroller: p, top: r.top + (parseFloat(getComputedStyle(p).paddingTop) || 0) + STICKY_GAP, bottom: Math.min(window.innerHeight, r.bottom) }
}

/** Projection only: local filtering/paging over supplied rows; no acquisition or workflow commands. */
export function LedgerGrid({ table, selected, onSelect, scope, detail, detailBeside = false, backLabel = 'All rows' }: LedgerGridProps) {
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState(-1)
  const [descending, setDescending] = useState(false)
  const [page, setPage] = useState(0)
  const rows = useMemo(() => ledgerRows(table.rows, filter, sort, descending), [table, filter, sort, descending])
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const shown = rows.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const first = rows.length ? current * PAGE_SIZE + 1 : 0
  const last = Math.min((current + 1) * PAGE_SIZE, rows.length)
  const count = rows.length === table.rows.length ? `${rows.length} rows` : `${rows.length} of ${table.rows.length} rows`
  const blocks = selected && detail ? detail(selected) : null
  const open = !!blocks && blocks.length > 0
  const detailRef = useRef<HTMLElement>(null)
  useEffect(() => {
    // A new row opened: its detail starts at its top, and a detail out of sight (narrow: it replaced the list) is brought in.
    const el = detailRef.current
    if (!el) return
    el.scrollTop = 0
    if (!detailBeside) return
    const fit = () => {
      // The host's scroller may sit under a floating header and pad its top for it (PROD Console: 56 px, 2026-12-03):
      // the detail is brought in below that padding, and its held-in-view height ends at the scroller's visible bottom
      // (without this the stuck detail ran 40 px past a 900 px window, and on a phone the back sat under the header's).
      const box = inset(el)
      el.closest<HTMLElement>('.ledger-grid')?.style.setProperty('--ledger-sticky-room', `${Math.max(240, box.bottom - box.top - 16)}px`)
      return box
    }
    const box = fit()
    const top = el.getBoundingClientRect().top
    if (top < box.top) box.scroller.scrollBy?.({ top: top - box.top })
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [selected, detailBeside])
  const label = table.rows.find(row => row.key === selected)?.cells[0]
  return <section aria-label="Ledger grid" className="ledger-grid" style={{ minWidth: 0 }} data-beside={detailBeside || undefined} data-open={open || undefined}>
    <div className="ledger-body"><div className="ledger-list">
    <div className="ledger-controls">
      <input type="search" className="ledger-filter" aria-label="Filter supplied rows" placeholder="Filter rows" value={filter} onChange={e => { setFilter(e.target.value); setPage(0) }} />
      <select className="ledger-sort" aria-label="Sort column" value={sort} onChange={e => { setSort(Number(e.target.value)); setPage(0) }}><option value={-1}>Source order</option>{table.head?.map((head, i) => <option key={i} value={i}>{`Sort: ${head.label}`}</option>)}</select>
      <button type="button" className="ledger-dir" disabled={sort < 0} aria-pressed={descending} onClick={() => setDescending(!descending)}>Descending</button>
      <span className="ledger-count" role="status">{pages > 1 ? `${count} · ${first}–${last}` : count}</span>
      <details className="ledger-help">
        <summary aria-label="About this table">?</summary>
        <p>Scope: {scope}. Supplied rows: {table.rows.length}. Source completeness is not asserted.</p>
        <p>Filter and sort work on the supplied rows only, by the displayed values; no unit conversion or aggregation. At most {PAGE_SIZE} rows are drawn per page.</p>
      </details>
    </div>
    {selected && !shown.some(row => row.key === selected) && <p>Selected object is outside this page or filter. Selection retained: {selected}</p>}
    <div role="region" aria-label="Scrollable ledger table" tabIndex={0} className="ledger-scroll" style={{ overflowX: 'auto', maxWidth: '100%' }}><CardView body={[{ ...table, rows: shown, selected }]} open={onSelect} /></div>
    {pages > 1 && <nav aria-label="Ledger pages"><button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>Previous page</button><span>{`Page ${current + 1} of ${pages}`}</span><button type="button" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Next page</button></nav>}
    </div>
    {open && <section aria-label="Selected row detail" className="ledger-detail" ref={detailRef}>
      {detailBeside && <button type="button" className="ledger-back" onClick={() => onSelect('')}><span aria-hidden="true">‹</span>{backLabel}</button>}
      <p className="ledger-detail-title">{label !== undefined ? cellText(label) : selected}</p>
      <CardView body={blocks!} />
    </section>}
    </div>
  </section>
}

/** Observation-specific details; cell values come from the same public reading projection as the grid. */
export function LedgerEvidence({ snapshot, context }: { snapshot: ObservationSnapshot; context: ObservationContext }) {
  const key = pathKey(context.selected)
  const table = readingView.present(snapshot, context).flatMap(panel => panel.blocks).find((block): block is Table => block.kind === 'table')
  const row = table?.rows.find(item => item.key === key)
  const object = objectsIn(snapshot.content.tree).find(item => pathKey(item.path) === key)
  const reads = snapshot.evidence[key] ?? []
  return <section aria-label="Ledger object evidence">
    <h2>Object evidence</h2><p className="ledger-path">Selected: {key || '(root)'}</p>
    <CardView body={[{ kind: 'facts', rows: [
      { label: 'Snapshot ID', value: snapshot.id }, { label: 'Captured at', value: snapshot.capturedAt },
      { label: 'Context time', value: context.at }, { label: 'Source mode', value: snapshot.provenance },
      ...(row?.cells.map((value, i) => ({ label: table?.head?.[i]?.label ?? `Column ${i + 1}`, value })) ?? []),
      ...(object?.place.meter ? [{ label: 'Raw value / capacity', value: `${object.place.meter.used ?? 'unknown'} / ${object.place.meter.of ?? 'unknown'} ${object.place.meter.unit}` }] : []),
    ] }]} />
    {!object && <p>Object is not represented in this snapshot. Selection retained.</p>}
    {object && !row && <p>This object has no row in the selected reading projection.</p>}
    {!reads.length && <p>Source or measurement time is not supplied. Unknown.</p>}
    {reads.map((read, i) => <details key={read.source + i} open><summary>{read.outcome} · {read.source}</summary><CardView body={[{ kind: 'facts', rows: [
      { label: 'Source', value: read.source }, { label: 'Outcome', value: read.outcome },
      { label: 'Evaluation time', value: read.evaluatedAt ?? 'Unknown (not scrape time)' },
      { label: 'Received at', value: read.receivedAt }, { label: 'Refresh deadline', value: read.expiresAt ?? 'Not supplied' },
      { label: 'Detail', value: read.detail ?? 'Not supplied' },
    ] }]} /></details>)}
  </section>
}
