import type { Reachability } from './StatusLamp'

/**
 * The status words, defined once (Console layout rules v0 §4.8): four words, four lamps — ok · degraded · failing ·
 * unknown (green · yellow · red · grey) — plus `info` for a fact that is not a status. `PageAnswer` and `StatusChip`
 * both read this table; pages map their own words through `statusWordOf`.
 */
export type StatusWord = 'ok' | 'degraded' | 'failing' | 'unknown'

/** A chip's tone: a status word, or `info` for a neutral fact. */
export type StatusTone = StatusWord | 'info'

export const STATUS_WORDS: readonly StatusWord[] = ['ok', 'degraded', 'failing', 'unknown']

/** The lamp each word lights (`StatusLamp`'s values). */
export const STATUS_LAMP: Record<StatusWord, Reachability> = {
  ok: 'ok',
  degraded: 'degraded',
  failing: 'fail',
  unknown: 'unknown',
}

// The colours are not here: `styles/patterns` maps `[data-sr-tone]` to the lamp tokens once, for every part.

const LEGACY: Record<string, StatusTone> = {
  ok: 'ok', pass: 'ok', passed: 'ok', success: 'ok', succeeded: 'ok', healthy: 'ok', green: 'ok', up: 'ok',
  degraded: 'degraded', degrade: 'degraded', warn: 'degraded', warning: 'degraded', yellow: 'degraded', amber: 'degraded',
  failing: 'failing', fail: 'failing', failed: 'failing', failure: 'failing', error: 'failing', critical: 'failing',
  red: 'failing', down: 'failing', blocked: 'failing',
  unknown: 'unknown', gray: 'unknown', grey: 'unknown', unread: 'unknown',
  info: 'info', neutral: 'info',
}

/**
 * One word from whatever a page or an API says: warn / warning → degraded; fail / failed / error / critical /
 * blocked → failing; pass / success / healthy → ok. Case and spaces do not matter. Anything else, empty or missing is
 * `unknown` — never `ok`.
 */
export function statusWordOf(word: string | null | undefined): StatusTone {
  if (word == null) return 'unknown'
  return LEGACY[word.trim().toLowerCase()] ?? 'unknown'
}
