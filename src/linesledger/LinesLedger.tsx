import { LedgerGrid } from '../ledger/Ledger'
import type { Block, Cell } from '../city/cards'
import { operatorTime } from '../city/clock'
import { COUNT_ORDER, countWord, lineWord, onOperatorClock, type LedgerItem, type LedgerLineDetail, type LedgerLines, type LedgerLiveness, type LedgerReading } from './model'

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
  /** Why the opened line's read failed (e.g. a misspelled line= gives 404). Said in its detail in place of "Reading…". */
  detailError?: string
  /** Where a commit or an audit conclusion opens in the host (an in-app address), or undefined. */
  evidenceHref?: (kind: string, ref: string) => string | undefined
}

const counts = (c: Partial<Record<string, number>>, done?: number): Cell => {
  const words = COUNT_ORDER.filter(w => (c[w] ?? 0) > 0).map(w => ({ text: `${countWord(w)} ${c[w]}`, tone: w }))
  if (done) words.push({ text: `done ${done}`, tone: 'pending' })
  return { lines: words, empty: 'no items' }
}

/** The thread's lamp and the platform's reason; the colour only when it is not ok. */
const liveCell = (l?: LedgerLiveness, written?: string): Cell => {
  // An older platform gives no liveness: the line's last ledger write is what is known of its thread.
  if (!l) return written ? { text: `wrote ${operatorTime(written)}`, title: written, sort: written } : { text: 'not read', tone: 'unknown', sort: '' }
  const loud = l.lamp !== 'ok'
  return { lines: [{ text: l.reason || l.lamp, ...(loud ? { tone: l.lamp } : {}) }, ...(l.unread ? [{ text: `${l.unread} unread`, tone: 'pending' as const }] : [])], sort: l.last_commit_at ?? '' }
}

const at = (iso: string | null | undefined) => (iso ? operatorTime(iso) : 'never')
const num = (v: number, unit?: string) => `${v}${unit ? ` ${unit}` : ''}`
const readingCell = (r?: LedgerReading): Cell => r
  ? { lines: [{ text: r.value == null ? 'not given' : `${num(r.value, r.unit)} (target ${num(r.target, r.unit)})`, tone: r.status }, { text: `${r.source} ${r.name}${r.reason ? ` · ${r.reason}` : ''}`, tone: 'pending' as const }] }
  : { text: 'by audit', tone: 'pending' }

/** A short name for an evidence ref: `bifrost-platform@<sha>` is `platform 321e0b7`; `sha256:<hex>` keeps 7 hex. */
function shortRef(ref: string): string {
  const at = ref.indexOf('@')
  if (at > 0) return `${ref.slice(0, at).replace(/^bifrost-/, '')} ${ref.slice(at + 1, at + 8)}`
  if (ref.startsWith('sha256:')) return ref.slice(0, 14)
  return ref.length > 16 ? `${ref.slice(0, 15)}…` : ref
}

/** Inside one line's detail its own ids drop the line's name (I12, not 0-foundation-decouple/I12); another line's stay whole. */
const own = (id: string, line: string) => id.startsWith(line + '/') ? id.slice(line.length + 1) : id

function itemRows(items: LedgerItem[], line: string, href?: LinesLedgerProps['evidenceHref']) {
  return items.map(it => ({
    key: it.id, title: it.text || undefined,
    cells: [
      { lines: [own(it.id, line), ...(it.work.length ? [{ text: it.work.join(' '), tone: 'pending' as const }] : [])] },
      it.title,
      { lines: it.evidence.slice(0, 3).map(e => ({ text: `${e.kind} ${shortRef(e.ref)} · ${operatorTime(e.at)}`, tone: 'pending' as const, title: href?.(e.kind, e.ref) ?? e.ref })), empty: '—', more: Math.max(0, it.evidence.length - 3) },
      // Last, so the platform's reason (a wait, an audit's word) wraps instead of widening the table.
      { lines: [{ text: countWord(it.status), tone: it.status }, { text: onOperatorClock(it.status_reason, iso => operatorTime(iso)), title: it.status_reason, tone: 'pending' as const }] },
    ] as Cell[],
  }))
}

