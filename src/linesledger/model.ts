/*
 * The lines' ledgers as the platform keeps them (the administration line's GET /api/v1/agentrt/ledger/lines and
 * /ledger/lines/{line}; through the engine as /engine/v1/agents?read=ledger-lines|ledger-line). Each line writes its
 * goals, standards and items; the platform computes every item's state from evidence (commits and their Work ids,
 * PROD releases, audit conclusions) in the world's seven words. The view draws what it is given and judges nothing:
 * no percentage, no state typed in; an item the platform could not measure is unknown, shown as "unmeasured".
 */

import type { StatusWord } from '../city/world'

/** One line on the all-lines page. Fields after `last_write_at` come with the platform's next step and may be absent. */
export type LedgerLine = {
  id: string
  goal: string
  counts: Partial<Record<StatusWord, number>>
  unmeasured: number
  items?: number
  last_evidence_at: string | null
  last_write_at?: string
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
  version: number
  since: string
  status: StatusWord
  status_reason: string
  evidence: LedgerEvidence[]
}
export type LedgerStandard = { id: string; version: number; title: string; text?: string; measure: string; parent?: string; changed_at: string }
export type LedgerRef = { item: string; standard: string; version_seen: number; version_now: number }
export type LedgerLineDetail = {
  id: string
  goal: string
  goals: LedgerItem[]
  standards: LedgerStandard[]
  items: LedgerItem[]
  refs: LedgerRef[]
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
