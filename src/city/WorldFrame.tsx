import { useEffect, useRef, useState, type ReactNode } from 'react'
import { STATUS, worldVars, type ObjectRef, type StatusWord, type WorldTime } from './world'
import './worldFrame.css'

/**
 * The one frame every view wears: the same bar
 * on City, Signals, Agents and Console, so going from one to another is moving inside one world, not to another
 * website. Pure display: it reads no route and fetches nothing; the host says where it is and passes links and
 * callbacks. The four places stand in one fixed order the engine sets; the host gives only their addresses.
 *
 *   row 1   brand · where you are (crumbs, the last one the thing you are on) · the four places · environment ·
 *           time (live or pinned, and when) · alerts (how many, the worst) · identity (ready or switching)
 *   row 2   only when there is something to say: the Page / Table looks of this place, one line of context
 *
 * On a phone it is two rows of 44px: brand · where you are · one Status button (environment, the worst lamp, the alert
 * count) that opens every chip, the context and the notice in a panel; then the four places with this place's looks.
 * Nothing is dropped, only folded behind that button; every control there is at least 40px tall.
 *
 * Nothing made up: an alert count not read is "not read", never 0; time with no reading says "time unknown".
 */
export const WORLD_PLACES = ['city', 'signals', 'agents', 'console'] as const
export type WorldPlace = (typeof WORLD_PLACES)[number]
const PLACE_LABEL: Record<WorldPlace, string> = { city: 'City', signals: 'Signals', agents: 'Agents', console: 'Console' }

export type WorldFrameProps = {
  here: WorldPlace
  /** Where you are inside it, outermost first; the last is the thing you are on (its `ref`, when it is an object). */
  crumbs: { label: string; href?: string; ref?: ObjectRef }[]
  /**
   * The journey's previous stop (the common journey bar): "Return to
   * Console · Status". It is the place you came from, not the level above; a view's own "up" stays inside it. A view
   * opened directly has no previous stop: pass nothing, never a made-up return.
   */
  back?: { label: string; href: string }
  /** Each place's address (keep the selection in it when you can); a place without one is shown, not linked. */
  hrefs: Partial<Record<WorldPlace, string>>
  env?: string
  /** The one time model (world.ts WorldTime): live and the newest reading's time, or pinned to a snapshot. */
  time?: WorldTime
  /** The monitoring's firing alerts: `count` null means not read (say `why`). */
  alerts?: { count: number | null; worst?: StatusWord; why?: string; onOpen?: () => void }
  /**
   * What waits for the Owner, by kind (law tickets and executive tickets apart, sign-offs as a third
   * kind): a tag beside the alerts, "2 laws · 6 sign-offs", a link to them. A kind at zero is not written; a count of
   * null was not read and shows "? sign-offs" (say `why`); all zero (sign-offs absent counts as zero) shows nothing.
   * On a phone "2L · 6S". Its lamp is info: work waiting, not a fault (Console's shape, 2026-11-24).
   */
  waiting?: { laws: number | null; actions: number | null; signoffs?: number | null; href: string; why?: string }
  /** The viewer's identity (engine envelope identity.epoch): until ready, the frame says it is switching. */
  identity?: { ready: boolean; label?: string }
  /** Row 2: the looks of this place and one line of context; absent, row 2 takes no room. */
  looks?: { id: string; label: string; href: string; on: boolean }[]
  context?: ReactNode
  /**
   * One frame-level notice at the end of row 2 (箭10 and Console, 2026-11-24: a page left open keeps the old bundle
   * after a deploy, so the Console shell says "New version · Reload" here, in info). Its word sets the lamp, from
   * the closed vocabulary; an action is one button. Absent: nothing is drawn; present: row 2 shows even without
   * looks or context.
   */
  notice?: { word: StatusWord; text: string; action?: { label: string; onActivate: () => void } }
}

