import { useEffect, useState, type ReactNode } from 'react'
import type { ControlRoomModel, SignalItem, SignalTrend } from './model'
import type { StatusWord } from '../city/world'
import { Button } from '../ui/button'
import { cannotRead, lampOrder, needsAttention, SignalEvidence } from './ControlRoom'

/**
 * 0.115.0: Signals' first screen, the health overview. It answers, top to bottom: is the system healthy now, how has it
 * been lately, what is wrong, how each system stands, and the trends. The lamp boards stay one tap away (a system card
 * opens its board at its stage), so every lamp the host read is still on the page.
 * It judges nothing: every word is the item's own (one of the seven), every count is a count of items, every line a
 * trend the host read. "Not read" (unknown) is counted apart and never makes the system look worse or better.
 */
export type HealthWord = 'impaired' | 'degraded' | 'healthy' | 'unread'
export type HealthSummary = { word: HealthWord; down: SignalItem[]; look: SignalItem[]; healthy: number; unread: number; total: number }
export function healthOf(items: readonly SignalItem[]): HealthSummary {
  const down = lampOrder(items).filter(i => i.word === 'fail'), look = lampOrder(items).filter(i => i.word === 'warn')
  const unread = items.filter(cannotRead).length, healthy = items.length - down.length - look.length - unread
  const word: HealthWord = down.length ? 'impaired' : look.length ? 'degraded' : healthy ? 'healthy' : 'unread'
  return { word, down, look, healthy, unread, total: items.length }
}
export type SystemCard = { board: 'readings' | 'flows'; stage?: string; label: string } & HealthSummary
/** One card per stage of the readings board, then Flows as one card (it is its own board). Empty stages are left out. */
export function systemsOf(readings: ControlRoomModel, flows?: ControlRoomModel): SystemCard[] {
  const cards: SystemCard[] = readings.stages.map(s => ({ board: 'readings' as const, stage: s.id, label: s.label, ...healthOf(readings.items.filter(i => i.stage === s.id)) }))
    .filter(c => c.total > 0)
  if (flows?.items.length) cards.push({ board: 'flows', label: 'Flows', ...healthOf(flows.items) })
  return cards
}

const WORD_LABEL: Record<HealthWord, string> = { impaired: 'Impaired', degraded: 'Degraded', healthy: 'Healthy', unread: 'Not read' }
const PILL: Record<HealthWord, string> = { impaired: 'Down', degraded: 'Needs a look', healthy: 'Healthy', unread: 'Not read' }
/**
 * A name as a sentence reads it: an alert rule's CamelCase name in words, without the Bifrost prefix every rule of ours
 * carries (BifrostIBGatewayDisconnected reads "IB Gateway Disconnected"). Other names stay as they are; the full name
 * stays in the title and the evidence.
 */
