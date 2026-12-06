import { useEffect, useState, type ReactNode } from 'react'
import type { ControlRoomModel, SignalItem, SignalTrend } from './model'
import type { StatusWord } from '../city/world'
import { Button } from '../ui/button'
import { IconActionButton } from '../data-display/IconActionButton'
import { Disclosure } from '../ui/disclosure'

/**
 * 0.69.0: Signals' first screen, a control room (ISSUE-9): one board of lamps rather than a wall of cards.
 * One screen at 1280 and 390:
 * - the title counts what needs attention (fail, warn); "can't be read" (unknown) is its own line; boundary is quiet;
 * - the annunciator lists only those, worst first, each with one plain sentence; the source's words are in evidence;
 * - the flow shows the stages in order, each stage's lit lamps and how many are quiet;
 * - three trends from real history; a point not read is a gap, all unread is "unknown";
 * - every lamp opens its evidence; nothing the host read is dropped (the card wall stays behind "All signals").
 */
const RANK: Record<StatusWord, number> = { fail: 5, warn: 4, unknown: 3, pending: 1, info: 1, boundary: 0, ok: 0 }
export const needsAttention = (i: SignalItem) => i.word === 'fail' || i.word === 'warn'
export const cannotRead = (i: SignalItem) => i.word === 'unknown'
export function lampOrder(items: readonly SignalItem[]): SignalItem[] {
  return items.filter(i => needsAttention(i) || cannotRead(i)).sort((a, b) => RANK[b.word] - RANK[a.word] || a.stage.localeCompare(b.stage) || a.name.localeCompare(b.name))
}

/**
 * 0.74.4 (at 390 wide, three alert groups would all read "BifrostIBG…"). A CamelCase name (no separators,
 * an alert's rule name) loses its first word when another group of its stage starts with it (the vendor's word), and
 * breaks between words onto a second line on a phone. Names with separators (devices, pipelines) keep every word: "win11-host" and
 * "win11-secondary" losing "win11-" would say less. The full name stays in the title, the drawer and the list.
 */
const words = (name: string) => name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g) ?? [name]
const camel = (name: string) => /^[A-Za-z0-9]+$/.test(name) && words(name).join('') === name
/** 0.83.1: a prefix every group of the stage shares up to a '-' or '/' (bifrost-ci-), when something stays after it. */
function sharedPrefix(names: readonly string[]): string {
  if (names.length < 2) return ''
  let p = names[0]
  for (const n of names) while (!n.startsWith(p)) p = p.slice(0, -1)
  const cut = Math.max(p.lastIndexOf('-'), p.lastIndexOf('/')) + 1
  return cut > 0 && names.every(n => n.length - cut >= 3) ? p.slice(0, cut) : ''
}
function groupLabels(all: readonly string[]): string[][] {
  let names = all
  const pre = sharedPrefix(names)
  if (pre) return names.map(n => [n.slice(pre.length)])
  // 0.83.2: a path-like name (monitoring/node-reboot-required) shows its last segment; the full name stays in the title and evidence.
  if (names.some(n => n.includes('/'))) names = names.map(n => n.slice(n.lastIndexOf('/') + 1) || n)
  const ws = names.map(n => camel(n) ? words(n) : [n])
  // only the first word goes, and only when another group of the stage starts with it (a vendor's word: Bifrost,
  // Kube) and at least two words stay: "IBGateway Disconnected" says what disconnected, "Disconnected" alone does not
  return ws.map((w, i) => w.length >= 3 && ws.some((o, j) => j !== i && o.length > 1 && o[0] === w[0]) ? w.slice(1) : w)
}
/** A label's natural break points: after '.', ':', '-' and '/', so a long name wraps between its parts, not mid-word. */
const breakable = (w: string) => w.split(/(?<=[.:/-])/).map((part, i) => <span key={i}>{i ? <wbr/> : null}{part}</span>)
/** 0.74.4: a stage's red groups come first (on a phone they would otherwise sit at the bottom); the rest keep their order. */
const redFirst = (xs: readonly SignalItem[]) => [...xs.filter(i => i.word === 'fail'), ...xs.filter(i => i.word !== 'fail')]

