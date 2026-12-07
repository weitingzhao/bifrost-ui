import { LedgerGrid } from '../ledger/Ledger'
import { CardView } from '../city/CardView'
import type { Block, Cell } from '../city/cards'
import { operatorTime } from '../city/clock'
import { COUNT_ORDER, byGoal, countWord, lineWord, onOperatorClock, type LedgerItem, type LedgerLine, type LedgerLineDetail, type LedgerLines, type LedgerLiveness, type LedgerNorthStar, type LedgerProgress, type LedgerReading, type LedgerRollup } from './model'
import type { Word } from '../city/cards'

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
  /** GET …/ledger/north-star, drawn above the lines; null while read; absent on a platform without it (nothing drawn). */
  northStar?: LedgerNorthStar | null
  /** Why the north-star read failed, said in its place. */
  northStarError?: string
  /** Why the opened line's read failed (e.g. a misspelled line= gives 404). Said in its detail in place of "Reading…". */
  detailError?: string
  /** Where a commit or an audit conclusion opens in the host (an in-app address), or undefined. */
  evidenceHref?: (kind: string, ref: string) => string | undefined
  /**
   * Where a line's own page opens in the host (an in-app address: Console's delivery page, 10-cockpit/I38), or
   * undefined. Given, the line's name leads there and a small "Items here" button still opens its ledger on this page.
   */
  lineHref?: (line: string) => string | undefined
}

/** A bar for a share the platform gave in percent: the same number the words say, out of 100. */
const shareMeter = (p: number) => ({ done: p, of: 100 })

const DELIVERED_TITLE = 'items whose commits delivered them, of all items (delivery only, not verification)'

/**
 * The rollup's main number: items delivered of all items and the platform's share, with that share as the bar
 * (I94: delivery and verification read apart). Nothing without items_total; no share, no bar (items not read yet).
 */
function delivered(r?: LedgerRollup): Exclude<Word, string | number> | undefined {
  if (typeof r?.items_total !== 'number' || r.items_total <= 0) return undefined
  const p = typeof r.percent_delivered === 'number' ? r.percent_delivered : undefined
  return { text: `${r.items_delivered ?? 0} of ${r.items_total} delivered${p !== undefined ? ` · ${p}%` : ''}`, title: DELIVERED_TITLE, ...(p !== undefined ? { meter: shareMeter(p), sort: p } : {}) }
}

const counts = (c: Partial<Record<string, number>>, done?: number, r?: LedgerRollup): Cell => {
  const words: Word[] = COUNT_ORDER.filter(w => (c[w] ?? 0) > 0).map(w => ({ text: `${countWord(w)} ${c[w]}`, tone: w }))
  if (done) words.push({ text: `done ${done}`, tone: 'pending' })
  // Commits on PROD are said in words only: the bar is the share of items done, so the row's words and bar agree.
  if (r?.commits_total) words.unshift({ text: `${r.commits_done ?? 0}/${r.commits_total} commits on PROD` })
  const main = delivered(r)
  if (main) words.unshift(main)
  return { lines: words, empty: 'no items' }
}

/** The thread's lamp and the platform's reason; the colour only when it is not ok. */
const liveCell = (l?: LedgerLiveness, written?: string, review?: Word): Cell => {
  // An older platform gives no liveness: the line's last ledger write is what is known of its thread.
  if (!l) {
    const w: Word = written ? { text: `wrote ${operatorTime(written)}`, title: written, sort: written } : { text: 'not read', tone: 'unknown', sort: '' }
    return review !== undefined ? { lines: [w, review] } : w
  }
  const loud = l.lamp !== 'ok'
  return { lines: [{ text: l.reason || l.lamp, ...(loud ? { tone: l.lamp } : {}) }, ...(l.unread ? [{ text: `${l.unread} unread`, tone: 'pending' as const }] : []), ...(review !== undefined ? [review] : [])], sort: l.last_commit_at ?? '' }
}

/** How long since the line reviewed itself (the platform's whole days); a week or more stands out, never is said quietly (most lines). */
const STALE_REVIEW_DAYS = 7
function reviewWord(l: LedgerLine): Word | undefined {
  if (!('review_age_days' in l)) return undefined
  const d = l.review_age_days
  if (d == null) return { text: 'never reviewed itself', tone: 'unknown' }
  const text = d === 0 ? 'reviewed today' : `reviewed ${d} d ago`
  return { text, tone: d >= STALE_REVIEW_DAYS ? 'warn' : 'pending', ...(l.last_review_at ? { title: operatorTime(l.last_review_at) } : {}) }
}