export function readable(name: string): string {
  if (!/^[A-Za-z0-9]+$/.test(name)) return name
  const ws = name.match(/[A-Z]+(?![a-z])|[A-Z]?[a-z0-9]+/g) ?? [name]
  if (ws.length < 2 || ws.join('') !== name) return name
  return (ws[0] === 'Bifrost' && ws.length > 2 ? ws.slice(1) : ws).join(' ')
}
const names = (xs: readonly SignalItem[], n = 3) => xs.length <= n ? join(xs.map(i => readable(i.name))) : `${xs.slice(0, n).map(i => readable(i.name)).join(', ')} and ${xs.length - n} more`
const join = (xs: string[]) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`

export function HealthOverview({ readings, flows, at, onBoard, actions, focus, onFocus }: {
  readings: ControlRoomModel; flows?: ControlRoomModel; at: string
  /** Opens a board (at a stage of it, when given). */
  onBoard: (board: 'readings' | 'flows', stage?: string) => void
  actions?: ReactNode; focus?: string | null; onFocus?: (id: string | null) => void
}) {
  const [own, setOwn] = useState<string | null>(null)
  const [more, setMore] = useState(false)
  const openId = focus !== undefined ? focus : own
  const all = [...readings.items, ...(flows?.items ?? [])]
  const open = openId ? all.find(i => i.id === openId) ?? null : null
  const openModel = open && readings.items.includes(open) ? readings : flows ?? readings
  const setOpen = (i: SignalItem | null) => { if (onFocus) onFocus(i?.id ?? null); else setOwn(i?.id ?? null) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])
  const h = healthOf(readings.items)
  const attention = lampOrder(readings.items).filter(needsAttention)
  const shown = more ? attention : attention.slice(0, 6)
  const alerts = readings.trends.find(t => t.id === 'alerts')
  const trends = readings.trends.filter(t => t !== alerts)
  const stageLabel = (id: string) => readings.stages.find(s => s.id === id)?.label ?? id
  return <section className={'hv' + (open ? ' hv-has-panel' : '')} aria-label="System health">
    <style>{STYLE}</style>
    <div className="hv-card hv-hero">
      <div className="hv-now">
        <p className={'hv-state hv-' + h.word}><i/>{WORD_LABEL[h.word]}</p>
        <h2 className="hv-verdict">{h.word === 'impaired'
          ? <>{h.down.length} down.{' '}<span>{h.look.length ? `${h.look.length} need a look; the` : 'The'} rest is healthy.</span></>
          : h.word === 'degraded' ? <>{h.look.length} need a look.{' '}<span>The rest is healthy.</span></>
          : h.word === 'healthy' ? <>All healthy.{' '}<span>Every signal read reports ok.</span></>
          : <>Nothing read.{' '}<span>No signal answered yet.</span></>}</h2>
        {h.down.length ? <p className="hv-lead">Down: {names(h.down)}.</p> : h.look.length ? <p className="hv-lead">Needs a look: {names(h.look)}.</p> : null}
        <dl className="hv-kpis">
          <div className="hv-fail"><dd>{h.down.length}</dd><dt>down</dt></div>
          <div className="hv-warn"><dd>{h.look.length}</dd><dt>need a look</dt></div>
          <div><dd>{h.healthy}</dd><dt>healthy</dt></div>
          <div className="hv-unk"><dd>{h.unread}</dd><dt>not read</dt></div>
        </dl>
      </div>
      {alerts && <AlertBars t={alerts} at={at}/>}
    </div>

    <div className="hv-h"><h3>Needs attention</h3><span>worst first · tap for evidence</span><span className="hv-actions">{actions}</span></div>
    <div className="hv-card hv-list" role="list" aria-label="Needs attention">
      {!attention.length && <p className="hv-quiet">Nothing needs attention.{h.unread ? ` ${h.unread} signals could not be read; they are counted apart.` : ''}</p>}
      {shown.map(i => <button role="listitem" key={i.id} className="hv-row" onClick={() => setOpen(i)}>
        <i className={'hv-dot hv-' + i.word}/><span className="hv-row-t"><b title={i.name}>{readable(i.name)}</b><em>{stageLabel(i.stage)}</em><small>{i.plain}</small></span><span className={'hv-row-w hv-' + i.word}>{i.word === 'fail' ? 'Down' : 'Look'}</span></button>)}
      {attention.length > 6 && <button className="hv-more" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show ${attention.length - 6} more`}</button>}
    </div>

    <div className="hv-h"><h3>Systems</h3><span>tap one for every lamp it has</span></div>
    <div className="hv-systems">
      {systemsOf(readings, flows).map(s => <button key={s.board + (s.stage ?? '')} className="hv-card hv-sys" onClick={() => onBoard(s.board, s.stage)} aria-label={`${s.label}: ${PILL[s.word]}`}>
        <span className="hv-sys-h"><b>{s.label}</b><span className={'hv-pill hv-' + s.word}>{PILL[s.word]}</span></span>
        <span className="hv-ratio"><b>{s.healthy}</b> of {s.total} healthy{s.unread ? ` · ${s.unread} not read` : ''}</span>
        <span className="hv-seg" aria-hidden>{(['fail', 'warn', 'ok', 'unknown'] as const).map(w => { const n = w === 'fail' ? s.down.length : w === 'warn' ? s.look.length : w === 'ok' ? s.healthy : s.unread; return n ? <i key={w} className={'hv-' + w} style={{ flex: n }}/> : null })}</span>
        <span className="hv-who">{s.down.length ? <>Down: {names(s.down, 2)}{s.look.length ? ` · ${s.look.length} need a look` : ''}</> : s.look.length ? <>Needs a look: {names(s.look, 2)}</> : s.healthy ? 'Every signal read reports ok' : 'No signal answered'}</span>
      </button>)}
    </div>

    {trends.length > 0 && <><div className="hv-h"><h3>Trends</h3><span>{span(trends[0])}</span></div>
      <div className="hv-trends">{trends.map(t => <TrendCard key={t.id} t={t}/>)}</div></>}
    {readings.notes?.length ? <p className="hv-notes">{readings.notes.join(' · ')}</p> : null}

    {open && <SignalEvidence item={open} model={openModel} onClose={() => setOpen(null)}/>}
  </section>
}

