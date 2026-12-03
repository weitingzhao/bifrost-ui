/**
 * The name shown for a member nobody named (its label is its raw id): a session id becomes "Session" and its first
 * eight characters, a `seat:` or `roster:` id its seat name; anything else stays as it is. The full id stays on the member.
 */
export function shortName(id: string): string {
  const session = /^thread:(?:local_)?([0-9a-f]{8})[0-9a-f-]*$/i.exec(id)
  if (session) return 'Session ' + session[1]
  if (id.startsWith('seat:') && id.length > 5) return id.slice(5)
  if (id.startsWith('roster:') && id.length > 7) return id.slice(7)
  return id
}

/**
 * A member's name on a letter: the roster's label, or the short name when nobody named it (the label is missing or is its raw id).
 */
export function memberName(members: readonly { id: string; label: string }[], id: string | undefined, unknown: string): string {
  if (!id) return unknown
  const label = members.find(m => m.id === id)?.label
  return label && label !== id ? label : shortName(id)
}

/**
 * Why a read failed, in plain words, from its note (the source's own text stays in the note). Same wording as the Console's
 * plainReason; it only classifies the failure and does not judge the source.
 */
export function readFailure(note: string | undefined): string {
  const t = note ?? ''
  if (/\b401\b|token required|viewer token|unauthori[sz]ed|sign(ed)?[- ]in/i.test(t)) return 'needs a signed-in viewer'
  if (/\b403\b|forbidden|not allowed/i.test(t)) return 'this viewer may not read it'
  if (/SyntaxError|Unexpected token|not valid JSON/i.test(t)) return 'the source did not answer with data'
  if (/Failed to fetch|NetworkError|fetch failed|ECONN|unreachable/i.test(t)) return 'the source could not be reached'
  if (/timed? ?out|AbortError|aborted/i.test(t)) return 'the read timed out'
  if (/\b5\d\d\b/.test(t)) return 'the source reported an error'
  return 'the ledger read failed'
}

/** The tool a session runs in, as people call it (the roster's harness word otherwise; a person has none). */
export const toolName = (t?: string) => t === 'claude' ? 'Claude Code' : t === 'codex' ? 'Codex' : t === 'human' ? 'None (a person)' : t || ''

/**
 * A time as the operator's clock reads it: America/Chicago on a 24-hour clock, one format everywhere in Agents ("Nov 22, 16:42 CST";
 * with seconds where two stages can share a minute). An unreadable time is shown as it came.
 */
export function chicagoTime(at: string | number, opts: { seconds?: boolean } = {}): string {
  const t = new Date(at)
  if (Number.isNaN(t.getTime())) return String(at)
  return t.toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(opts.seconds ? { second: '2-digit' } : {}), timeZoneName: 'short' })
}
