import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useObservationContext } from '../observation-context'
import { CardView } from '../city/CardView'
import { meterText, type Path } from '../city/places'
import { SignalMap } from './SignalMap'
import { ControlRoom } from './ControlRoom'
import { HealthOverview } from './HealthOverview'
import { SegmentControl } from '../data-display/SegmentControl'
import { Button } from '../ui/button'
import { IconActionButton } from '../data-display/IconActionButton'
import { Switch } from '../ui/switch'
import { SelectMenu } from '../ui/select-menu'
import { Disclosure } from '../ui/disclosure'
import { objectsIn, pathKey, readQuality, type ObservationSnapshot } from './model'
import { anomalyLayer, readingView } from './views'
import { WorldFrame, type WorldFrameProps } from '../city/WorldFrame'
import { worldVars, type StatusWord } from '../city/world'

export type RuntimeWorldControl = ReturnType<typeof useObservationContext>
type Links = readonly { label: string; href: string }[]
/**
 * 0.41.0: the one world frame. Given, the scene wears the engine's WorldFrame
 * instead of its own kicker and place links: the host says only the other places' addresses and its environment;
 * where you are, live or pinned and its time, and the alerts corner come from the snapshot this scene shows.
 */
export type RuntimeWorldFrame = Pick<WorldFrameProps, 'hrefs' | 'env' | 'identity' | 'back' | 'notice' | 'waiting'> & {
  /** 0.74.0: the host's own words for the frame's second row, after the observation's (e.g. what the address came with). */
  note?: ReactNode
}
/**
 * focus / onFocus (0.74.0): the control room's opened item, held by the host (its address); see ControlRoom.
 * layer (0.112.0): the layer the scene opens on when the host projects Flows (an address such as Signals' Flows).
 * flowsTools (0.112.0): the host's own tools under the Flows board, e.g. a lookup the board's lamps cannot hold.
 */