/** How long a trend covers, in words ("last 7 days", "last 6 hours"). */
export function span(t: SignalTrend): string {
  const min = (t.values.length - 1) * t.stepMinutes
  return min >= 2880 ? `last ${Math.round(min / 1440)} days` : `last ${Math.round(min / 60)} hours`
}
const fmt = (v: number, unit = '') => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10) + unit
/** A day label on the operator's clock (America/Chicago). */
const day = (t: number) => new Date(t).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/Chicago' })

/** The hero's history: one bar per point read; a point not read is a hatched gap, never a zero. */
function AlertBars({ t, at }: { t: SignalTrend; at: string }) {
  const read = t.values.filter((v): v is number => v != null)
  const hi = Math.max(1, ...read), now = Date.parse(at), n = t.values.length
  const timeOf = (i: number) => now - (n - 1 - i) * t.stepMinutes * 60000
  const ticks = Number.isFinite(now) ? t.values.map((_, i) => i).filter(i => i < n - 1 && day(timeOf(i)) !== day(timeOf(i - 1))) : []
  const last = t.values.at(-1)
  return <div className="hv-hist" title={t.source}>
    <p className="hv-hist-h"><span>{t.label} · {span(t)}</span><b>{last == null ? 'not read' : `${fmt(last, t.unit)} now`}</b></p>
    <div className="hv-bars" role="img" aria-label={`${t.label}, ${span(t)}: ${read.length ? `low ${fmt(Math.min(...read))}, high ${fmt(hi)}` : 'not read'}`}>
      {t.values.map((v, i) => v == null
        ? <span key={i} className="hv-gap" title="not read"/>
        : <span key={i} className={v === 0 ? 'hv-zero' : ''} style={{ height: `${Math.max(3, (v / hi) * 100)}%` }} title={`${Number.isFinite(now) ? new Date(timeOf(i)).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', timeZone: 'America/Chicago' }) + ' · ' : ''}${fmt(v, t.unit)}`}/>)}
    </div>
    <p className="hv-axis">{ticks.map(i => <span key={i} style={{ left: `${(i / (n - 1)) * 100}%` }}>{day(timeOf(i))}</span>)}</p>
    {read.length ? <p className="hv-hist-note">Low {fmt(Math.min(...read))} · high {fmt(hi)} · {read.length < n ? `${n - read.length} ${n - read.length === 1 ? 'point' : 'points'} not read` : 'every point read'}</p> : <p className="hv-hist-note">No history read.</p>}
  </div>
}

function TrendCard({ t }: { t: SignalTrend }) {
  const read = t.values.filter((v): v is number => v != null), last = t.values.at(-1)
  if (!read.length) return <div className="hv-card hv-trend" title={t.source}><span className="hv-tl">{t.label}</span><b className="hv-tv hv-unk">not read</b><small>no history read</small></div>
  const lo = Math.min(...read), hi = Math.max(...read), avg = read.reduce((s, v) => s + v, 0) / read.length
  const W = 300, H = 64, y = (v: number) => H - 4 - (hi === lo ? (H - 8) / 2 : ((v - lo) / (hi - lo)) * (H - 10))
  // A gap stays a gap: each run of read points is its own line and its own fill.
  const runs: [number, number][][] = []; let cur: [number, number][] = []
  t.values.forEach((v, i) => { if (v == null) { if (cur.length) runs.push(cur); cur = [] } else cur.push([(i / (t.values.length - 1)) * W, y(v)]) })
  if (cur.length) runs.push(cur)
  const line = (r: [number, number][]) => r.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
  return <div className="hv-card hv-trend" title={t.source}>
    <span className="hv-tl">{t.label}</span>
    <b className="hv-tv">{last == null ? <span className="hv-unk">not read</span> : <>{fmt(last)}<small>{t.unit}</small></>}</b>
    <small>avg {fmt(avg, t.unit)} · high {fmt(hi, t.unit)}</small>
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
      {runs.map((r, k) => <g key={k}><path className="hv-area" d={`${line(r)}L${r.at(-1)![0]},${H}L${r[0][0]},${H}Z`}/><path className="hv-line" d={line(r)} vectorEffect="non-scaling-stroke"/></g>)}
    </svg>
  </div>
}

