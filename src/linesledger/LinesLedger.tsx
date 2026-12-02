import { LedgerGrid } from '../ledger/Ledger'
import type { Block, Cell } from '../city/cards'
import { operatorTime } from '../city/clock'
import { COUNT_ORDER, countWord, lineWord, type LedgerItem, type LedgerLineDetail, type LedgerLines } from './model'

export type LinesLedgerProps = {
  /** GET …/ledger/lines, or null before the first answer. */
  lines: LedgerLines | null
  /** The opened line (its id), kept by the host. */
  selected: string
  onSelect: (id: string) => void
  /** GET …/ledger/lines/{selected}, or null while it is read or when nothing is opened. */
  detail: LedgerLineDetail | null
  /** Why a read failed, said above what was read (never drawn as an empty ledger). */
  errors?: string[]
  /** Where a commit or an audit conclusion opens in the host (an in-app address), or undefined. */
  evidenceHref?: (kind: string, ref: string) => string | undefined
}

const counts = (c: Partial<Record<string, number>>): Cell => {
  const words = COUNT_ORDER.filter(w => (c[w] ?? 0) > 0).map(w => ({ text: `${countWord(w)} ${c[w]}`, tone: w }))
  return { lines: words, empty: 'no items' }
}

function itemRows(items: LedgerItem[], href?: LinesLedgerProps['evidenceHref']) {
  return items.map(it => ({
    key: it.id, title: it.text || undefined,
    cells: [
      { lines: [it.id, ...(it.work.length ? [{ text: it.work.join(' '), tone: 'pending' as const }] : [])] },
      it.title,
      { lines: [{ text: countWord(it.status), tone: it.status }, { text: it.status_reason, tone: 'pending' as const }] },
      { lines: it.evidence.slice(0, 3).map(e => ({ text: `${e.kind} ${e.ref.slice(0, 12)} · ${operatorTime(e.at)}`, tone: 'pending' as const, title: href?.(e.kind, e.ref) ?? e.ref })), empty: '—', more: Math.max(0, it.evidence.length - 3) },
    ] as Cell[],
  }))
}

/** The opened line: its goals, standards (with version), items with their computed state, and changed references. */
function lineBlocks(d: LedgerLineDetail, href?: LinesLedgerProps['evidenceHref']): Block[] {
  const blocks: Block[] = []
  blocks.push({ kind: 'facts', rows: [
    { label: 'Goals', value: { lines: d.goals.length ? d.goals.map(g => `${g.id} ${g.title}`) : [], empty: 'none written' } },
    { label: 'Computed', value: operatorTime(d.computed_at) },
  ] })
  if (d.refs.length) blocks.push({ kind: 'table', head: [{ label: 'Item' }, { label: 'Changed standard' }], rows: d.refs.map(r => ({
    key: `${r.item}>${r.standard}`, cells: [r.item, { text: `${r.standard}: read at v${r.version_seen}, now v${r.version_now}`, tone: 'warn' }] as Cell[],
  })) })
  blocks.push({ kind: 'table', head: [{ label: 'Standard' }, { label: 'Title' }, { label: 'Measured by' }, { label: 'Changed' }], empty: 'No standards written', rows: d.standards.map(s => ({
    key: s.id, title: s.text || undefined, cells: [`${s.id} v${s.version}`, s.title, s.measure, operatorTime(s.changed_at)] as Cell[],
  })) })
  blocks.push({ kind: 'table', head: [{ label: 'Item · work' }, { label: 'Title' }, { label: 'State' }, { label: 'Evidence' }], empty: 'No items written', rows: itemRows(d.items, href) })
  return blocks
}

/**
 * Every line's ledger on one page: each line's goal and its items counted by the state the platform computed;
 * open a line for its standards and items. No percentage anywhere; an item not measured says so.
 */
export function LinesLedger({ lines, selected, onSelect, detail, errors = [], evidenceHref }: LinesLedgerProps) {
  const list = Array.isArray(lines?.lines) ? lines.lines : []
  const table: Extract<Block, { kind: 'table' }> = {
    kind: 'table',
    head: [{ label: 'Line' }, { label: 'Goal' }, { label: 'Items' }, { label: 'Last evidence' }, { label: 'Last written' }],
    empty: lines ? 'No line has written its ledger yet' : 'Reading…',
    rows: list.map(l => {
      const word = lineWord(l.counts ?? {})
      // The line's name takes a colour only when something stopped (fail, warn); otherwise it reads as plain text.
      const loud = word === 'fail' || word === 'warn' ? word : undefined
      return {
        key: l.id, open: l.id, tone: loud,
        cells: [
          { lines: [{ text: l.id, ...(loud ? { tone: loud } : {}) }, ...(l.thread_title ? [{ text: l.thread_title, tone: 'pending' as const }] : [])] },
          l.goal || { text: 'no goal written', tone: 'unknown' },
          counts(l.counts ?? {}),
          l.last_evidence_at ? { text: operatorTime(l.last_evidence_at), title: l.last_evidence_at, sort: l.last_evidence_at } : { text: 'none', tone: 'unknown', sort: '' },
          l.last_write_at ? { text: operatorTime(l.last_write_at), title: l.last_write_at, sort: l.last_write_at } : { text: '—', sort: '' },
        ] as Cell[],
      }
    }),
  }
  const scope = `the lines' ledgers the platform keeps; each item's state computed from commits, PROD releases and audit conclusions${lines?.window ? ` (commits read: ${lines.window})` : ''}${lines?.computed_at ? `, at ${operatorTime(lines.computed_at)}` : ''}; nothing typed in`
  return <section aria-label="Lines' ledgers" style={{ minWidth: 0 }}>
    {errors.map(e => <p key={e} role="alert" style={{ margin: '0 0 8px' }}>{e}</p>)}
    <LedgerGrid table={table} selected={selected} onSelect={onSelect} scope={scope}
      detail={key => key === detail?.id ? lineBlocks(detail, evidenceHref) : [{ kind: 'note', text: 'Reading this line…', tone: 'pending' }]} />
  </section>
}