/** What the platform picked as the line's thing to look at now, with its state and reason. */
function nowCell(l: LedgerLine): Cell {
  if (!('headline' in l)) return { text: 'not given', tone: 'unknown' }
  const h = l.headline
  if (!h) return { text: 'nothing waiting', tone: 'pending' }
  const loud = h.status === 'fail' || h.status === 'warn'
  return { lines: [{ text: h.title, ...(loud ? { tone: h.status } : {}) }, { text: `${countWord(h.status)} · ${onOperatorClock(h.status_reason, iso => operatorTime(iso))}`, tone: loud ? h.status : 'pending', title: h.id }] }
}

/** A unit the platform names in snake case, said in words: commits_on_prod is "commits on PROD". */
const unitWords = (u: string) => u.replace(/_/g, ' ').replace(/\bprod\b/i, 'PROD').replace(/\bstg\b/i, 'STG')

/**
 * An item's count as the platform computed it: x/y with a bar. Null (a wait, a note, an unmeasured item: no commits to
 * count) adds nothing, its state word already says what it is; absent (an older platform) says nothing either.
 */
function progressWord(it: { progress?: LedgerProgress | null }): Word[] {
  const p = it.progress
  if (!p || !(p.total > 0)) return []
  return [{ text: `${p.done}/${p.total} ${unitWords(p.unit)}`, meter: { done: p.done, of: p.total, tone: p.done >= p.total ? 'ok' : 'pending' } }]
}

/**
 * A wait's other half: the reason already says what and until when; this says since when and who is told past it,
 * so the reader sees whether the wait is theirs to chase. Nothing for a wait without a deadline (waiting_on only).
 */
function waitWord(it: Pick<LedgerItem, 'wait'>): Word[] {
  const w = it.wait
  if (!w) return []
  return [{ text: `since ${operatorTime(w.since)}${w.escalate_to ? ` · past it: ${w.escalate_to}` : ''}`, tone: 'pending' }]
}

/**
 * A goal's (or the line's, or all lines') sum as the platform computed it: items delivered of all and that share first,
 * with the bar, then commits done of all in words, then items done, open, not started and unmeasured.
 */
function rollupWords(r: LedgerRollup): { sub: Word; meter?: { done: number; of: number } } {
  const items = `${r.items_done} done · ${r.items_open} open${r.items_not_started ? ` · ${r.items_not_started} not started` : ''}${r.items_unknown ? ` · ${r.items_unknown} unmeasured` : ''}${r.items_unread ? ` · ${r.items_unread} not read yet` : ''}`
  const main = delivered(r)
  const commits = r.commits_total && r.commits_total > 0 ? `${r.commits_done ?? 0}/${r.commits_total} commits on PROD · ` : ''
  const text = `${main ? `${main.text} · ` : ''}${commits}items ${items}`
  // The bar is the delivered share only; with none given there is no bar, never one from commits or states.
  return { sub: main ? { text, title: DELIVERED_TITLE } : text, ...(main?.meter ? { meter: main.meter } : {}) }
}

const wordObj = (w: Word): Exclude<Word, string | number> => (typeof w === 'object' ? w : { text: w })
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

/** A text longer than this folds to its first lines (about three lines of a phone card). */
const FOLD_CHARS = 120

/** Inside one line's detail its own ids drop the line's name (I12, not 0-foundation-decouple/I12); another line's stay whole. */
const own = (id: string, line: string) => id.startsWith(line + '/') ? id.slice(line.length + 1) : id