/**
 * 0.74.0 focus (shared context across places): the host may hold the opened item in its address.
 * `focus` is the opened item's id (null: none); `onFocus` hears every open and close. Without them the room keeps
 * its own. A focus the snapshot does not have opens nothing.
 */
export function ControlRoom({ model, onAll, actions, focus, onFocus, stage }: { model: ControlRoomModel; onAll: () => void; actions?: ReactNode; focus?: string | null; onFocus?: (id: string | null) => void
  /** 0.115.0: the stage to bring into view on opening (a system card of the health overview names it). */
  stage?: string }) {
  const [own, setOwn] = useState<string | null>(null)
  const openId = focus !== undefined ? focus : own
  const open = openId ? model.items.find(i => i.id === openId) ?? null : null
  const setOpen = (i: SignalItem | null) => { if (onFocus) onFocus(i?.id ?? null); else setOwn(i?.id ?? null) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  useEffect(() => { if (stage) [...document.querySelectorAll<HTMLElement>('[data-cr-stage]')].find(e => e.dataset.crStage === stage)?.scrollIntoView?.({ block: 'start' }) }, [stage])
  const lit = lampOrder(model.items)
  const attention = lit.filter(needsAttention), unread = lit.filter(cannotRead)
  // 0.83.5: on a wide screen the open evidence sits beside the board, not over its right edge and the trends.
  return <section className={open ? 'cr cr-has-panel' : 'cr'} aria-label="Control room">
    <style>{STYLE}</style>
    <header className="cr-head">
      <h2 className={attention.length ? '' : 'cr-calm'}><b>{attention.length}</b> need attention</h2>
      <span className="cr-actions">{actions}<Button variant="ghost" data-hit="" onClick={onAll}>All signals</Button></span>
    </header>
    <p className="cr-sub">{attention.filter(i => i.word === 'fail').length} fail · {attention.filter(i => i.word === 'warn').length} warn{unread.length ? <> · <span className="cr-unread">{unread.length} can&apos;t be read</span></> : null}</p>
    <div className="cr-main">
      {/* 0.70.0 the lamp board: one group per module, one lamp per state; the red one is seen at once (ISSUE-9). */}
      <div className="cr-board" aria-label="Lamp board">
        {model.stages.map(s => {
          const xs = redFirst(model.items.filter(i => i.stage === s.id))
          const labels = groupLabels(xs.map(i => i.name))
          // The legend names each lamp only when every group of the stage has the same lamps (an alert's lamps are its instances).
          const kinds = [...new Set(xs.filter(i => i.lamps?.length).map(i => i.lamps!.map(l => l.label).join(' · ')))]
          const legend = kinds.length === 1 ? kinds[0] : undefined
          // 0.83.1: a stage with nothing read says so instead of leaving a bare heading.
          const groups = !xs.length ? <p className="cr-empty">Nothing read for this stage</p> : <div className="cr-groups">{xs.map((i, n) => {
              const lamps = i.lamps?.length ? i.lamps : [{ label: 'state', word: i.word }]
              return <button key={i.id} className={'cr-group cr-' + i.word + (i.id === openId ? ' cr-focus' : '')} title={`${i.name}: ${lamps.map(l => `${l.label} ${l.word}`).join(', ')}`} aria-label={`${i.name}: ${i.word}`} onClick={() => setOpen(i)}>
                <span className={(camel(i.name) && words(i.name).length > 1) || labels[n].join('').length > 11 ? 'cr-gname cr-gname2' : 'cr-gname'}>{labels[n].map((w, k) => <span key={k}>{k ? <wbr/> : null}{breakable(w)}</span>)}</span><span className="cr-glamps">{lamps.map((l, k) => <i key={k} className={'cr-l cr-' + l.word}/>)}</span></button>
            })}</div>
          // 0.79.0: a folded stage stays closed until opened; its summary says how many groups it holds.
          return <div key={s.id} data-cr-stage={s.id} className="cr-stage-at">{s.folded
            ? <Disclosure className="cr-stage cr-fold" defaultOpen={s.id === stage} title={<h3>{s.label}{legend ? <span> · {legend}</span> : null}</h3>} count={xs.length}>{groups}</Disclosure>
            : <div className="cr-stage"><h3>{s.label}{legend ? <span> · {legend}</span> : null}</h3>{groups}</div>}</div>
        })}
      </div>
      <div className="cr-ann" role="list" aria-label="Not right">
        {lit.length === 0 && <p className="cr-quiet">Nothing needs attention. Every signal read reports ok or is quiet by design.</p>}
        {lit.map(i => <button role="listitem" key={i.id} className={'cr-tile cr-' + i.word} onClick={() => setOpen(i)}>
          <i>{i.word}</i><b>{i.name}<span> · {model.stages.find(s => s.id === i.stage)?.label ?? i.stage}</span></b><small>{i.plain}</small></button>)}
      </div>
    </div>
    <footer className="cr-trends">{model.trends.map(t => <Trend key={t.id} t={t}/>)}</footer>
    {model.notes?.length || model.notesWhy?.length ? <div className="cr-notes">{model.notes?.join(' · ')}{model.notesWhy?.length ? <details className="cr-why"><summary aria-label="Why some numbers are missing">?</summary><ul>{model.notesWhy.map((w, i) => <li key={i}>{w}</li>)}</ul></details> : null}</div> : null}
    {open && <SignalEvidence item={open} model={model} onClose={() => setOpen(null)}/>}
  </section>
}

/**
 * One signal's evidence panel: its word and stage, its lamps, the source's words, its links and meters, what it uses,
 * and every read grouped by source. The control room and the health overview (0.115.0) open the same panel; it carries
 * its own styles, so it looks the same wherever it opens.
 */
export function SignalEvidence({ item, model, onClose }: { item: SignalItem; model: ControlRoomModel; onClose: () => void }) {
  const byId = new Map(model.items.map(i => [i.id, i]))
  return <aside className="rw-panel" aria-label="Signal evidence"><style>{STYLE}</style><header><span className="rw-eyebrow">SIGNAL EVIDENCE</span><IconActionButton variant="close" ariaLabel="Close evidence" onClick={onClose}/></header>
      <h2>{item.name}</h2><p><strong className={'cr-word cr-' + item.word}>{item.word}</strong> · {model.stages.find(s => s.id === item.stage)?.label ?? item.stage}</p>
      <p>{item.plain}</p>
      {item.lamps?.length ? <ul className="cr-lamplist">{item.lamps.map((l, k) => <li key={k}><i className={'cr-l cr-' + l.word}/><span><b>{l.label}</b><small>{l.word}{l.detail ? ' · ' + l.detail : ''}</small></span></li>)}</ul> : null}
      {item.source && (item.lamps?.length ? <Disclosure className="cr-said" title={<span className="rw-eyebrow">SOURCE SAYS</span>}><p>{item.source}</p></Disclosure> : <><p className="rw-eyebrow">SOURCE SAYS</p><p>{item.source}</p></>)}
      {item.links?.length ? <p className="cr-links">{item.links.map(l => <Button key={l.href} variant="ghost" asChild><a href={l.href} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></Button>)}</p> : null}
      {item.meters?.map(m => <p key={m.label}>{m.label}: {m.share == null ? 'not read' : Math.round(m.share * 100) + '%'}</p>)}
      {item.uses?.length ? <p>Uses: {item.uses.map(id => byId.get(id)?.name ?? id).join(', ')}</p> : null}
      {item.usedBy?.length ? <p>Used by: {item.usedBy.map(id => byId.get(id)?.name ?? id).join(', ')}</p> : null}
      {!item.evidence.length && <p>Source evidence not supplied. Unknown.</p>}
      {/* 0.83.3: evidence grouped by source; each read keeps its outcome, then its times on the operator's clock (ISO in the title). */}
      {[...new Set(item.evidence.map(r => r.source))].map(src => <section className="cr-ev" key={src}><p className="cr-ev-src" title={src}><span>Source</span><code>{src}</code></p>
        {item.evidence.filter(r => r.source === src).map((r, k) => <Disclosure defaultOpen key={k} title={<><b className={'cr-ev-out cr-ev-' + r.outcome}>{r.outcome}{r.status ? ` · HTTP ${r.status}` : ''}</b> {r.detail ?? 'Source evidence'}</>}>
          <dl className="cr-ev-times"><dt>Evaluated</dt><dd title={r.evaluatedAt}>{clock(r.evaluatedAt) ?? 'Unknown'}</dd><dt>Received</dt><dd title={r.receivedAt}>{clock(r.receivedAt) ?? 'Unknown'}</dd><dt>Refresh deadline</dt><dd title={r.expiresAt}>{clock(r.expiresAt) ?? 'Not supplied'}</dd></dl></Disclosure>)}</section>)}
      <p className="rw-disclaimer">Read-only evidence.</p>
    </aside>
}

function Trend({ t }: { t: SignalTrend }) {
  const read = t.values.filter((v): v is number => v != null)
  const hours = Math.round((t.values.length - 1) * t.stepMinutes / 60)
  if (!read.length) return <div className="cr-trend" title={t.source}><span>{t.label} · {hours}h</span><b className="cr-unread">unknown</b><small>no history read</small></div>
  const lo = Math.min(...read), hi = Math.max(...read), last = t.values.at(-1)
  const y = (v: number) => 26 - (hi === lo ? 12 : ((v - lo) / (hi - lo)) * 24)
  // A gap stays a gap: each run of read points is its own line.
  const runs: string[] = []; let cur: string[] = []
  t.values.forEach((v, i) => { if (v == null) { if (cur.length) runs.push(cur.join(' ')); cur = [] } else cur.push(`${(i / (t.values.length - 1)) * 100},${y(v)}`) })
  if (cur.length) runs.push(cur.join(' '))
  const f = (v: number) => (Math.round(v * 10) / 10) + (t.unit ?? '')
  return <div className="cr-trend" title={t.source}><span>{t.label} · {hours}h</span><b>{last == null ? 'unknown' : f(last)}</b>
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>{runs.map(r => <polyline key={r} points={r} vectorEffect="non-scaling-stroke"/>)}</svg>
    <small>range {f(lo)}–{f(hi)}</small></div>
}

/** A time on the operator's clock (America/Chicago); undefined when absent or unreadable. */
const clock = (iso?: string) => { if (!iso) return undefined; const t = new Date(iso); return Number.isNaN(t.getTime()) ? iso : t.toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }) }
const STYLE = `
.cr{display:grid;grid-template-rows:auto auto 1fr auto auto;gap:10px;min-height:calc(100vh - 150px)}
.cr-head{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap}
.cr-head h2{margin:0;font-size:28px;letter-spacing:-.5px}.cr-head h2 b{color:var(--w-warn-ink)}.cr-head h2.cr-calm b{color:var(--w-ok-ink)}
.cr-head p,.cr-sub{margin:0;color:var(--muted-foreground,#9aa7b8)}.cr-sub{font-size:11px;margin-top:-6px}.cr-actions{margin-left:auto;display:flex;gap:6px}.cr-actions button{white-space:nowrap}
.cr-unread{color:var(--w-unknown-ink)}
.cr-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,32%);gap:12px;min-height:0;align-items:start}
.cr-board{display:grid;gap:10px;border:1px solid var(--border,#2a3646);border-radius:8px;padding:10px;background:color-mix(in srgb,var(--background,#0d1117) 70%,#000)}
.cr-stage-at{scroll-margin-top:120px}
.cr-stage h3{margin:0 0 6px;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-foreground,#9aa7b8)}

.cr-stage h3 span{font-weight:400;letter-spacing:0;text-transform:none}
.cr-groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px}
.rw-body .cr-group{all:unset;cursor:pointer;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px;border:1px solid var(--border,#2a3646);border-radius:5px;background:color-mix(in srgb,var(--card,#131a24) 85%,transparent);min-width:0}
.cr-group:focus-visible,.rw-body .cr-group.cr-focus{outline:2px solid var(--ring,#f2d27a);outline-offset:1px}
.rw-body .cr-group.cr-fail{border-color:var(--w-fail);background:color-mix(in srgb,var(--w-fail) 16%,transparent)}
.rw-body .cr-group.cr-warn{border-color:var(--w-warn);background:color-mix(in srgb,var(--w-warn) 13%,transparent)}
.cr-gname{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--foreground,#d6dde8)}
/* a long label takes two lines at any width rather than one cut short (its full name stays in the title) */
.cr-gname2{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.2}
.cr-glamps{display:flex;gap:4px;flex-wrap:wrap;flex:none;max-width:60%;justify-content:flex-end}
.cr-l{display:inline-block;width:11px;height:11px;border-radius:50%;flex:none;background:#334155}
.cr-l.cr-ok{background:var(--w-ok);box-shadow:0 0 4px color-mix(in srgb,var(--w-ok) 60%,transparent)}
.cr-l.cr-warn{background:var(--w-warn-ink);box-shadow:0 0 8px var(--w-warn)}
.cr-l.cr-fail{background:var(--w-fail-ink);box-shadow:0 0 9px var(--w-fail)}
.cr-l.cr-unknown{background:#5b6475}
.cr-l.cr-boundary{background:transparent;border:1.5px solid #475569;box-sizing:border-box}
.cr-l.cr-pending{background:transparent;border:1.5px dashed var(--w-pending-ink);box-sizing:border-box}
.cr-l.cr-info{background:var(--w-info)}
.cr-lamplist{list-style:none;padding:0;margin:8px 0}.cr-lamplist li{display:flex;gap:8px;align-items:flex-start;margin:6px 0}.cr-lamplist li>i{margin-top:4px;flex:none}.cr-lamplist li>span{display:flex;flex-direction:column;min-width:0}.cr-lamplist small{font-size:11px;color:var(--muted-foreground,#9aa7b8);overflow-wrap:anywhere}
.cr-ann{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:4px;align-content:start;max-height:calc(100vh - 330px);overflow:auto}
.rw-body .cr-tile{display:block;text-align:left;border:1px solid;border-radius:6px;padding:4px 8px;background:transparent}
.cr-tile i{font-style:normal;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
.cr-tile b{display:block;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cr-tile b span{font-weight:400;color:var(--muted-foreground,#9aa7b8)}
.cr-tile small{display:block;font-size:10.5px;opacity:.85;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rw-body .cr-tile.cr-fail{border-color:var(--w-fail);background:color-mix(in srgb,var(--w-fail) 14%,transparent)}.cr-tile.cr-fail i{color:var(--w-fail-ink)}
.rw-body .cr-tile.cr-warn{border-color:var(--w-warn);background:color-mix(in srgb,var(--w-warn) 12%,transparent)}.cr-tile.cr-warn i{color:var(--w-warn-ink)}
.rw-body .cr-tile.cr-unknown{border-color:color-mix(in srgb,var(--w-unknown) 60%,transparent);opacity:.8}.cr-tile.cr-unknown i{color:var(--w-unknown-ink)}
.cr-trends{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.cr-links{display:flex;flex-wrap:wrap;gap:12px}.cr-links a{color:var(--accent,#7fb4ff);min-height:44px;display:inline-flex;align-items:center}
.cr-trend{display:grid;grid-template-columns:1fr auto;column-gap:6px;align-items:baseline;border:1px solid var(--border,#2a3646);border-radius:8px;padding:6px 10px}
.cr-trend span,.cr-trend small{font-size:10px;color:var(--muted-foreground,#9aa7b8)}.cr-trend b{font-size:14px}
.cr-trend svg{grid-column:1/-1;width:100%;height:30px}.cr-trend polyline{fill:none;stroke:var(--w-ok-ink);stroke-width:1.5}
.cr-trend small{grid-column:1/-1}
.cr-empty{margin:0;padding:6px 8px;border:1px dashed var(--border,#2a3646);border-radius:6px;font-size:11px;color:var(--muted-foreground,#9aa7b8)}
.cr-ev{border-top:1px solid var(--border,#2a3646);padding:10px 0}.cr-ev-src{display:flex;gap:8px;align-items:baseline;margin:0 0 6px}.cr-ev-src span{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted-foreground,#9aa7b8);flex:none}.cr-ev-src code{font-size:11px;overflow-wrap:anywhere}.cr-ev-out{font-weight:600;margin-right:4px}.cr-fold h3{margin:0}.rw-panel h2{overflow-wrap:anywhere}@media(max-width:700px){.cr-fold [data-slot=disclosure-summary],.rw-panel [data-slot=disclosure-summary]{min-height:40px}.rw-panel .cr-ev-times,.rw-panel .cr-ev-src span,.rw-panel .cr-ev-src code{font-size:12px}}.cr-ev-read{color:var(--w-ok-ink)}.cr-ev-error{color:var(--w-fail-ink)}.cr-ev-missing{color:var(--w-unknown-ink)}.cr-ev-times{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:6px 0 0;font-size:11px}.cr-ev-times dt{color:var(--muted-foreground,#9aa7b8)}.cr-ev-times dd{margin:0}
@media(min-width:1100px){.cr.cr-has-panel{padding-right:468px}}
.cr-notes,.cr-quiet{margin:0;font-size:10px;color:var(--muted-foreground,#9aa7b8)}.cr-why{flex:none}.cr-why>summary{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:1px solid var(--border,#5a6980);border-radius:50%;cursor:pointer;color:var(--foreground,#e6edf7)}.cr-why>summary::-webkit-details-marker{display:none}.cr-why[open]>summary{background:var(--muted,#323c56)}.cr-notes{position:relative;display:flex;align-items:center;gap:8px}.cr-why ul{position:absolute;z-index:5;left:0;top:calc(100% + 6px);margin:0;padding:10px 12px 10px 28px;max-width:72ch;background:var(--popover,#273249);color:var(--popover-foreground,#e6edf7);border:1px solid var(--border,#5a6980);border-radius:11px;box-shadow:0 8px 24px rgba(0,0,0,.25)}.cr-why li{margin:2px 0;overflow-wrap:anywhere}
.cr-word.cr-fail{color:var(--w-fail-ink)}.cr-word.cr-warn{color:var(--w-warn-ink)}.cr-word.cr-unknown{color:var(--w-unknown-ink)}
@media(max-width:700px){.cr-notes{font-size:12px}.cr-why>summary{width:40px;height:40px}
  .cr{min-height:0;gap:8px}.cr-head h2{font-size:22px}.cr-head{gap:4px 10px}
  .cr-main{grid-template-columns:1fr;gap:8px}
  .cr-head{flex-wrap:wrap}.cr-actions{margin-left:0}.cr-actions [data-slot=button]{min-height:40px}
  .cr-board{padding:6px;gap:5px}.cr-groups{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
  .rw-body .cr-group{flex-direction:column;align-items:stretch;padding:2px 3px 3px;gap:2px}.cr-glamps{max-width:none;justify-content:flex-start}.cr-gname{font-size:8px}.cr-gname2{font-size:8px;letter-spacing:-.02em;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.15}.cr-l{width:8px;height:8px}.cr-glamps{gap:2px}
  .cr-stage h3{margin-bottom:3px;font-size:12px}.cr-empty{font-size:9px;padding:4px 6px}
  /* the board already shows what is unread; the list keeps what needs attention */
  /* on a phone the board is the list: a lit group names its module; tapping it says why (one screen) */
  .cr-ann{display:none}.cr-head h2{font-size:20px;white-space:nowrap}
  .rw-body .cr-tile{padding:3px 8px;display:flex;gap:8px;align-items:baseline;white-space:nowrap;overflow:hidden}
  .cr-tile i{flex:none;min-width:52px}.cr-tile b{flex:none;font-size:11px;max-width:55%;overflow:hidden;text-overflow:ellipsis}.cr-tile b span{display:none}
  .cr-tile small{flex:1;min-width:0;font-size:10px;margin:0;overflow:hidden;text-overflow:ellipsis}
  .cr-trends{gap:6px;align-items:stretch}.cr-trend{padding:4px 6px;grid-template-rows:auto auto auto}.cr-trend>span{min-height:2.4em;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.cr-trend svg{height:22px}.cr-trend b{font-size:12px}
}`
