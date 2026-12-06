/*
 * The lines' ledgers as the platform keeps them (the administration line's GET /api/v1/agentrt/ledger/lines and
 * /ledger/lines/{line}; through the engine as /engine/v1/agents?read=ledger-lines|ledger-line). Each line writes its
 * goals, standards and items; the platform computes every item's state from evidence (commits and their Work ids,
 * PROD releases, audit conclusions) in the world's seven words. The view draws what it is given and judges nothing:
 * no state typed in and no number of its own; a share is drawn only when the platform computed it (progress, rollup),
 * and an item the platform could not measure is unknown, shown as "unmeasured".
 */

import type { StatusWord } from '../city/world'

/**
 * Whether the line's thread is alive, read from what it leaves anyway (commits, mail read, status, ledger writes).
 * `lamp` is the platform's word (ok | warn | fail); the view does not judge it.
 */
export type LedgerLiveness = {
  thread?: string
  last_commit_at: string | null
  last_mail_read_at: string | null
  last_status_at: string | null
  last_ledger_at: string | null
  unread: number
  lamp: StatusWord
  reason: string
}

/** One line on the all-lines page. `done` and `liveness` came with the platform's second step and may be absent. */
export type LedgerLine = {
  id: string
  goal: string
  counts: Partial<Record<StatusWord, number>>
  unmeasured: number
  items?: number
  done?: number
  last_evidence_at: string | null
  last_write_at?: string
  liveness?: LedgerLiveness
  domain?: string
  seat?: string
  thread_title?: string
  /** The one item the platform picked as what this line needs looked at now (fail > warn > pending > wait > unmeasured); absent when only ok/info/done are left. */
  headline?: { id: string; title: string; status: StatusWord; status_reason: string; until?: string }
  /** The line's last self-review, and its age in whole days; null when it never reviewed itself. */
  last_review_at?: string | null
  review_age_days?: number | null
  rollup?: LedgerRollup
}
/** `rollup` (platform 8ed865fe on): every line's items summed, drawn as the page's one overall share. */
export type LedgerLines = { lines: LedgerLine[]; computed_at?: string; window?: string; rollup?: LedgerRollup }

export type LedgerEvidence = { kind: string; ref: string; at: string; note?: string; link?: string }
export type LedgerItem = {
  id: string
  kind: string
  title: string
  text?: string
  parent?: string
  standards: string[]
  work: string[]
  waiting_on?: string
  /** A wait with a deadline: what, since when, how long at most, who is told past it. */
  wait?: { what: string; since: string; max_minutes: number; escalate_to: string }
  /** The line an item was handed to, and when. */
  handed_to?: { line: string; at: string }
  /** A decided item (weighed, not done): when to look at it again. */
  revisit?: string
  /** An item handed in: the line it comes from. */
  line?: string
  dropped?: string
  version: number
  since: string
  status: StatusWord
  status_reason: string
  /** When a wait runs out (RFC 3339), as the platform computed it. */
  until?: string
  /** The platform's count for the item (e.g. commits on PROD); null when it could not measure it. Absent on older platforms. */
  progress?: LedgerProgress | null
  /** On a goal: what its items add up to, computed by the platform. */
  rollup?: LedgerRollup
  evidence: LedgerEvidence[]
}
export type LedgerProgress = { done: number; total: number; unit: string }
/**
 * A goal's (or a line's, or all lines') sum of its items: items done, open and unmeasured (counted apart, not open),
 * items by state, commits done of all. `items_delivered` of `items_total` are the items whose commits delivered them
 * (delivery only, apart from readings and audit), `percent_delivered` their share; null while items are not read yet.
 * `percent_done` is the platform's older share by its `rule` (it mixes in verification). The view never computes either.
 */
