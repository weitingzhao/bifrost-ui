import { useState } from 'react'
import type { Exchange, Member } from './model'
import { letterHeadline } from './letters'

/** What the host's send answered: the letter's id once the mailbox took it, or why it did not. */
export type NoteResult = { ok: true; messageId: string } | { ok: false; reason: string }
/** What ties a note to a letter on the page: the one it answers (reply_to) or carries (refs), with its one-line summary. */
export type NoteLink = { summary: string; replyTo?: string; refs?: string[] }
/** Sends one note (a letter, never an approval) from the viewer to a member; the host owns the endpoint and the identity. */
export type SendNote = (to: string, text: string, link?: NoteLink) => Promise<NoteResult>

/** The platform's limit on a letter, so a note is refused here rather than by the mailbox. */
export const NOTE_MAX_CHARS = 8000

/**
 * A note to one member from the member panel. The host passes onNote only to a viewer who may write; without it nothing is shown.
 * sender says who the mailbox will record as the writer (the host knows the identity; the renderer does not).
 */
export function NoteComposer({ to, name, mailbox, onNote, link, heading, compose, sender }: { to: string; name: string; mailbox?: string; onNote: SendNote; link?: NoteLink; heading?: string; compose?: (text: string) => string; sender?: string }) {
  const [text, setText] = useState('')
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; result: NoteResult }>({ kind: 'idle' })
  if (mailbox === 'not registered') return <section className="agent-note" aria-label={'Write to ' + name}><h3>{heading ?? 'Write to ' + name}</h3><p>No registered mailbox: a note would not reach this member.</p></section>
  const body = text.trim()
  const send = async () => {
    setState({ kind: 'sending' })
    try { setState({ kind: 'done', result: await (link ? onNote(to, compose ? compose(body) : body, link) : onNote(to, compose ? compose(body) : body)) }) } catch (e) { setState({ kind: 'done', result: { ok: false, reason: e instanceof Error ? e.message : String(e) } }) }
  }
  const sent = state.kind === 'done' && state.result.ok
  return <section className="agent-note" aria-label={'Write to ' + name}>
    <h3>{heading ?? 'Write to ' + name}</h3>
    <textarea aria-label={'Note to ' + name} value={text} maxLength={NOTE_MAX_CHARS} rows={4} disabled={state.kind === 'sending'} onChange={e => { setText(e.target.value); if (state.kind === 'done') setState({ kind: 'idle' }) }} placeholder="A note to this line…"/>
    <p className="agent-note-help">{sender ? 'Sent as ' + sender + '.' : 'Sent from you as a note.'} A note is a letter, not an approval; it lands in this member's mailbox.</p>
    <button className="agent-note-send" disabled={!body || state.kind === 'sending' || sent} onClick={send}>{state.kind === 'sending' ? 'Sending…' : sent ? 'Sent' : 'Send note'}</button>
    {state.kind === 'done' && (state.result.ok
      ? <p role="status">Sent · {state.result.messageId}. It shows in the timeline with the next read.</p>
      : <p role="alert">Not sent: {state.result.reason}</p>)}
  </section>
}

/** How much of a forwarded letter's text rides along, so the note stays inside the mailbox's 8 KiB. */
export const FORWARD_QUOTE_MAX = 3000
const oneLine = (s: string, max: number) => { const t = s.split(/\s+/).join(' ').trim(); return t.length > max ? t.slice(0, max - 1) + '…' : t }

/**
 * Reply to or forward the letter open in the panel. A reply goes to its sender with reply_to set, so the thread joins it;
 * a forward goes to a member the viewer picks, carries the letter's id in refs and its text as the letters read showed it
 * (secrets already masked there). Both are notes from the viewer, never approvals.
 */
export function LetterActions({ letter, members, onNote, label, sender }: { letter: Exchange; members: readonly Member[]; onNote: SendNote; label: (id?: string) => string; sender?: string }) {
  const [mode, setMode] = useState<'reply' | 'forward'>('reply')
  const [forwardTo, setForwardTo] = useState('')
  const headline = oneLine(letterHeadline(letter) ?? letter.id, 160)
  const fromMember = members.find(m => m.id === letter.from)
  const targets = members.filter(m => m.mailbox !== 'not registered' && m.id !== letter.to).sort((a, b) => a.label.localeCompare(b.label))
  const target = members.find(m => m.id === forwardTo)
  const quote = (note: string) => {
    const text = letter.text == null ? '(its text was not in the letters read)' : letter.text.length > FORWARD_QUOTE_MAX ? letter.text.slice(0, FORWARD_QUOTE_MAX) + '…' : letter.text
    return note + '\n\n' + forwardHead + '\n' + text
  }
  const forwardHead = '--- Forwarded letter ' + letter.id + ' “' + headline + '” · ' + label(letter.from) + ' → ' + label(letter.to) + ' ---'
  const reply = { summary: oneLine('Re: ' + headline, 200), replyTo: letter.id }
  const forward = { summary: oneLine('Fwd: ' + headline, 200), refs: [letter.id] }
  const quoted = letter.text == null ? 'Not in the letters read: the note says so in its place.' : Math.min(letter.text.length, FORWARD_QUOTE_MAX) + ' characters, secrets masked as shown here' + (letter.text.length > FORWARD_QUOTE_MAX ? ' (cut from ' + letter.text.length + ')' : '')
  return <section className="agent-letter-actions" aria-label="Answer this letter">
    <div className="agent-letter-modes" role="group" aria-label="Reply or forward">
      <button aria-pressed={mode === 'reply'} onClick={() => setMode('reply')}>Reply</button>
      <button aria-pressed={mode === 'forward'} onClick={() => setMode('forward')}>Forward</button>
    </div>
    <dl className="agent-note-carries" aria-label="What the letter carries">
      <div><dt>Subject</dt><dd>{mode === 'reply' ? reply.summary : forward.summary}</dd></div>
      <div><dt>{mode === 'reply' ? 'In reply to' : 'Refers to'}</dt><dd>{letter.id}</dd></div>
      {mode === 'forward' && <div><dt>Below your note</dt><dd>The original letter: {quoted}</dd></div>}
    </dl>
    {mode === 'reply'
      ? letter.from
        ? <NoteComposer key={'reply:' + letter.id} to={letter.from} name={label(letter.from)} mailbox={fromMember?.mailbox} onNote={onNote} heading={'Reply to ' + label(letter.from)} link={reply} sender={sender}/>
        : <p>The sender of this letter is not known, so there is no one to reply to.</p>
      : <>
        <label className="agent-letter-forward-to">Forward to <select aria-label="Forward to" value={forwardTo} onChange={e => setForwardTo(e.target.value)}><option value="">Choose a member…</option>{targets.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        {target
          ? <NoteComposer key={'forward:' + letter.id + ':' + target.id} to={target.id} name={target.label} mailbox={target.mailbox} onNote={onNote} heading={'Forward to ' + target.label} link={forward} compose={quote} sender={sender}/>
          : null}
      </>}
  </section>
}
