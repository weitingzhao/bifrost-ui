import { statusOfWord, type StatusWord as OpsWord } from '../city/world'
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

/**
 * The chip's four words (and `info`) for the Ops vocabulary's seven. Source words are listed in one place, the table
 * in `city/world` (`statusOfWord`); this says only how its answer is shown here. Boundary and pending are not a
 * judgement of health, so the chip has no lamp for them: unknown.
 */
const CHIP: Record<OpsWord, StatusTone> = {
  ok: 'ok', warn: 'degraded', fail: 'failing', boundary: 'unknown', unknown: 'unknown', pending: 'unknown', info: 'info',
}

/**
 * One word from whatever a page or an API says: warn / warning → degraded; fail / failed / error / critical /
 * blocked → failing; pass / success / healthy → ok. Case and spaces do not matter. Anything else, empty or missing is
 * `unknown` — never `ok`.
 */
export function statusWordOf(word: string | null | undefined): StatusTone {
  return CHIP[statusOfWord(word)]
}