const hhmm = (iso?: string) => {
  const t = iso ? new Date(iso) : null
  return t && Number.isFinite(t.getTime()) ? t.toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) : null
}

/** A lamp in the vocabulary's colour: unknown is a dashed ring, pending an empty ring (never a finding). */
function Dot({ s }: { s: StatusWord }) {
  return <i className={`wf-dot wf-${s}`} style={s === 'unknown' || s === 'pending' ? undefined : { background: STATUS[s].fill }} aria-hidden />
}

export function WorldFrame(p: WorldFrameProps) {
  const at = hhmm(p.time?.at)
  const a = p.alerts
  const alertWord: StatusWord = a ? (a.count == null ? 'unknown' : a.count === 0 ? 'ok' : a.worst ?? 'warn') : 'unknown'
  const alertText = a ? (a.count == null ? <>Alerts<span className="wf-long">&nbsp;not read</span><span className="wf-short">&nbsp;?</span></> : <>Alerts {a.count}<span className="wf-long">&nbsp;firing</span></>) : null
  const w = p.waiting
  // The kinds that have something to say: a count (not zero) or "?" (not read); absent sign-offs say nothing.
  const kinds = w ? ([[w.laws, 'law', 'L'], [w.actions, 'action', 'A'], [w.signoffs, 'sign-off', 'S']] as const)
    .filter(([v]) => v !== 0 && v !== undefined).map(([v, one, short]) => ({ n: v == null ? '?' : String(v), word: v === 1 ? one : `${one}s`, short })) : []
  const showWaiting = kinds.length > 0
  const row2 = (p.looks && p.looks.length > 0) || p.context || p.notice
  // The phone's Status panel: open on the button, closed by Escape, a click outside, or moving to another place.
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const away = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) close() }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', away)
    window.addEventListener('hashchange', close)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', away); window.removeEventListener('hashchange', close) }
  }, [open])
  // The worst word the chips carry, for the Status button's lamp: the alerts or a notice, else a time not known.
  const order: StatusWord[] = ['fail', 'boundary', 'warn', 'unknown', 'pending', 'info', 'ok']
  const words: StatusWord[] = [alertWord, ...(p.notice ? [p.notice.word] : []), ...(p.time && !at ? ['unknown' as StatusWord] : [])]
  const worst = order.find(o => words.includes(o)) ?? 'ok'
  const statusLabel = [p.env, a ? (a.count == null ? 'alerts not read' : `${a.count} alerts`) : null, showWaiting ? kinds.map(k => `${k.n} ${k.word}`).join(', ') : null, p.notice?.text].filter(Boolean).join(' · ')
  const looks = p.looks && p.looks.length > 0 ? p.looks : null
  return <header ref={box} className="wf" style={worldVars()} aria-label="Where you are" data-status-open={open ? '' : undefined}>
    <div className="wf-row">
      <span className="wf-brand"><i aria-hidden /><span className="wf-long">BIFROST</span></span>
      {p.back && <a className="wf-back" href={p.back.href} title={`Return to ${p.back.label}`}>‹<span className="wf-long">&nbsp;Return to</span>&nbsp;{p.back.label}</a>}
      <nav className="wf-crumbs" aria-label="Breadcrumb" title={p.crumbs.map(c => c.label).join(' › ')}>
        {p.crumbs.map((c, i) => <span key={i} className={i === p.crumbs.length - 1 ? 'wf-here' : undefined}>
          {i > 0 && <span className="wf-sep" aria-hidden>›</span>}
          {c.href && i < p.crumbs.length - 1 ? <a href={c.href}>{c.label}</a> : c.label}
        </span>)}
      </nav>
      <button type="button" className="wf-status" aria-expanded={open} aria-controls="wf-status-panel" aria-label={`Status: ${statusLabel || 'nothing read'}`} onClick={() => setOpen(v => !v)}>
        {/* One text: the button reads as the environment and the alert count, its full status in its name. */}
        <Dot s={worst} />{`${p.env ?? 'Status'}${a?.count != null && a.count > 0 ? ` · ${a.count}` : ''} ▾`}
      </button>
      <nav className="wf-places" aria-label="Places">
        {WORLD_PLACES.map(id => id === p.here
          ? <span key={id} className="wf-on" aria-current="page">{PLACE_LABEL[id]}</span>
          : p.hrefs[id] ? <a key={id} href={p.hrefs[id]}>{PLACE_LABEL[id]}</a>
          : <span key={id} className="wf-off" title="No address from this view">{PLACE_LABEL[id]}</span>)}
      </nav>
      {looks && <nav className="wf-looks wf-looks-row" aria-label="Looks">
        {looks.map(l => l.on ? <span key={l.id} className="wf-on" aria-current="true">{l.label}</span> : <a key={l.id} href={l.href}>{l.label}</a>)}
      </nav>}
      <span className="wf-chips" id="wf-status-panel">
        {p.env && <span className="wf-chip wf-env">{p.env}</span>}
        {p.time && <span className="wf-chip" title={p.time.mode === 'pinned' ? `Snapshot taken ${p.time.at}${p.time.since ? `, pinned ${p.time.since}` : ''}` : p.time.at ?? 'time not known'}>
          {/* Live or pinned is a mode, not a judgement: pinned is information, a time not known cannot be judged. */}
          {(p.time.mode === 'pinned' || !at) && <Dot s={at ? 'info' : 'unknown'} />}{p.time.mode === 'pinned' ? 'Pinned' : 'Live'}<span className="wf-long">&nbsp;·</span>&nbsp;{at ?? 'time unknown'}
        </span>}
        {alertText && (a?.onOpen
          ? <button className="wf-chip" onClick={a.onOpen} title={a.why}><Dot s={alertWord} />{alertText}</button>
          : <span className="wf-chip" title={a?.why}><Dot s={alertWord} />{alertText}</span>)}
        {showWaiting && <a className="wf-chip wf-waiting" href={w!.href} title={w!.why ?? `Waiting for you: ${kinds.map(k => `${k.n} ${k.word}`).join(', ')}`}>
          <Dot s="info" />
          <span className="wf-long">{kinds.map(k => `${k.n} ${k.word}`).join(' · ')}</span>
          <span className="wf-short">{kinds.map(k => `${k.n}${k.short}`).join(' · ')}</span>
        </a>}
        {p.identity && !p.identity.ready && <span className="wf-chip" role="status" title="Identity switching"><Dot s="pending" />Identity<span className="wf-long">&nbsp;switching</span><span className="wf-short">&nbsp;…</span></span>}
        {p.identity?.ready && p.identity.label && <span className="wf-chip">{p.identity.label}</span>}
        {p.context && <span className="wf-context wf-phone-only">{p.context}</span>}
        {p.notice && <span className="wf-notice wf-phone-only" role="status">
          <Dot s={p.notice.word} />{p.notice.text}
          {p.notice.action && <button className="wf-chip wf-notice-act" onClick={p.notice.action.onActivate}>{p.notice.action.label}</button>}
        </span>}
      </span>
    </div>
    {row2 && <div className="wf-row2">
      {p.looks && p.looks.length > 0 && <nav className="wf-looks" aria-label="Looks">
        {p.looks.map(l => l.on ? <span key={l.id} className="wf-on" aria-current="true">{l.label}</span> : <a key={l.id} href={l.href}>{l.label}</a>)}
      </nav>}
      {p.context && <span className="wf-context">{p.context}</span>}
      {p.notice && <span className="wf-notice" role="status">
        <Dot s={p.notice.word} />{p.notice.text}
        {p.notice.action && <button className="wf-chip wf-notice-act" onClick={p.notice.action.onActivate}>{p.notice.action.label}</button>}
      </span>}
    </div>}
  </header>
}