function itemRows(items: LedgerItem[], line: string, href?: LinesLedgerProps['evidenceHref']) {
  return items.map(it => ({
    key: it.id,
    cells: [
      { lines: [own(it.id, line), ...(it.work.length ? [{ text: it.work.join(' '), tone: 'pending' as const }] : [])] },
      // The item's text in the cell itself, not only on hover (a phone has no hover).
      // Long texts show three lines and open on a tap (a phone card otherwise ran several screens).
      { lines: [it.title, ...(it.text ? [{ text: it.text, tone: 'pending' as const, fold: it.text.length > FOLD_CHARS }] : [])] },
      { lines: it.evidence.slice(0, 3).map(e => ({ text: `${e.kind} ${shortRef(e.ref)} · ${operatorTime(e.at)}`, tone: 'pending' as const, title: href?.(e.kind, e.ref) ?? e.ref })), empty: '—', more: Math.max(0, it.evidence.length - 3) },
      // Last, so the platform's reason (a wait, an audit's word) wraps instead of widening the table.
      { lines: [{ text: countWord(it.status), tone: it.status }, ...progressWord(it), { text: onOperatorClock(it.status_reason, iso => operatorTime(iso)), title: it.status_reason, tone: 'pending' as const }, ...waitWord(it)] },
    ] as Cell[],
  }))
}

