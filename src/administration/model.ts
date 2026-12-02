/*
 * What reaches the Owner, read from the platform's approval records (GET /api/v1/readings/approvals, through the
 * engine as /engine/v1/agents?read=approval-readings) and the cards themselves (GET /api/v1/approvals?status=all).
 * The target: law tickets and the six classes only, daily cards 0. The page draws what the records say and judges
 * nothing a record does not carry: a card's class is what its maker declared, a card made before classes existed is
 * daily and says so.
 */

import type { StatusWord } from '../city/world'

/** The six classes that stay the Owner's, by key; the record's own `six_classes` names them when it carries them. */
export const SIX_CLASSES = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6'] as const
export type SixClass = (typeof SIX_CLASSES)[number]

/** One day's cards pushed to the Owner, by channel (card numbers). `six_by_class` is absent on older platforms. */
export type ToOwner = { law: number[]; six: number[]; daily: number[]; six_by_class?: Partial<Record<SixClass, number[]>> }

/** The part of the approval readings this page reads. */
export type TicketReadings = {
  as_of: string
  zone: string
  six_classes?: Partial<Record<SixClass, string>>
  days: { day: string; to_owner?: ToOwner }[]
  open: { number: number; action: string; requester?: string; holder: string; since: string; minutes?: number }[]
}

/** The part of one approval card this page reads (GET /api/v1/approvals). */
export type TicketCard = {
  number: number
  action: string
  status: string
  track?: string
  owner_class?: string
  summary?: string
  requester_thread?: string
  requester?: string
  created_at: string
  decided_at?: string
  decided_by?: string
}

/** Cards made before this time carry no class: the classes were not declared yet. */
export const CLASSES_DECLARED_FROM = '2026-11-24T04:28:00Z'

/** A card's status in the world's seven words: done is ok, waiting on someone is info, refused or expired is boundary. */
const CARD_WORD: Record<string, StatusWord> = {
  executed: 'ok', approved: 'info', pending: 'info', running: 'info', waiting: 'info',
  failed: 'fail', rejected: 'boundary', expired: 'boundary', withdrawn: 'boundary', unknown: 'unknown',
}
export const cardWord = (status: string): StatusWord => CARD_WORD[status.toLowerCase()] ?? 'unknown'

/** Who holds an open card now, as the record says it. */
export const HOLDER_LABEL: Record<string, string> = {
  owner: 'Owner', executor: 'Executor', waiting: 'Waiting', running: 'Running',
}
