import { useState } from 'react'
import type { Exchange, LettersCoverage } from './model'
import { waitNotMeasured, waitText, type waitingOn } from './letters'
import { chicagoTime } from './names'

type Waiting = ReturnType<typeof waitingOn>
/** The lines of a letter shown before "Show full letter". */
const FIRST_LINES = 12

/** The scope row's button: what is waiting, at a glance, before the list is opened (short: the phone's words). */
export function waitingButtonText(letters: LettersCoverage, w: Waiting, historical: boolean, short = false): string {
  if (historical) return short ? 'Live only' : 'Waiting: live only'
  if (letters.state === 'loading') return short ? 'Reading…' : 'Waiting: reading letters…'
  if (letters.state === 'error') return short ? 'Not measured' : 'Waiting not measured'
  const open = w.toOwner.length + w.others.length
  if (!open) return short ? '0 open' : 'No open asks'
  if (short) return (w.toOwner.length ? w.toOwner.length + ' on you · ' : '') + open + ' open'
  return (w.toOwner.length ? w.toOwner.length + ' waiting on you · ' : '') + open + ' open ask' + (open === 1 ? '' : 's')
}

/** The letters read's window, said where its numbers are used. */
const windowText = (l: LettersCoverage) => 'Letters from the last 7 days' + (l.readAt ? ' · as of ' + chicagoTime(l.readAt) : '')

/** Who is waiting on whom: asks to the Owner first, then the longest waiting. Every number is the read's own. */
export function WaitingList({ letters, waiting, historical, label, onSelect }: { letters?: LettersCoverage; waiting: Waiting; historical: boolean; label: (id?: string, role?: 'sender' | 'recipient') => string; onSelect: (id: string) => void }) {
  if (!letters) return <p>Waiting not measured: this page does not read letters.</p>
  if (historical) return <p>Waiting is shown live only: when an answer came is not replayed at a past time. Return to live to see it.</p>
  if (letters.state === 'loading') return <p>Reading letters…</p>
  if (letters.state === 'error') return <><p>Waiting not measured.</p><small>{letters.note}</small></>
  const row = (x: Exchange, owner: boolean) => <button className={'agent-waiting-row' + (owner ? ' is-owner' : '') + ((x.waitedSeconds ?? 0) >= 86400 ? ' is-long' : '')} key={x.id} onClick={() => onSelect('message:' + x.id)}>
    <strong>{owner ? 'Waiting on you · ' + label(x.from, 'sender') : label(x.from, 'sender') + ' → ' + label(x.to, 'recipient')} · {waitText(x.waitedSeconds ?? 0)}</strong>
    <span>{[x.type ?? x.kind, x.summary ?? x.text?.split('\n')[0]].filter(Boolean).join(' · ')}</span>
  </button>
  const open = waiting.toOwner.length + waiting.others.length
  return <section className="agent-waiting" aria-label="Who is waiting on whom">
    {!open && <p>No open asks.</p>}
    {waiting.toOwner.map(x => row(x, true))}
    {waiting.others.map(x => row(x, false))}
    <div className="agent-waiting-window"><span>{windowText(letters)}</span><details className="agent-why"><summary aria-label="How waiting is counted">?</summary><small>An ask is open when no letter answered it: one naming it in reply_to, or a later letter back from its recipient. The wait runs from sending to the read. The read covers at most {letters.limit} letters of the last 7 days.</small></details></div>
  </section>
}

/** A letter's text as the letters read gives it (secrets masked there), its kind and its wait. */
/**
 * Why a letter has no body although the letters read is ready. Placing it against the read's own times: a letter
 * sent after the read arrives with the next read (every 60 s; on STG a new letter showed "older than its window"),
 * one before the window is outside it, and one inside it fell past the read's letter limit.
 */
function missingWhy(letter: Exchange, letters: LettersCoverage): string {
  const sent = Date.parse(letter.stages.sent?.[0]?.at ?? '')
  if (sent && letters.readAt && sent > Date.parse(letters.readAt)) return 'Body not read yet: sent after the last letters read (' + chicagoTime(letters.readAt) + '); the next read brings it.'
  if (sent && letters.since && sent < Date.parse(letters.since)) return 'Body not available: sent before the letters read window (' + chicagoTime(letters.since) + ').'
  return 'Body not available: not among the ' + letters.count + ' letters read (at most ' + letters.limit + ').'
}
export function LetterBody({ letter, letters }: { letter: Exchange; letters?: LettersCoverage }) {
  const [full, setFull] = useState(false)
  const kind = [letter.kind, letter.type && letter.type !== letter.kind ? letter.type : ''].filter(Boolean).join(' · ')
  const lines = letter.text?.split('\n') ?? []
  const long = lines.length > FIRST_LINES
  const wait = letter.waitedSeconds != null
    ? letter.answeredAt ? 'Answered ' + chicagoTime(letter.answeredAt) + ' · waited ' + waitText(letter.waitedSeconds) : 'Open · waiting ' + waitText(letter.waitedSeconds)
    : waitNotMeasured(letter) ? 'Waiting not measured' : ''
  return <section className="agent-letter" aria-label="Letter">
    {(kind || wait) && <p className="agent-letter-meta">{[kind, wait].filter(Boolean).join(' · ')}</p>}
    {letter.text != null
      ? <>{letter.redacted && <small className="agent-letter-masked">Some text was masked before it reached this page.</small>}
          <pre className="agent-letter-text">{full || !long ? letter.text : lines.slice(0, FIRST_LINES).join('\n')}</pre>
          {long && <button className="agent-letter-more" onClick={() => setFull(!full)}>{full ? 'Show first ' + FIRST_LINES + ' lines' : 'Show full letter'}</button>}</>
      : <p className="agent-letter-missing">{!letters ? 'Body not available: this page does not read letters.' : letters.state === 'error' ? 'Body not available: the letters read failed.' : letters.state === 'loading' ? 'Reading letters…' : missingWhy(letter, letters)}</p>}
  </section>
}