/** The opened line: its open items under their goals, standards (with version), changed references, and what was handed, decided and done. */
function lineBlocks(d: LedgerLineDetail, href?: LinesLedgerProps['evidenceHref']): Block[] {
  const blocks: Block[] = []
  const l = d.liveness
  const total = d.rollup ? rollupWords(d.rollup) : undefined
  blocks.push({ kind: 'facts', rows: [
    ...(total ? [{ label: 'Progress', value: total.meter ? { ...wordObj(total.sub), meter: total.meter } : total.sub }] : []),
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
  // Open items under their goals, each goal a group that folds, with the platform's sum when it gives one.
  const head = [{ label: 'Item · work' }, { label: 'Title' }, { label: 'Evidence' }, { label: 'State' }]
  const groups = byGoal(d.goals, d.items)
  if (!groups.length) blocks.push({ kind: 'table', head, empty: 'No open items', rows: [] })
  for (const { goal, items } of groups) {
    const sum = goal?.rollup ? rollupWords(goal.rollup) : undefined
    blocks.push({
      kind: 'group',
      title: goal ? `${own(goal.id, d.id)} ${goal.title}` : 'Not under a goal',
      sub: sum?.sub ?? { text: `${items.length} open item${items.length === 1 ? '' : 's'}`, tone: 'pending' },
      ...(sum?.meter ? { meter: sum.meter } : {}),
      blocks: [
        ...(goal?.text ? [{ kind: 'note' as const, text: goal.text, tone: 'pending' as const }] : []),
        { kind: 'table', head, empty: 'No open items under this goal', rows: itemRows(items, d.id, href) },
      ],
    })
  }
  blocks.push({ kind: 'table', head: [{ label: 'Standard' }, { label: 'Title' }, { label: 'Reading now' }, { label: 'Changed' }, { label: 'Measured by' }], empty: 'No standards written', rows: d.standards.map(s => ({
    key: s.id, cells: [`${own(s.id, d.id)} v${s.version}`, { lines: [s.title, ...(s.text ? [{ text: s.text, tone: 'pending' as const, fold: s.text.length > FOLD_CHARS }] : [])] }, readingCell(s.reading), operatorTime(s.changed_at), s.measure] as Cell[],
  })) })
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
 * The north star as blocks: the goal, then one group per rung in order. A rung's title carries the platform's state; the
 * bar is its linked items' rollup (work toward it, which never reaches it on its own); only the next rung is open.
 */
export function northStarBlocks(ns: LedgerNorthStar): Block[] {
  const rungs = Array.isArray(ns.rungs) ? ns.rungs : []
  const blocks: Block[] = [{ kind: 'note', text: ns.statement }]
  for (const r of rungs) {
    const st = r.state?.status ?? 'unknown'
    const isNext = r.id === ns.next
    const sum = r.linked?.length && r.rollup ? rollupWords(r.rollup) : undefined
    blocks.push({
      kind: 'group',
      title: `${isNext ? 'Next · ' : ''}${r.id} ${r.title}`,
      tone: st === 'ok' || st === 'warn' || st === 'fail' ? st : isNext ? 'info' : undefined,
      // The platform's reason may already open with the word ("unmeasured: …"); say it once.
      sub: { text: (r.state?.status_reason ?? '').startsWith(countWord(st)) ? r.state.status_reason : `${countWord(st)} · ${r.state?.status_reason ?? ''}`, tone: st === 'ok' ? 'ok' : 'pending' },
      ...(sum?.meter ? { meter: sum.meter } : {}),
      folded: !isNext,
      blocks: [
        { kind: 'facts', rows: [
          { label: 'Accumulates', value: r.accumulates },
          { label: 'Breakthrough', value: r.breakthrough },
          ...(r.state?.evidence?.length ? [{ label: 'Audit', value: { lines: r.state.evidence.map(e => ({ text: `${e.note ?? e.kind} · ${operatorTime(e.at)}`, title: e.ref })) } }] : []),
        ] },
        { kind: 'table', head: [{ label: 'Linked item' }, { label: 'Title' }, { label: 'State' }], empty: 'No ledger item linked yet', rows: (r.linked ?? []).map(it => ({
          key: it.id, cells: [it.id, it.title, { lines: [{ text: countWord(it.status), tone: it.status }, ...progressWord(it)] }] as Cell[],
        })) },
      ],
    })
  }
  if (!rungs.length) blocks.push({ kind: 'note', text: 'No rung written', tone: 'unknown' })
  blocks.push({ kind: 'note', text: `Computed ${operatorTime(ns.computed_at)}; a rung is reached only by the audit's conclusion. No overall share.`, tone: 'pending' })
  return blocks
}

/** All lines summed as the platform computed it (GET …/ledger/lines `rollup`): the page's one overall share. */
function totalBlocks(r: LedgerRollup): Block[] {
  const t = rollupWords(r)
  return [{ kind: 'facts', rows: [{ label: 'All lines', value: t.meter ? { ...wordObj(t.sub), meter: t.meter } : t.sub }] }]
}

/**
 * Every line's ledger on one page: each line's goal, the item the platform picked as needing a look now, and its items
 * counted by the state the platform computed; a line's name leads to its own page in the host (lineHref) and "Items
 * here" opens its items under their goals and its standards on this page (without lineHref the name opens it). Shares
 * are drawn only as the platform computed them; an item not measured says so.
 */
export function LinesLedger({ lines, selected, onSelect, detail, errors = [], detailError, evidenceHref, lineHref, northStar, northStarError }: LinesLedgerProps) {
  const list = Array.isArray(lines?.lines) ? lines.lines : []
  const table: Extract<Block, { kind: 'table' }> = {
    kind: 'table',
    head: [{ label: 'Line' }, { label: 'Now' }, { label: 'Items' }, { label: 'Thread' }, { label: 'Last evidence' }, { label: 'Goal' }],
    empty: lines ? 'No line has written its ledger yet' : 'Reading…',
    openLabel: 'Items here',
    rows: list.map(l => {
      const word = lineWord(l.counts ?? {})
      // The line's name takes a colour only when something stopped (fail, warn); otherwise it reads as plain text.
      const loud = word === 'fail' || word === 'warn' ? word : undefined
      return {
        key: l.id, open: l.id, tone: loud, ...(lineHref?.(l.id) ? { href: lineHref(l.id) } : {}),
        cells: [
          { lines: [{ text: l.id, ...(loud ? { tone: loud } : {}) }, ...(l.thread_title ? [{ text: l.thread_title, tone: 'pending' as const }] : [])] },
          nowCell(l),
          counts(l.counts ?? {}, l.done, l.rollup),
          liveCell(l.liveness, l.last_write_at, reviewWord(l)),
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
    {(northStar !== undefined || northStarError) && <section aria-label="North star" className="ledger-grid ledger-northstar">
      <h2 className="ledger-northstar-title">North star</h2>
      {northStarError ? <p role="alert" className="g2-card-note g2-fail">The north star could not be read: {northStarError}</p>
        : northStar ? <CardView body={northStarBlocks(northStar)} />
        : <p className="g2-card-note g2-unknown">Reading…</p>}
    </section>}
    {lines?.rollup && <section aria-label="All lines" className="ledger-grid ledger-total">
      <CardView body={totalBlocks(lines.rollup)} />
    </section>}
    <LedgerGrid table={table} selected={selected} onSelect={onSelect} scope={scope} detailBeside backLabel="All lines"
      detail={key => key === detail?.id ? lineBlocks(detail, evidenceHref)
        : detailError && key === selected ? [{ kind: 'note', text: `This line could not be read: ${detailError}`, tone: 'fail' }]
        : [{ kind: 'note', text: 'Reading this line…', tone: 'pending' }]} />
  </section>
}
