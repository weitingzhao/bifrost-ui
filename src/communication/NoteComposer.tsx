import { useState } from 'react'

/** What the host's send answered: the letter's id once the mailbox took it, or why it did not. */
export type NoteResult = { ok: true; messageId: string } | { ok: false; reason: string }
/** Sends one note (a letter, never an approval) from the viewer to a member; the host owns the endpoint and the identity. */
export type SendNote = (to: string, text: string) => Promise<NoteResult>

/** The platform's limit on a letter, so a note is refused here rather than by the mailbox. */
export const NOTE_MAX_CHARS = 8000

/** A note to one member from the member panel. The host passes onNote only to a viewer who may write; without it nothing is shown. */
export function NoteComposer({ to, name, mailbox, onNote }: { to: string; name: string; mailbox?: string; onNote: SendNote }) {
  const [text, setText] = useState('')
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'sending' } | { kind: 'done'; result: NoteResult }>({ kind: 'idle' })
  if (mailbox === 'not registered') return <section className="agent-note" aria-label={'Write to ' + name}><h3>Write to {name}</h3><p>No registered mailbox: a note would not reach this member.</p></section>
  const body = text.trim()
  const send = async () => {
    setState({ kind: 'sending' })
    try { setState({ kind: 'done', result: await onNote(to, body) }) } catch (e) { setState({ kind: 'done', result: { ok: false, reason: e instanceof Error ? e.message : String(e) } }) }
  }
  const sent = state.kind === 'done' && state.result.ok
  return <section className="agent-note" aria-label={'Write to ' + name}>
    <h3>Write to {name}</h3>
    <textarea aria-label={'Note to ' + name} value={text} maxLength={NOTE_MAX_CHARS} rows={4} disabled={state.kind === 'sending'} onChange={e => { setText(e.target.value); if (state.kind === 'done') setState({ kind: 'idle' }) }} placeholder="A note to this line…"/>
    <p className="agent-note-help">Sent from you as a note. A note is a letter, not an approval; it lands in this member's mailbox.</p>
    <button className="agent-note-send" disabled={!body || state.kind === 'sending' || sent} onClick={send}>{state.kind === 'sending' ? 'Sending…' : sent ? 'Sent' : 'Send note'}</button>
    {state.kind === 'done' && (state.result.ok
      ? <p role="status">Sent · {state.result.messageId}. It shows in the timeline with the next read.</p>
      : <p role="alert">Not sent: {state.result.reason}</p>)}
  </section>
}