/* Console's own look (ops-look): its face, its card and border tokens, its state colours, falling back to the world's. */
const STYLE = `
.hv{--hv-fail:var(--destructive,var(--w-fail-ink));--hv-warn:var(--warning,var(--w-warn-ink));--hv-ok:var(--success,var(--w-ok-ink));--hv-unk:var(--muted-foreground,#8f96a6);--hv-r:16px;
  font:15px/1.45 -apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC',var(--font-sans,'Geist Variable'),system-ui,sans-serif;max-width:1180px;margin:0 auto;font-variant-numeric:tabular-nums}
.hv *{box-sizing:border-box}
.hv-card{background:var(--card,#14171e);border:1px solid var(--border,rgb(255 255 255 / .08));border-radius:var(--hv-r);color:var(--foreground,#f2f4f8)}
.hv-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:28px;padding:26px 28px}
.hv-state{display:flex;align-items:center;gap:10px;margin:0;font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.hv-state i{width:10px;height:10px;border-radius:50%;background:currentColor;box-shadow:0 0 0 4px color-mix(in srgb,currentColor 18%,transparent)}
.hv-state.hv-impaired{color:var(--hv-fail)}.hv-state.hv-degraded{color:var(--hv-warn)}.hv-state.hv-healthy{color:var(--hv-ok)}.hv-state.hv-unread{color:var(--hv-unk)}
.hv-verdict{font-size:32px;font-weight:700;letter-spacing:-.02em;line-height:1.15;margin:10px 0}
.hv-verdict span{color:var(--muted-foreground,#8f96a6);font-weight:600}
/* the headline is prose: tabular digits leave a gap after a 1 at 32px ("11" read "1 1"); counts in columns keep them */
.hv-verdict{font-variant-numeric:proportional-nums}
.hv-lead{margin:0 0 18px;color:var(--muted-foreground,#8f96a6);overflow-wrap:anywhere}
.hv-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0;max-width:460px}
.hv-kpis>div{background:color-mix(in srgb,var(--foreground,#fff) 5%,transparent);border-radius:12px;padding:10px 14px}
.hv-kpis dd{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em}.hv-kpis dt{font-size:12px;color:var(--muted-foreground,#8f96a6)}
.hv-kpis .hv-fail dd{color:var(--hv-fail)}.hv-kpis .hv-warn dd{color:var(--hv-warn)}.hv-kpis .hv-unk dd{color:var(--hv-unk)}
.hv-hist{min-width:0;display:flex;flex-direction:column}
.hv-hist-h{display:flex;justify-content:space-between;gap:12px;margin:0;font-size:13px;color:var(--muted-foreground,#8f96a6)}.hv-hist-h b{color:var(--foreground,#f2f4f8);font-size:15px;white-space:nowrap}
.hv-bars{display:flex;align-items:flex-end;gap:3px;height:120px;margin:14px 0 4px}
.hv-bars span{flex:1;min-width:0;border-radius:3px 3px 1px 1px;background:var(--hv-warn);opacity:.85}
.hv-bars span.hv-zero{background:var(--hv-ok);height:3px}
.hv-bars span.hv-gap{height:100%;opacity:1;background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--foreground,#fff) 12%,transparent) 0 3px,transparent 3px 6px)}
.hv-axis{position:relative;height:16px;margin:0;font-size:11px;color:var(--muted-foreground,#8f96a6)}.hv-axis span{position:absolute;top:0;white-space:nowrap}
.hv-hist-note{margin:8px 0 0;font-size:12px;color:var(--muted-foreground,#8f96a6)}
.hv-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:32px 0 12px}
.hv-h h3{margin:0;font-size:20px;font-weight:600;letter-spacing:-.01em}.hv-h>span{font-size:13px;color:var(--muted-foreground,#8f96a6)}
.hv-actions{margin-left:auto;display:flex;gap:6px}
.hv-list{overflow:hidden}
.rw-body .hv-row,.rw-body .hv-more{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;padding:13px 20px;border-top:1px solid var(--border,rgb(255 255 255 / .08))}
.rw-body .hv-row:first-child{border-top:0}.rw-body .hv-row:hover,.rw-body .hv-sys:hover{background:color-mix(in srgb,var(--foreground,#fff) 3%,transparent)}
.rw-body .hv-row:focus-visible,.rw-body .hv-more:focus-visible,.rw-body .hv-sys:focus-visible{outline:2px solid var(--ring,#4da3ff);outline-offset:-2px}
.rw-body .hv-more{display:block;color:var(--primary,#4da3ff);font-size:14px}
.hv-dot{width:10px;height:10px;border-radius:50%;justify-self:center}.hv-dot.hv-fail{background:var(--hv-fail)}.hv-dot.hv-warn{background:var(--hv-warn)}
.hv-row-t{min-width:0;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:baseline}
.hv-row-t b{font-weight:600;overflow-wrap:anywhere}.hv-row-t em{font-style:normal;justify-self:start;font-size:11px;font-weight:600;padding:1px 8px;border-radius:99px;background:color-mix(in srgb,var(--foreground,#fff) 7%,transparent);color:var(--muted-foreground,#8f96a6)}
.hv-row-t small{grid-column:1/-1;font-size:13px;color:var(--muted-foreground,#8f96a6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hv-row-w{font-size:12px;font-weight:600}.hv-row-w.hv-fail{color:var(--hv-fail)}.hv-row-w.hv-warn{color:var(--hv-warn)}
.hv-quiet{margin:0;padding:16px 20px;color:var(--muted-foreground,#8f96a6)}
.hv-systems{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.rw-body .hv-sys{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;padding:18px 20px;min-width:0;background:var(--card,#14171e);border:1px solid var(--border,rgb(255 255 255 / .08));border-radius:var(--hv-r)}
.hv-sys-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.hv-sys-h b{font-size:16px;font-weight:600}
.hv-pill{font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;white-space:nowrap}
.hv-pill.hv-impaired{color:var(--hv-fail);background:color-mix(in srgb,var(--hv-fail) 14%,transparent)}.hv-pill.hv-degraded{color:var(--hv-warn);background:color-mix(in srgb,var(--hv-warn) 14%,transparent)}
.hv-pill.hv-healthy{color:var(--hv-ok);background:color-mix(in srgb,var(--hv-ok) 12%,transparent)}.hv-pill.hv-unread{color:var(--hv-unk);background:color-mix(in srgb,var(--hv-unk) 14%,transparent)}
.hv-ratio{margin:14px 0 8px;font-size:13px;color:var(--muted-foreground,#8f96a6)}.hv-ratio b{font-size:22px;color:var(--foreground,#f2f4f8);font-weight:700;letter-spacing:-.02em;margin-right:2px}
.hv-seg{display:flex;gap:2px;height:6px;border-radius:3px;overflow:hidden;margin-bottom:12px;background:color-mix(in srgb,var(--foreground,#fff) 6%,transparent)}
.hv-seg i.hv-fail{background:var(--hv-fail)}.hv-seg i.hv-warn{background:var(--hv-warn)}.hv-seg i.hv-ok{background:var(--hv-ok)}.hv-seg i.hv-unknown{background:color-mix(in srgb,var(--foreground,#fff) 14%,transparent)}
.hv-who{font-size:13px;color:var(--muted-foreground,#8f96a6);overflow-wrap:anywhere}
.hv-trends{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.hv-trend{padding:18px 20px;display:flex;flex-direction:column;min-width:0}
.hv-tl{font-size:13px;color:var(--muted-foreground,#8f96a6)}.hv-tv{font-size:28px;font-weight:700;letter-spacing:-.02em;margin:4px 0 2px}.hv-tv small{font-size:14px;color:var(--muted-foreground,#8f96a6);font-weight:500;margin-left:2px}
.hv-trend>small{font-size:12px;color:var(--muted-foreground,#8f96a6)}.hv-unk{color:var(--hv-unk)}
.hv-trend svg{display:block;width:100%;height:64px;margin-top:12px}.hv-area{fill:color-mix(in srgb,var(--primary,#4da3ff) 18%,transparent)}.hv-line{fill:none;stroke:var(--primary,#4da3ff);stroke-width:2;stroke-linejoin:round}
.hv-notes{margin:20px 0 0;font-size:13px;color:var(--muted-foreground,#8f96a6)}
@media(min-width:1100px){.hv.hv-has-panel{padding-right:468px;max-width:none}}
@media(max-width:900px){.hv-hero{grid-template-columns:1fr}}
@media(max-width:600px){
  .hv-hero{padding:20px;gap:22px}.hv-verdict{font-size:27px}.hv-bars{height:84px;gap:2px}
  .hv-kpis>div{padding:9px 10px}.hv-kpis dd{font-size:20px}.hv-kpis dt{font-size:11px}
  .hv-systems{grid-template-columns:1fr}.rw-body .hv-row{padding:13px 16px;grid-template-columns:14px minmax(0,1fr) auto;gap:12px;min-height:44px}
  .hv-row-t em{display:none}.hv-h{margin-top:26px}.hv-actions{margin-left:0;flex-basis:100%}.hv-actions [data-slot=button]{min-height:40px}
}
`
