/*
 * The lines' ledgers as the platform keeps them (the administration line's GET /api/v1/agentrt/ledger/lines and
 * /ledger/lines/{line}; through the engine as /engine/v1/agents?read=ledger-lines|ledger-line). Each line writes its
 * goals, standards and items; the platform computes every item's state from evidence (commits and their Work ids,
 * PROD releases, audit conclusions) in the world's seven words. The view draws what it is given and judges nothing:
 * no percentage, no state typed in; an item the platform could not measure is unknown, shown as "unmeasured".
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
}
export type LedgerLines = { lines: LedgerLine[]; computed_at?: string; window?: string }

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
  evidence: LedgerEvidence[]
}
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
  computed_at: string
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
