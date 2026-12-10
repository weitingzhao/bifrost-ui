import { useEffect, useState, type ReactNode } from 'react'
import type { ControlRoomModel, SignalItem, SignalTrend } from './model'
import type { StatusWord } from '../city/world'
import { Button } from '../ui/button'
import { IconActionButton } from '../data-display/IconActionButton'
import { Disclosure } from '../ui/disclosure'

/**
 * 0.69.0: Signals' first screen, a control room (ISSUE-9): one board of lamps rather than a wall of cards.
 * 0.125.0: it wears the health overview's look (cards, face, state colours), and a phone puts the list first:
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
  const oneStage = new Set(lit.map(i => i.stage)).size === 1
  // 0.83.5: on a wide screen the open evidence sits beside the board, not over its right edge and the trends.
  return <section className={open ? 'cr cr-has-panel' : 'cr'} aria-label="Control room">
    <style>{STYLE}</style>
    <header className="cr-head">
      <h2 className={attention.length ? '' : unread.length ? 'cr-unsure' : 'cr-calm'}><b>{attention.length}</b> need attention</h2>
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
          <i>{i.word}</i><b>{i.name}{oneStage ? null : <span> · {model.stages.find(s => s.id === i.stage)?.label ?? i.stage}</span>}</b><small>{i.plain}</small></button>)}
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
/* The health overview's look (HealthOverview): its face, its cards and its state colours; nothing under 12px. */
const STYLE = `
.cr,.rw-panel{--cr-fail:var(--destructive,var(--w-fail-ink));--cr-warn:var(--warning,var(--w-warn-ink));--cr-ok:var(--success,var(--w-ok-ink));--cr-unk:var(--muted-foreground,#8f96a6);--cr-line:var(--border,rgb(255 255 255 / .08));--cr-fill:color-mix(in srgb,var(--foreground,#fff) 5%,transparent)}
.cr{display:grid;gap:12px;max-width:1180px;margin:0 auto;font-variant-numeric:tabular-nums}
.cr-head{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap}
.cr-head h2{margin:0;font-size:22px;font-weight:600;letter-spacing:-.01em;line-height:1.2;font-variant-numeric:proportional-nums}.cr-head h2 b{color:var(--cr-warn)}.cr-head h2.cr-calm b{color:var(--cr-ok)}.cr-head h2.cr-unsure b{color:var(--cr-unk)}
.cr-sub{margin:-8px 0 4px;font-size:13px;color:var(--muted-foreground,#8f96a6)}.cr-actions{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px}.cr-actions button{white-space:nowrap}
.cr-unread{color:var(--foreground,#f2f4f8)}
.cr-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,400px);gap:16px;min-width:0;align-items:start}
.cr-board,.cr-ann,.cr-trend{min-width:0;border:1px solid var(--cr-line);border-radius:16px;background:var(--card,#14171e);color:var(--foreground,#f2f4f8)}
.cr-board{display:grid;gap:16px;padding:16px}
.cr-stage-at{scroll-margin-top:120px;min-width:0}
.cr-stage h3{margin:0 0 8px;font-size:13px;font-weight:600}
.cr-stage h3 span{font-weight:400;color:var(--muted-foreground,#8f96a6)}
.cr-groups{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px}
.rw-body .cr-group{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px;padding:8px 12px;border-radius:8px;background:var(--cr-fill);min-width:0}
.rw-body .cr-group:hover{background:color-mix(in srgb,var(--foreground,#fff) 9%,transparent)}
.rw-body .cr-group:focus-visible,.rw-body .cr-group.cr-focus{outline:2px solid var(--ring,#4da3ff);outline-offset:1px}
.rw-body .cr-group.cr-fail{background:color-mix(in srgb,var(--cr-fail) 14%,transparent)}
.rw-body .cr-group.cr-warn{background:color-mix(in srgb,var(--cr-warn) 14%,transparent)}
.cr-gname{min-width:0;font-size:13px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* a long label takes two lines at any width rather than one cut short (its full name stays in the title) */
.cr-gname2{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.cr-glamps{display:flex;gap:4px;flex-wrap:wrap;flex:none;max-width:50%;justify-content:flex-end}
.cr-l{display:inline-block;box-sizing:border-box;width:10px;height:10px;border-radius:50%;flex:none;background:var(--cr-fill)}
.cr-l.cr-ok{background:var(--cr-ok)}.cr-l.cr-warn{background:var(--cr-warn)}.cr-l.cr-fail{background:var(--cr-fail)}.cr-l.cr-unknown{background:var(--cr-unk)}
.cr-l.cr-boundary{background:transparent;border:1.5px solid var(--cr-unk)}
.cr-l.cr-pending{background:transparent;border:1.5px dashed var(--cr-unk)}
.cr-l.cr-info{background:var(--primary,var(--w-info))}
.cr-lamplist{list-style:none;padding:0;margin:8px 0}.cr-lamplist li{display:flex;gap:8px;align-items:flex-start;margin:8px 0}.cr-lamplist li>i{margin-top:4px;flex:none}.cr-lamplist li>span{display:flex;flex-direction:column;min-width:0}.cr-lamplist small{font-size:12px;color:var(--muted-foreground,#8f96a6);overflow-wrap:anywhere}
.cr-ann{overflow:hidden}
.rw-body .cr-tile{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:2px 12px;align-items:center;width:100%;min-height:44px;padding:12px 16px;border-top:1px solid var(--cr-line)}
.rw-body .cr-tile:first-child{border-top:0}.rw-body .cr-tile:hover{background:var(--cr-fill)}
.rw-body .cr-tile:focus-visible{outline:2px solid var(--ring,#4da3ff);outline-offset:-2px}
.cr-tile::before{content:'';grid-column:1;grid-row:1/3;width:10px;height:10px;border-radius:50%;background:var(--cr-unk)}
.cr-tile.cr-fail::before{background:var(--cr-fail)}.cr-tile.cr-warn::before{background:var(--cr-warn)}
.cr-tile i{grid-column:3;grid-row:1/3;font-style:normal;font-size:12px;font-weight:600;color:var(--cr-unk)}.cr-tile i::first-letter{text-transform:uppercase}
.cr-tile.cr-fail i{color:var(--cr-fail)}.cr-tile.cr-warn i{color:var(--cr-warn)}
.cr-tile b{grid-column:2;grid-row:1;font-size:14px;font-weight:600;overflow-wrap:anywhere}.cr-tile b span{font-weight:400;color:var(--muted-foreground,#8f96a6)}
.cr-tile small{grid-column:2;grid-row:2;font-size:12px;color:var(--muted-foreground,#8f96a6);overflow-wrap:anywhere}
.cr-trends{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.cr-trends:empty{display:none}
.cr-links{display:flex;flex-wrap:wrap;gap:12px}.cr-links a{color:var(--primary,#4da3ff);min-height:44px;display:inline-flex;align-items:center}
.cr-trend{display:grid;grid-template-columns:1fr auto;column-gap:8px;align-items:baseline;padding:12px 16px}
.cr-trend span,.cr-trend small{font-size:12px;color:var(--muted-foreground,#8f96a6)}.cr-trend b{font-size:15px}
.cr-trend svg{grid-column:1/-1;width:100%;height:40px;margin:8px 0}.cr-trend polyline{fill:none;stroke:var(--primary,#4da3ff);stroke-width:2}
.cr-trend small{grid-column:1/-1}
.cr-empty{margin:0;font-size:13px;color:var(--muted-foreground,#8f96a6)}
.cr-ev{border-top:1px solid var(--cr-line);padding:12px 0}.cr-ev-src{display:flex;gap:8px;align-items:baseline;margin:0 0 8px}.cr-ev-src span{font-size:12px;color:var(--muted-foreground,#8f96a6);flex:none}.cr-ev-src code{font-size:12px;overflow-wrap:anywhere}.cr-ev-out{font-weight:600;margin-right:4px}.cr-fold h3{margin:0}.rw-panel h2{overflow-wrap:anywhere}
.cr-ev-read{color:var(--cr-ok)}.cr-ev-error{color:var(--cr-fail)}.cr-ev-missing{color:var(--cr-unk)}.cr-ev-times{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:8px 0 0;font-size:12px}.cr-ev-times dt{color:var(--muted-foreground,#8f96a6)}.cr-ev-times dd{margin:0}
.cr-word.cr-fail{color:var(--cr-fail)}.cr-word.cr-warn{color:var(--cr-warn)}.cr-word.cr-unknown{color:var(--cr-unk)}
.cr-quiet{margin:0;padding:16px;font-size:13px;color:var(--muted-foreground,#8f96a6)}
.cr-notes{position:relative;display:flex;align-items:center;gap:8px;margin:0;font-size:12px;color:var(--muted-foreground,#8f96a6)}
.cr-why{flex:none}.cr-why>summary{list-style:none;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:1px solid var(--cr-line);border-radius:50%;cursor:pointer;color:var(--foreground,#f2f4f8)}.cr-why>summary::-webkit-details-marker{display:none}.cr-why[open]>summary{background:var(--muted,#323c56)}
.cr-why ul{position:absolute;z-index:5;left:0;top:calc(100% + 8px);margin:0;padding:12px 16px 12px 32px;max-width:min(72ch,100%);background:var(--popover,#273249);color:var(--popover-foreground,#e6edf7);border:1px solid var(--cr-line);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25)}.cr-why li{margin:4px 0;overflow-wrap:anywhere}
@media(min-width:1100px){.cr.cr-has-panel{padding-right:468px;max-width:none}.cr.cr-has-panel .cr-main{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){.cr-main{grid-template-columns:minmax(0,1fr)}.cr-ann{order:-1}}
@media(max-width:700px){
  .cr-sub{margin-top:0}.cr-actions{margin-left:0;flex-basis:100%}.cr-actions [data-slot=button]{min-height:40px}
  .cr-groups{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cr-fold [data-slot=disclosure-summary],.rw-panel [data-slot=disclosure-summary]{min-height:40px}
}`
