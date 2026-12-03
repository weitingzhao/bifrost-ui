import type { Exchange, CommunicationSnapshot, LettersCoverage } from './model'

/**
 * The platform's letters read (GET /api/v1/agentrt/letters, or the engine's /engine/v1/agents?read=letters, which
 * passes it through): every letter between agents in a window, its text masked for secrets there, and for an ask
 * whether an answer came and how long it waited. The page never measures a wait or decides an answer itself.
 */
export type LetterRow = {
  message_id: string; from: string; to: string; kind: string; type?: string
  summary?: string; text: string; redacted?: boolean; reply_to?: string; about?: string[]
  at: string; read_at: string | null; answered_at: string | null; waited_seconds: number | null
}
export type LettersRead = { letters: LetterRow[]; read_at: string; note?: string }
/** The window the page asks for: the read's longest (a week) and largest (500 letters). */
export const LETTERS_DAYS = 7
export const LETTERS_LIMIT = 500

const ev = (id: string, at: string, actor?: string) => ({ id, source: 'agentrt/letters', at, ...(actor ? { actor } : {}) })

/**
 * The snapshot with the letters read laid over it: a letter the ledger window already has gains its kind, text,
 * answer and wait; one it does not have joins as sent (and ACKed when read). A failed or pending read is said in
 * `letters`, and no letter is then given a text, an answer or a wait.
 */
export function withLetters(snapshot: CommunicationSnapshot, read: LettersRead | undefined, state: { error?: unknown; since?: string; limit?: number } = {}): CommunicationSnapshot {
  const limit = state.limit ?? LETTERS_LIMIT
  if (!read) {
    const letters: LettersCoverage = state.error
      ? { state: 'error', note: 'The letters read failed: ' + String((state.error as Error)?.message ?? state.error), limit, count: 0, ...(state.since ? { since: state.since } : {}) }
      : { state: 'loading', note: 'Reading letters…', limit, count: 0, ...(state.since ? { since: state.since } : {}) }
    return { ...snapshot, letters }
  }
  const byId = new Map(snapshot.exchanges.map(x => [x.channel + ':' + x.id, x]))
  const out = new Map(byId)
  for (const l of read.letters) {
    const key = 'message:' + l.message_id
    const known = byId.get(key)
    const stages: Exchange['stages'] = known ? known.stages : { sent: [ev('letters:' + l.message_id, l.at, l.from)], ...(l.read_at ? { acknowledged: [ev('letters:' + l.message_id + ':read', l.read_at, l.to)] } : {}) }
    out.set(key, {
      ...(known ?? { id: l.message_id, channel: 'message' as const, label: l.kind }),
      from: known?.from ?? l.from, to: known?.to ?? l.to, stages,
      kind: l.kind, ...(l.type ? { type: l.type } : {}),
      ...(l.summary ? { summary: l.summary } : {}),
      text: l.text, redacted: !!l.redacted,
      ...(l.reply_to ? { replyTo: l.reply_to } : {}),
      ...(l.about?.length ? { about: l.about } : {}),
      answeredAt: l.answered_at, waitedSeconds: l.waited_seconds,
    })
  }
  const exchanges = [...out.values()].sort((a, b) => lastSeen(b).localeCompare(lastSeen(a)))
  return { ...snapshot, exchanges, letters: { state: 'ready', note: read.note ?? '', readAt: read.read_at, limit, count: read.letters.length, ...(state.since ? { since: state.since } : {}) } }
}
const lastSeen = (x: Exchange) => Object.values(x.stages).flat().map(e => e!.at).sort().at(-1) ?? ''

/** An open ask: the read measured its wait and no answer came. */
export const isWaiting = (x: Exchange) => x.channel === 'message' && x.waitedSeconds != null && x.answeredAt === null
/** The open asks, those to the Owner first, then the longest waiting first. */
export function waitingOn(exchanges: readonly Exchange[], owner = 'owner'): { toOwner: Exchange[]; others: Exchange[] } {
  const open = exchanges.filter(isWaiting).sort((a, b) => (b.waitedSeconds ?? 0) - (a.waitedSeconds ?? 0))
  return { toOwner: open.filter(x => x.to === owner), others: open.filter(x => x.to !== owner) }
}
/** An ask or decide whose wait the read does not measure. */
export const waitNotMeasured = (x: Exchange) => x.waitedSeconds == null && (x.kind === 'ask' || x.type === 'ask' || x.type === 'decide')

/** A wait for people: 45 min, 3 h 12 min, 2 d 4 h. */
export function waitText(seconds: number): string {
  const m = Math.floor(seconds / 60), h = Math.floor(m / 60), d = Math.floor(h / 24)
  if (d) return d + ' d' + (h % 24 ? ' ' + (h % 24) + ' h' : '')
  if (h) return h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')
  return Math.max(m, 0) + ' min'
}

/**
 * What a letter is called on a card or a heading: the sender's summary, else the first line of the masked body the
 * read returned, else its label (the letter type). Letters relayed from the bus carry no summary, and every card
 * read "note".
 */
export function letterHeadline(x: Pick<Exchange, 'summary' | 'text' | 'label'>): string {
  if (x.summary) return x.summary
  const line = x.text?.split('\n').map(l => l.trim()).find(Boolean)
  if (line) return line.length > 120 ? line.slice(0, 119) + '…' : line
  return x.label
}

export type LetterThread = { key: string; letters: Exchange[]; open?: Exchange; answered: boolean }
/**
 * The letters grouped by what the read says they belong to: the first topic (about), else the first letter of its
 * reply_to chain. A letter with neither is a thread of its own. Nothing is grouped by title or by time.
 */
export function threadsOf(exchanges: readonly Exchange[]): LetterThread[] {
  const letters = exchanges.filter(x => x.channel === 'message')
  const byId = new Map(letters.map(x => [x.id, x]))
  const root = (x: Exchange) => { let r = x; const seen = new Set<string>(); while (r.replyTo && byId.has(r.replyTo) && !seen.has(r.id)) { seen.add(r.id); r = byId.get(r.replyTo)! } return r }
  const keyOf = (x: Exchange): string => { const r = root(x); return r.about?.[0] ? 'about:' + r.about[0] : x.about?.[0] ? 'about:' + x.about[0] : 'letter:' + r.id }
  const groups = new Map<string, Exchange[]>()
  for (const x of letters) { const k = keyOf(x); groups.set(k, [...(groups.get(k) ?? []), x]) }
  return [...groups].map(([key, ls]) => {
    const sorted = [...ls].sort((a, b) => firstSeen(a).localeCompare(firstSeen(b)))
    const open = sorted.filter(isWaiting).sort((a, b) => (b.waitedSeconds ?? 0) - (a.waitedSeconds ?? 0))[0]
    return { key, letters: sorted, ...(open ? { open } : {}), answered: !open && sorted.some(x => !!x.answeredAt) }
  }).sort((a, b) => lastSeen(b.letters.at(-1)!).localeCompare(lastSeen(a.letters.at(-1)!)))
}
const firstSeen = (x: Exchange) => Object.values(x.stages).flat().map(e => e!.at).sort()[0] ?? ''