export type LedgerRollup = {
  items_done: number
  items_open: number
  items_unknown?: number
  /** Measured items with no evidence yet: counted as 0 done in the share. */
  items_not_started?: number
  /** Items whose state was not read on this page; while any is, there is no share. */
  items_unread?: number
  by_state?: Partial<Record<StatusWord, number>>
  commits_done?: number
  commits_total?: number
  percent_done?: number | null
  rule?: string
  /** Every item the rollup sums, unmeasured ones included. */
  items_total?: number
  /** Items whose commits delivered them: delivery only, not verification. */
  items_delivered?: number
  /** items_delivered of items_total in percent, one decimal; null when there are none or any is not read yet. */
  percent_delivered?: number | null
}
/**
 * GET …/ledger/north-star (ISSUE-126): the end goal and the capability ladder toward it. The texts are the platform's
 * file; every state is computed: a rung is ok only on the audit's 达到 for north-star/<id>, pending while its linked
 * items are worked on (their rollup), unknown when it links none. `next` is the first rung not reached ('' when all are).
 * There is no overall share on purpose.
 */
export type NorthStarRung = {
  id: string
  title: string
  accumulates: string
  breakthrough: string
  items: string[]
  state: { status: StatusWord; status_reason: string; evidence: LedgerEvidence[] }
  rollup: LedgerRollup
  linked: LedgerItem[]
}
export type LedgerNorthStar = { statement: string; ideal: string; rungs: NorthStarRung[]; next: string; computed_at: string }

/** A number the platform computes for a standard now: ok at or under the target, warn over it, unknown when not given. */
export type LedgerReading = { source: string; name: string; target: number; unit?: string; value: number | null; status: StatusWord; reason: string }
export type LedgerStandard = { id: string; version: number; title: string; text?: string; measure: string; parent?: string; changed_at: string; reading?: LedgerReading }
export type LedgerRef = { item: string; standard: string; version_seen: number; version_now: number }
export type LedgerLineDetail = {
  id: string
  goal: string
  goals: LedgerItem[]
  standards: LedgerStandard[]
  /** Open items; done ones come as a count and the latest few. */
  items: LedgerItem[]
  done?: { count: number; recent: LedgerItem[] }
  decided?: LedgerItem[]
  handed_out?: LedgerItem[]
  handed_in?: LedgerItem[]
  refs: LedgerRef[]
  liveness?: LedgerLiveness
  rollup?: LedgerRollup
  computed_at: string
}

/** Items under each goal, in the goals' order; items naming no goal (or a goal not on the line) come last, under null. */
export function byGoal(goals: LedgerItem[], items: LedgerItem[]): { goal: LedgerItem | null; items: LedgerItem[] }[] {
  const known = new Map(goals.map(g => [g.id, [] as LedgerItem[]]))
  const loose: LedgerItem[] = []
  for (const it of items) (it.parent && known.get(it.parent) || loose).push(it)
  const groups: { goal: LedgerItem | null; items: LedgerItem[] }[] = goals.map(g => ({ goal: g, items: known.get(g.id)! }))
  if (loose.length) groups.push({ goal: null, items: loose })
  return groups
}

/** The order a line's counts are said in: what needs a look first. "unknown" is said as "unmeasured". */
export const COUNT_ORDER: StatusWord[] = ['fail', 'warn', 'unknown', 'pending', 'boundary', 'info', 'ok']
export const countWord = (w: StatusWord) => (w === 'unknown' ? 'unmeasured' : w)

/** A line's lamp: its worst item (fail > warn > unknown > pending > boundary > info > ok); no items is unknown. */
export function lineWord(counts: Partial<Record<StatusWord, number>>): StatusWord {
  for (const w of COUNT_ORDER) if ((counts[w] ?? 0) > 0) return w
  return 'unknown'
}

/** A full ISO-8601 time with its zone (Z or ±hh:mm), as a platform writes one inside a sentence. */
const ISO_IN_TEXT = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})/g

/**
 * The platform's own sentence (a state's reason) with every full ISO time in it written on the operator's clock, so a
 * page never shows UTC beside Chicago times; the rest of the words stay as the platform wrote them.
 */
export function onOperatorClock(text: string, clock: (iso: string) => string): string {
  return text.replace(ISO_IN_TEXT, iso => clock(iso))
}