/** The opened line: its goals, standards (with version), items with their computed state, and changed references. */
function lineBlocks(d: LedgerLineDetail, href?: LinesLedgerProps['evidenceHref']): Block[] {
  const blocks: Block[] = []
  const l = d.liveness
  blocks.push({ kind: 'facts', rows: [
    { label: 'Goals', value: { lines: d.goals.length ? d.goals.map(g => `${own(g.id, d.id)} ${g.title}`) : [], empty: 'none written' } },
    ...(l ? [
      { label: 'Thread', value: { lines: [{ text: l.reason || l.lamp, ...(l.lamp !== 'ok' ? { tone: l.lamp } : {}) }, ...(l.thread ? [{ text: l.thread, tone: 'pending' as const }] : [])] } },
      { label: 'Last', value: { lines: [`commit ${at(l.last_commit_at)}`, `mail read ${at(l.last_mail_read_at)}${l.unread ? ` · ${l.unread} unread` : ''}`, `ledger ${at(l.last_ledger_at)}`] } },
    ] : []),
    ...(d.done ? [{ label: 'Done', value: d.done.count ? String(d.done.count) : { text: 'none yet', tone: 'pending' as const } }] : []),
    { label: 'Computed', value: operatorTime(d.computed_at) },
  ] as Extract<Block, { kind: 'facts' }>['rows'] })
  if (d.refs.length) blocks.push({ kind: 'table', head: [{ label: 'Item' }, { label: 'Changed standard' }], rows: d.refs.map(r => ({
    key: `${r.item}>${r.standard}`, cells: [own(r.item, d.id), { text: `${own(r.standard, d.id)}: read at v${r.version_seen}, now v${r.version_now}`, tone: 'warn' }] as Cell[],
  })) })
  blocks.push({ kind: 'table', head: [{ label: 'Standard' }, { label: 'Title' }, { label: 'Reading now' }, { label: 'Changed' }, { label: 'Measured by' }], empty: 'No standards written', rows: d.standards.map(s => ({
    key: s.id, title: s.text || undefined, cells: [`${own(s.id, d.id)} v${s.version}`, s.title, readingCell(s.reading), operatorTime(s.changed_at), s.measure] as Cell[],
  })) })
  blocks.push({ kind: 'table', head: [{ label: 'Item · work' }, { label: 'Title' }, { label: 'Evidence' }, { label: 'State' }], empty: 'No open items', rows: itemRows(d.items, d.id, href) })
  const handed = [...(d.handed_out ?? []).map(it => ({ it, way: `to ${it.handed_to?.line ?? '?'}`, when: it.handed_to?.at })), ...(d.handed_in ?? []).map(it => ({ it, way: `from ${it.line ?? '?'}`, when: it.since }))]
  if (handed.length) blocks.push({ kind: 'table', head: [{ label: 'Handed' }, { label: 'Item' }, { label: 'State' }, { label: 'When' }], rows: handed.map(({ it, way, when }) => ({
    key: `${way}>${it.id}`, cells: [way, `${own(it.id, d.id)} ${it.title}`, { text: countWord(it.status), tone: it.status }, when ? operatorTime(when) : '—'] as Cell[],
  })) })
  if (d.decided?.length) blocks.push({ kind: 'table', head: [{ label: 'Decided not to do' }, { label: 'Why' }, { label: 'Look again when' }], rows: d.decided.map(it => ({
    key: it.id, cells: [`${own(it.id, d.id)} ${it.title}`, it.text || '—', it.revisit || '—'] as Cell[],
  })) })
  if (d.done?.recent.length) blocks.push({ kind: 'table', head: [{ label: 'Done lately' }, { label: 'Title' }, { label: 'Since' }], rows: d.done.recent.map(it => ({
    key: it.id, cells: [own(it.id, d.id), it.title, { text: operatorTime(it.since), title: it.since, sort: it.since }] as Cell[],
  })) })
  return blocks
}

/**
 * Every line's ledger on one page: each line's goal and its items counted by the state the platform computed;
 * open a line for its standards and items. No percentage anywhere; an item not measured says so.
 */
export function LinesLedger({ lines, selected, onSelect, detail, errors = [], detailError, evidenceHref }: LinesLedgerProps) {
  const list = Array.isArray(lines?.lines) ? lines.lines : []
  const table: Extract<Block, { kind: 'table' }> = {
    kind: 'table',
    head: [{ label: 'Line' }, { label: 'Items' }, { label: 'Thread' }, { label: 'Last evidence' }, { label: 'Goal' }],
    empty: lines ? 'No line has written its ledger yet' : 'Reading…',
    rows: list.map(l => {
      const word = lineWord(l.counts ?? {})
      // The line's name takes a colour only when something stopped (fail, warn); otherwise it reads as plain text.
      const loud = word === 'fail' || word === 'warn' ? word : undefined
      return {
        key: l.id, open: l.id, tone: loud,
        cells: [
          { lines: [{ text: l.id, ...(loud ? { tone: loud } : {}) }, ...(l.thread_title ? [{ text: l.thread_title, tone: 'pending' as const }] : [])] },
          counts(l.counts ?? {}, l.done),
          liveCell(l.liveness, l.last_write_at),
          l.last_evidence_at ? { text: operatorTime(l.last_evidence_at), title: l.last_evidence_at, sort: l.last_evidence_at } : { text: 'none', tone: 'unknown', sort: '' },
          // Last: the one column that wraps, so a long goal never pushes the times off the screen.
          l.goal || { text: 'no goal written', tone: 'unknown' },
        ] as Cell[],
      }
    }),
  }
  const scope = `the lines' ledgers the platform keeps; each item's state computed from commits, PROD releases and audit conclusions${lines?.window ? ` (commits read: ${lines.window})` : ''}${lines?.computed_at ? `, at ${operatorTime(lines.computed_at)}` : ''}; nothing typed in`
  return <section aria-label="Lines' ledgers" style={{ minWidth: 0 }}>
    {errors.map(e => <p key={e} role="alert" style={{ margin: '0 0 8px' }}>{e}</p>)}
    <LedgerGrid table={table} selected={selected} onSelect={onSelect} scope={scope} detailBeside backLabel="All lines"
      detail={key => key === detail?.id ? lineBlocks(detail, evidenceHref)
        : detailError && key === selected ? [{ kind: 'note', text: `This line could not be read: ${detailError}`, tone: 'fail' }]
        : [{ kind: 'note', text: 'Reading this line…', tone: 'pending' }]} />
  </section>
}