export type RuntimeWorldProps = { links?: Links; frame?: RuntimeWorldFrame; focus?: string | null; onFocus?: (id: string | null) => void; layer?: 'readings' | 'flows'; flowsTools?: ReactNode } & (
  | { snapshot: ObservationSnapshot; observation?: never }
  | { observation: RuntimeWorldControl; snapshot?: never }
)
/** Standalone owns one context; controlled mode mounts no private pin or clock. */
export function RuntimeWorld(props: RuntimeWorldProps) {
  return props.observation
    ? <RuntimeWorldScene observation={props.observation} links={props.links} frame={props.frame} focus={props.focus} onFocus={props.onFocus} layer={props.layer} flowsTools={props.flowsTools}/>
    : <IndependentRuntimeWorld snapshot={props.snapshot} links={props.links} frame={props.frame} focus={props.focus} onFocus={props.onFocus} layer={props.layer} flowsTools={props.flowsTools}/>
}
type Focus = { focus?: string | null; onFocus?: (id: string | null) => void; layer?: 'readings' | 'flows'; flowsTools?: ReactNode }
function IndependentRuntimeWorld({snapshot, ...rest}: {snapshot: ObservationSnapshot; links?: Links; frame?: RuntimeWorldFrame} & Focus) {
  const observation = useObservationContext(snapshot)
  return <RuntimeWorldScene observation={observation} {...rest}/>
}
function RuntimeWorldScene({observation, links = [], frame, focus, onFocus, layer: openOn, flowsTools}: {observation: RuntimeWorldControl; links?: Links; frame?: RuntimeWorldFrame} & Focus) {
  const [sourceSelection,setSourcePanel]=useState<string|null>(null)
  const [panel,setPanel]=useState<'evidence'|'alerts'|'communication'|'readings'|null>(null)
  const [alerts,setAlerts]=useState(true)
  // 0.69.0: the control room is the first screen when the host projects one; the card wall stays behind "All signals".
  const [all,setAll]=useState(false)
  // 0.79.0: Readings | Flows when the host projects Flows; one layer at a time (a phone shows one board).
  const [layer,setLayer]=useState<'readings'|'flows'>(openOn??'readings')
  // 0.115.0: the health overview is the first screen; a system card opens a board at its stage. An address that names
  // Flows lands on the Flows board, as before.
  const [board,setBoard]=useState<{stage?:string}|null>(openOn==='flows'?{}:null)
  const openBoard=(b:'readings'|'flows',stage?:string)=>{setLayer(b);setBoard({stage})}
  const {snapshot:shown,latest:snapshot,context,pinned,select,setMetrics,pin,resume}=observation
  const {selected,metrics,at}=context
  useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setPanel(null)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
  const sourcePanel=sourceSelection ? Object.values(shown.layerPanels??{}).flat().find(p=>p.id===sourceSelection)??{id:sourceSelection,label:sourceSelection,blocks:[{kind:'note' as const,text:'Selected source is not represented in this snapshot.'}]} : null
  const objects=useMemo(()=>objectsIn(shown.content.tree),[shown.content.tree]), devices=objects.filter(o=>o.place.kind==='building')
  const key=pathKey(selected),object=objects.find(o=>pathKey(o.path)===key)
  const reads=shown.evidence[sourcePanel?.id??key]??[]
  const choose=(p:Path)=>{select(p);setSourcePanel(null);setPanel('evidence')}
  const blocks=panel==='alerts'?anomalyLayer.present(shown,context):panel==='readings'?readingView.present(shown,context):panel==='communication'?shown.layerPanels?.communication??[]:[]
  const firing=shown.content.alerts?.alerts
  const pinBtn=<Button variant="secondary" data-hit="" onClick={()=>pinned?resume():pin()}>{pinned?'Return to live':'Pin snapshot'}</Button>
  return <main className={frame?'runtime-world rw-framed':'runtime-world'} style={worldVars()} aria-label="Runtime observation mode">
    <style>{STYLE}</style>

    {frame
      ? <WorldFrame here="signals" crumbs={[{label:'Signals'},...(sourcePanel&&panel==='evidence'?[{label:sourcePanel.label}]:object&&panel==='evidence'?[{label:object.place.label}]:[])]} hrefs={frame.hrefs} env={frame.env} identity={frame.identity} back={frame.back} notice={frame.notice} waiting={frame.waiting}
          time={observation.time} alerts={{...frameAlerts(shown.content.alerts),onOpen:()=>setPanel('alerts')}}
          context={<>{shown.provenance==='fixture'?'Simulated observation':shown.provenance==='recorded'?'Recorded observation':pinned?'Pinned observation':'Live observation'} · captured <time dateTime={shown.capturedAt} title={shown.capturedAt}>{local(shown.capturedAt)}</time>{pinned?` · latest incoming ${local(snapshot.capturedAt)}`:''}{frame.note}</>}/>
      : <header className="rw-top"><div><span className="rw-eyebrow">BIFROST / SIGNALS</span><h1>Signal village.</h1></div><nav aria-label="Observation mode"><span aria-current="page">Signals</span>{links.map(link=><a key={link.label} href={link.href}>{link.label}</a>)}</nav></header>}
    <div className="rw-body">
    {shown.controlRoom&&!all&&!board
      ? <HealthOverview readings={shown.controlRoom} flows={shown.flows} at={at} focus={focus} onFocus={onFocus} onBoard={openBoard} actions={<>{pinBtn}<Button variant="ghost" data-hit="" onClick={()=>setAll(true)}>All signals</Button></>}/>
      : <>
    {shown.flows&&!all&&<SegmentControl className="rw-layers" size="md" ariaLabel="Signals layer" value={layer} onChange={v=>setLayer(v as 'readings'|'flows')} options={[{value:'readings',label:'Readings'},{value:'flows',label:'Flows'}]}/>}
    {shown.flows&&!all&&layer==='flows'
      ? <><ControlRoom model={shown.flows} stage={layer==='flows'?board?.stage:undefined} onAll={()=>setAll(true)} actions={<><Button variant="ghost" data-hit="" onClick={()=>setBoard(null)}>‹ Health</Button>{pinBtn}</>}/>{flowsTools}</>
      : shown.controlRoom&&!all
      ? <ControlRoom model={shown.controlRoom} stage={board?.stage} focus={focus} onFocus={onFocus} onAll={()=>setAll(true)} actions={<><Button variant="ghost" data-hit="" onClick={()=>setBoard(null)}>‹ Health</Button>{pinBtn}</>}/>
      : <>
    <div className="rw-status">{/* Framed: mode and time live in the frame; the scene keeps only what it holds. */}{!frame&&<><span className="rw-signal"/><strong>{shown.provenance==='fixture'?'SIMULATED':pinned?'PINNED OBSERVATION':shown.provenance==='recorded'?'RECORDED OBSERVATION':'LIVE OBSERVATION'}</strong></>}<span>{shown.layerPanels?.domains?.length??'?'} domains · {shown.layerPanels?.ci?.length??'?'} CI pipelines · {shown.layerPanels?.data?.length??'?'} data stations · {devices.length} devices{shown.layerPanels?.workloads?` · ${shown.layerPanels.workloads.length} namespaces`:''}</span>{!frame&&<time>{shown.capturedAt}</time>}</div>
    <div className="rw-tools" aria-label="Scene layers"><label className="rw-switch"><Switch checked={metrics} onCheckedChange={setMetrics}/>Measurements</label><label className="rw-switch"><Switch checked={alerts} onCheckedChange={setAlerts}/>Alert markers</label><Button variant="secondary" data-hit="" aria-pressed={panel==='communication'} onClick={()=>setPanel(panel==='communication'?null:'communication')}>Communication</Button><Button variant="secondary" data-hit="" onClick={()=>pinned?resume():pin()}>{pinned?'Return to live':'Pin snapshot'}</Button>{shown.controlRoom&&<Button variant="ghost" data-hit="" onClick={()=>{setAll(false);setBoard(null)}}>Overview</Button>}</div>
    {selected.length>0&&!object&&<p role="status">Selected object {key} is not represented in this snapshot. Selection retained.</p>}
    <SignalMap snapshot={shown} at={at} metrics={metrics} onSelect={choose} onEvidence={p=>{setSourcePanel(p.id);setPanel('evidence')}}/>
    {alerts&&<div className="sm-alerts">{firing?`${firing.length} reported alerts`:'Alert coverage unknown'} · <Button variant="ghost" data-hit="" onClick={()=>setPanel('alerts')}>Read alert evidence ↗</Button></div>}<footer className="rw-bottom"><div><span className="rw-eyebrow">OPERATING CONTEXT</span><p>{pinned?'Background reads continue. This scene retains its captured evidence.':'Reported state, not an invented health score.'}</p><small>{pinned?`Latest incoming: ${snapshot.capturedAt}`:'All regions on one page · select evidence for source and time'}</small></div><div className="rw-bottom-actions"><Button variant="ghost" data-hit="" className="rw-alert-button" onClick={()=>setPanel('alerts')}>{firing?`${firing.length} reported alerts`:'Alert coverage unknown'} <span>↗</span></Button><label className="rw-selector">Inspect device<SelectMenu aria-label="Inspect device" placeholder="Select a device" value={devices.find(d=>key===pathKey(d.path)||key.startsWith(pathKey(d.path)+'/'))?.path.map(encodeURIComponent).join('/')??''} onValueChange={v=>choose(v.split('/').filter(Boolean).map(decodeURIComponent))} options={[{value:'',label:'No device'},...devices.map(d=>({value:pathKey(d.path),label:d.place.label}))]}/></label><Button variant="ghost" data-hit="" onClick={()=>setPanel('readings')}>Readings ↗</Button></div></footer>
      </>}
      </>}
    </div>
    {panel&&<aside className="rw-panel" aria-label="Runtime evidence"><header><span className="rw-eyebrow">{panel==='evidence'?'SOURCE EVIDENCE':panel.toUpperCase()}</span><IconActionButton variant="close" ariaLabel="Close evidence" onClick={()=>setPanel(null)}/></header>
      {panel==='evidence'&&<><h2>{sourcePanel?.label??object?.place.label??'Object not represented'}</h2><p className="rw-path">{sourcePanel?.id??key}</p>{sourcePanel&&<CardView body={sourcePanel.blocks}/>}<p>{sourcePanel?'Source projection':object?.place.state??'Unknown'} · {readQuality(reads,at)}</p>
        {!sourcePanel&&object?.place.children.map(p=><button className="rw-resource" key={p.id} onClick={()=>choose([...selected,p.id])}><span>{p.label}</span><strong>{meterText(p.meter)??p.state??'Not measured'}</strong><span>↗</span></button>)}
        {!sourcePanel&&object?.place.meter&&<p>{meterText(object.place.meter)} · raw {object.place.meter.used??'unknown'} / {object.place.meter.of??'unknown'} {object.place.meter.unit}</p>}
        <p>Context: {at}</p>{!reads.length&&<p>Source evidence not supplied. Unknown.</p>}{reads.map((r,i)=><Disclosure defaultOpen key={r.source+i} title={`${r.outcome} · ${r.detail??'Source evidence'}`}><p>{r.source}</p><dl><dt>Evaluated</dt><dd>{r.evaluatedAt??'Unknown'}</dd><dt>Received</dt><dd>{r.receivedAt}</dd><dt>Refresh deadline</dt><dd>{r.expiresAt??'Not supplied'}</dd></dl></Disclosure>)}
      </>}
      {blocks.map(b=><section key={b.id}><h2>{b.label}</h2><CardView body={b.blocks} open={id=>choose(id.split('/').filter(Boolean).map(decodeURIComponent))}/></section>)}
      {panel==='communication'&&!blocks.length&&<p>No shared communication coverage supplied.</p>}
      <p className="rw-disclaimer">Read-only evidence. No message ACK, approval or handling action is performed.</p>
    </aside>}
  </main>
}
/** The alerts corner from the scene's own alert read: the same count City's frame shows; not read is not 0. */
const WORD = { critical: 'fail', warning: 'warn', info: 'info' } as const
function frameAlerts(read: ObservationSnapshot['content']['alerts']): { count: number | null; worst?: StatusWord; why?: string } {
  if (!read) return { count: null, why: 'Alerts not supplied in this snapshot' }
  if (!read.alerts) return { count: null, why: read.why }
  const alerts = read.alerts
  const worst = (['critical', 'warning', 'info'] as const).find(g => alerts.some(a => a.severity === g))
  return { count: alerts.length, ...(worst ? { worst: WORD[worst] } : {}), why: 'From ' + read.source }
}
/** 0.83.1: a capture time as the operator's clock reads it (America/Chicago), the ISO time kept in the title. */
const local=(iso:string)=>{const t=new Date(iso);return Number.isNaN(t.getTime())?iso:t.toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'short'})}
const STYLE=`
.runtime-world{position:absolute;top:0;left:0;right:0;min-height:100vh;overflow:visible;z-index:40;color:var(--foreground,#f3e9cc);background:var(--background,#20283d);font:12px/1.45 var(--w-mono,ui-monospace,monospace);isolation:isolate;padding:24px 30px;--rw-line:#5a6074}.runtime-world.rw-framed{padding:0}.rw-framed>.rw-body,.rw-framed>.rw-panel{font:14px/1.45 -apple-system,BlinkMacSystemFont,'SF Pro Text','PingFang SC',var(--font-sans,'Geist Variable'),system-ui,sans-serif}.rw-framed .rw-eyebrow,.rw-framed .rw-disclaimer,.rw-framed .rw-path,.rw-framed .rw-panel .g2-table{font-size:12px;letter-spacing:0}.rw-framed .rw-layers{display:flex;width:fit-content;max-width:100%;margin:0 0 16px max(0px,calc((100% - 1180px) / 2))}.rw-framed>.rw-body{padding:18px 30px 24px;animation:rw-in 150ms ease-out}@keyframes rw-in{from{opacity:0}to{opacity:1}}@media(prefers-reduced-motion:reduce){.rw-framed>.rw-body{animation:none}}.rw-framed .rw-panel{top:104px}.runtime-world *{box-sizing:border-box}.rw-top{display:flex;align-items:center;justify-content:space-between;gap:18px}.rw-eyebrow{font-size:10px;letter-spacing:.14em;color:var(--muted-foreground,#ddc887)}.rw-top h1{font:700 30px/1.2 ui-monospace,monospace;margin:5px 0 15px;letter-spacing:-1px}.rw-top nav{display:flex;gap:3px;background:#151d30;padding:5px;border:2px solid #647088;box-shadow:3px 3px 0 #111827}.rw-top a,.rw-top nav>span{padding:8px 14px;text-decoration:none;color:#cad5e5}.rw-top nav>span{background:#e8cb7c;color:#25283a}.rw-status,.rw-tools{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin:10px 0;color:var(--muted-foreground,#bcc7d9)}.rw-status strong{color:var(--foreground,#f2d27a)}.rw-status time{font-size:10px;margin-left:auto}.rw-tools{gap:8px;margin-bottom:24px}.rw-body button:where(:not([data-slot],[data-sr-close]):not([data-slot] button)),.rw-body select,.rw-panel button:where(:not([data-slot],[data-sr-close]):not([data-slot] button)){font:inherit;cursor:pointer;border:1px solid var(--border,#6c738b);border-radius:6px;background:var(--muted,#323c56);color:var(--foreground,#f5ecd2);padding:7px 10px}.rw-body button:where(:not([data-slot],[data-sr-close]):not([data-slot] button)):hover,.rw-panel button:where(:not([data-slot],[data-sr-close]):not([data-slot] button)):hover{border-color:var(--ring,#f2d27a)}.runtime-world :focus-visible{outline:2px solid var(--ring,#f2d27a);outline-offset:3px}.rw-tools label{padding:5px 8px}.rw-layers{margin:0 0 12px}.rw-switch{display:inline-flex;align-items:center;gap:8px;min-height:40px;cursor:pointer}@media(max-width:700px){.rw-panel .g2-table thead{display:none}.rw-panel .g2-table tr{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;padding:6px 0;border-bottom:1px solid var(--border,#5a6980)}.rw-panel .g2-table td{border:0;padding:1px 0;font-size:12px;overflow-wrap:anywhere}.rw-panel .g2-table td:first-child{font-weight:600}.rw-panel .g2-table td:nth-child(n+3){grid-column:1/-1;color:var(--muted-foreground,#ccd5e5)}}.rw-panel>header button{position:relative}.rw-panel>header button::after{content:'';position:absolute;inset:-10px}.rw-body [data-slot=button]{font-size:14px}@media(max-width:700px){.rw-body [data-slot=button]{min-height:40px}}@media(max-width:700px){.rw-layers button{min-height:40px}}@media(max-width:700px){.rw-panel [data-slot=disclosure-summary]{min-height:40px}}.rw-tools input{accent-color:var(--ring,#f2d27a)}.signal-map{display:grid;grid-template-columns:1fr 1fr;gap:22px}.sm-domains,.sm-infra,.sm-workloads{grid-column:1/-1}.sm-workloads .sm-plots{grid-template-columns:repeat(6,minmax(0,1fr))}.sm-region>header{display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-wrap:wrap}.sm-region h2{font-size:16px;margin:0;color:var(--foreground,#f0dba0)}.sm-region header p{font-size:10px;color:var(--muted-foreground,#aab7c8);margin:0;flex:1}.sm-region header>span:last-child{font-size:10px;color:var(--muted-foreground,#d1dbdf)}.sm-number{background:var(--muted,#f2d27a);color:var(--foreground,#262d40);border:1px solid var(--border,transparent);border-radius:4px;padding:2px 7px;font-weight:bold}.sm-plots{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:12px;padding:12px;background:#66766e;border:2px solid #617568;box-shadow:4px 4px 0 #121c2b;background-image:linear-gradient(90deg,#ffffff03 1px,transparent 1px),linear-gradient(#ffffff03 1px,transparent 1px);background-size:16px 16px}.sm-ci .sm-plots{grid-template-columns:repeat(3,minmax(0,1fr))}.sm-infra .sm-plots{grid-template-columns:repeat(7,minmax(0,1fr))}.sm-domains .sm-plots{grid-template-columns:repeat(7,minmax(0,1fr))}.sm-plot{min-width:0;border:0;background:#e7dfc5;box-shadow:3px 4px 0 #354b43;color:#303447;display:flex;flex-direction:column}.sm-ground{position:relative;height:72px;background:#8eae84;border-bottom:3px solid #688b68;overflow:hidden;background-image:linear-gradient(30deg,#ffffff08 25%,transparent 25%,transparent 75%,#ffffff08 75%);background-size:24px 24px}.sm-ground img{position:absolute;height:74px;width:110px;object-fit:contain;left:50%;transform:translateX(-50%);top:-7px}.sm-ground h3 svg{flex:none}.sm-ground h3{display:flex;align-items:center;justify-content:center;gap:5px;position:absolute;bottom:0;left:4px;right:4px;text-align:center;margin:0;padding:3px;background:#25344a;color:#f5e7bd;font-size:12px;border:1px solid #bdc093;overflow-wrap:anywhere}.sm-readings{padding:8px;font-size:10px;flex:1}.sm-readings p{margin:4px 0;overflow-wrap:anywhere}.sm-readings>p{display:flex;gap:6px;justify-content:space-between}.sm-readings>p>span{flex:none;overflow-wrap:normal}.sm-readings>p>b{min-width:0;text-align:right}.sm-readings b{font-weight:500}.sm-readings .g2-table{width:100%;border-collapse:collapse}.sm-readings th{text-align:left;font-weight:400;color:#555868}.sm-readings td{text-align:right}.sm-readings td,.sm-readings th{padding:2px 0}.sm-readings .g2-warn{color:#8a5a00;font-weight:700}.sm-readings .g2-unknown{color:#656170}.sm-readings .g2-fail{color:#b91c1c;font-weight:700}.sm-readings .g2-boundary{color:#475569}.sm-readings .g2-pending{color:#7a8492}.sm-readings .g2-info{color:#0369a1}.sm-word{font-weight:700}.sm-ok{color:inherit}.sm-warn{color:#8a5a00}.sm-fail{color:#b91c1c}.sm-boundary{color:#475569}.sm-unknown{color:#656170}.sm-pending{color:#7a8492}.sm-info{color:#0369a1}.sm-readings .g2-card-note{font-size:9px;line-height:1.4;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.sm-readings .g2-facts{margin:0}.sm-readings .g2-facts>div{display:flex;gap:5px;justify-content:space-between;flex-wrap:wrap}.sm-readings dt{color:#555868}.sm-readings dd{margin:0}.sm-readings small{font-size:9px}.sm-readings .g2-note{font-size:10px;line-height:1.4;color:#555868;overflow-wrap:anywhere}.rw-body .sm-evidence{font-size:9px;border:0;border-top:1px solid #b7b29e;box-shadow:none;color:#414c5d;background:#d9d4bc;text-align:left;padding:6px 8px}.sm-empty{padding:15px;color:var(--muted-foreground,#d6dfdf)}.sm-alerts{padding:12px 0;color:var(--muted-foreground,#f3c996)}.sm-alerts button{font-size:10px}.rw-bottom{display:flex;justify-content:space-between;gap:16px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border,#4e5b70);color:var(--muted-foreground,#aab7c8)}.rw-bottom p{margin:5px 0}.rw-bottom small{font-size:10px}.rw-bottom-actions{display:flex;gap:8px;align-items:end}.rw-selector{display:grid;gap:4px;font-size:10px}.rw-selector select{max-width:180px}@media(max-width:700px){.rw-selector{font-size:12px}.rw-selector [data-slot=select-menu-trigger]{min-height:40px}}.rw-panel{position:fixed;z-index:50;top:90px;right:24px;bottom:24px;width:440px;max-width:calc(100% - 32px);background:var(--card,#273249);color:var(--foreground,#f3e9cc);border:1px solid var(--border,#c5b578);border-radius:12px;box-shadow:0 18px 60px var(--background,#101827);padding:20px;overflow:auto}.rw-panel>header{display:flex;justify-content:space-between;align-items:center}.rw-panel h2{font-size:20px}.rw-panel p,.rw-panel dd{overflow-wrap:anywhere;color:var(--muted-foreground,#ccd5e5)}.rw-panel details:where(:not([data-slot=disclosure])){padding:14px 0;border-top:1px solid var(--border,#5d6b80);font-size:11px}.rw-panel dd{margin:0 0 8px}.rw-panel dt{color:var(--muted-foreground,#a6b6cd)}.rw-resource{display:flex;width:100%;justify-content:space-between;margin:8px 0}.rw-panel .g2-table{width:100%;border-collapse:collapse;font-size:11px}.rw-panel td,.rw-panel th{padding:6px;border-bottom:1px solid var(--border,#5a6980);text-align:left}.rw-panel .g2-link{color:var(--foreground,#f2d27a);text-decoration:underline}.rw-disclaimer{font-size:10px}.rw-path{font-size:10px}.sm-readings [data-tone=good]{color:#246647}.sm-readings [data-tone=warn]{color:#99461c}.sm-readings [data-tone=unknown]{color:#666276}@media(min-width:1500px){.sm-infra .sm-plots{grid-template-columns:repeat(7,minmax(0,1fr))}}@media(max-width:1100px){.sm-infra .sm-plots,.sm-workloads .sm-plots{grid-template-columns:repeat(4,minmax(0,1fr))}.sm-domains .sm-plots{grid-template-columns:repeat(4,minmax(0,1fr))}.signal-map{grid-template-columns:1fr}.rw-bottom{display:block}.rw-bottom-actions{margin-top:15px}}@media(max-width:600px){.runtime-world{padding:14px}.rw-framed>.rw-body{padding:12px 14px}.rw-top{align-items:start}.rw-top h1{font-size:21px}.rw-top a,.rw-top nav>span{padding:6px;font-size:10px}.rw-status time{margin:0}.sm-infra .sm-plots,.sm-ci .sm-plots,.sm-domains .sm-plots,.sm-workloads .sm-plots,.sm-plots{grid-template-columns:repeat(2,minmax(0,1fr));padding:7px;gap:8px}.sm-region header p{flex-basis:100%}.rw-bottom-actions{flex-wrap:wrap}.rw-panel{right:16px;top:70px}.sm-readings{font-size:10px}.sm-readings>p{flex-wrap:wrap;column-gap:4px}.sm-readings>p>b{flex-basis:100%;text-align:left}.rw-tools label{min-height:44px;display:flex;align-items:center;gap:6px}}
`
