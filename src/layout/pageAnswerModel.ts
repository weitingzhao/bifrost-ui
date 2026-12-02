import { VIEW_STATE_KINDS } from '../data-display/viewStateKinds'
import type { Reachability } from '../data-display/StatusLamp'
import { STATUS_LAMP, STATUS_WORDS, type StatusWord } from '../data-display/statusWords'

/**
 * What `PageAnswer` says, decided apart from how it is drawn (Console layout
 * rules v0 §4.1 · §4.8 · §4.9).
 *
 * Four status words, four lamps: ok · degraded · failing · unknown. A page
 * whose answer is not read yet, could not be read, needs a sign-in or is not
 * wired says so in `ViewState`'s words with the grey lamp and the word
 * `unknown` — never `ok`, whatever status was passed. `stale` keeps the
 * last answer and its status, and says the refresh failed.
 */
export type PageAnswerStatus = StatusWord

/** The non-ready states a page's answer can be in; `ViewState`'s kinds that fit a whole page. */
export type PageAnswerView = 'loading' | 'failed' | 'stale' | 'signedout' | 'notwired'

/** The words and lamps live in `data-display/statusWords.ts`; these names keep the page answer's own reading. */
export const PAGE_ANSWER_STATUSES: readonly PageAnswerStatus[] = STATUS_WORDS
export const PAGE_ANSWER_LAMP: Record<PageAnswerStatus, Reachability> = STATUS_LAMP

export interface PageAnswerState {
  /** The status word shown beside the lamp. */
  status: PageAnswerStatus
  lamp: Reachability
  /** The sentence; null while loading (a skeleton stands in, the heading keeps `loadingLabel`). */
  sentence: string | null
  /** What a screen reader hears for the heading while the sentence is null. */
  loadingLabel: string
  /** The 4px status bar on the left: degraded and failing only. */
  alert: boolean
  /** The read failed: the sentence takes the failed tone (red ink), the lamp stays grey. */
  failed: boolean
  /** A refresh failed over a shown answer: this note goes on the as-of line. */
  staleNote: string | null
}

export function pageAnswerState({
  status,
  answer,
  view,
}: {
  status?: PageAnswerStatus
  answer?: string
  view?: PageAnswerView
}): PageAnswerState {
  const said = answer?.trim() || ''
  if (view && view !== 'stale') {
    const title = VIEW_STATE_KINDS[view].title
    return {
      status: 'unknown',
      lamp: 'unknown',
      sentence: view === 'loading' ? null : said || title,
      loadingLabel: said || title,
      alert: false,
      failed: view === 'failed',
      staleNote: null,
    }
  }
  // No answer means nothing was said: that is unknown, not ok.
  const word: PageAnswerStatus = said && status && PAGE_ANSWER_STATUSES.includes(status) ? status : 'unknown'
  return {
    status: word,
    lamp: PAGE_ANSWER_LAMP[word],
    sentence: said || VIEW_STATE_KINDS.notwired.title,
    loadingLabel: said,
    alert: word === 'degraded' || word === 'failing',
    failed: false,
    staleNote: view === 'stale' ? VIEW_STATE_KINDS.stale.title : null,
  }
}

/** The causes shown open (at most `max`) and how many fold behind "N more". */
export function splitCauses<T>(causes: readonly T[] | undefined, max = 3): { shown: T[]; folded: T[] } {
  const all = causes ?? []
  const n = Math.max(0, Math.floor(max))
  return { shown: all.slice(0, n), folded: all.slice(n) }
}
