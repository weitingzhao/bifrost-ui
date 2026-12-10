import { ReplyTrail } from './ReplyTrail'
import { LetterBody } from './LetterParts'
import { isWaiting, letterHeadline, waitText } from './letters'
import { chicagoTime, memberName, readFailure } from './names'
import { OfficeWorld } from './OfficeWorld'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, List, LayoutGrid } from 'lucide-react'
import { evidenceThrough, lastAt, projectCommunication, projectionKey, scopeFor, STAGES, STAGE_LABEL, type CommunicationProjection, type CommunicationScope, type CommunicationSnapshot, type Exchange } from './model'
import { worldVars } from '../city/world'
import './communication.css'

/** What a row says of its letter at its end: an open wait first, then the furthest thing recorded. Nothing is inferred. */
function rowState(x: Exchange): { text: string; warn?: boolean } {
  if (x.channel === 'event') return { text: x.stages.delivered ? 'Delivered' : 'Delivery not observed' }
  if (isWaiting(x)) return { text: 'Waiting ' + waitText(x.waitedSeconds ?? 0), warn: true }
  if (x.answeredAt || x.stages.replied) return { text: 'Answered' }
  return { text: x.stages.acknowledged ? 'Read' : x.stages.delivered ? 'Delivered' : 'Delivery not observed' }
}

/**
 * The ledger of letters and event deliveries: one list, and the evidence of the one picked beside it. A read that
 * failed is one line that says why; the empty list and the empty evidence card are not drawn under it.
 */
export function WorkingStudio({ snapshot, stationImage, ledgerOnly = false, selectedId, onSelected, through: controlledThrough, onThrough, scope: controlledScope, onScopeChange, onProjection }: { snapshot: CommunicationSnapshot; stationImage: string; ledgerOnly?: boolean; through?: string; onThrough?: (at: string) => void; selectedId?: string; onSelected?: (id: string) => void; scope?: CommunicationScope; onScopeChange?: (scope: CommunicationScope) => void; onProjection?: (projection: CommunicationProjection) => void }) {
  const [selected, setSelected] = useState<string | null>(selectedId ?? null)
  const select = (id: string) => { setSelected(id); onSelected?.(id) }
  const [layout, setLayout] = useState<'studio' | 'ledger'>(ledgerOnly ? 'ledger' : 'studio')
  const [localScope, setLocalScope] = useState<CommunicationScope>(() => scopeFor(selectedId))
  const { channel, member } = controlledScope ?? localScope
  const changeScope = (next: CommunicationScope) => { if (controlledScope === undefined) setLocalScope(next); onScopeChange?.(next) }
  const setChannel = (c: 'message' | 'event') => changeScope({ channel: c, member: '' })
  const focus = (m: string) => changeScope({ channel, member: m })
  useEffect(() => { if (selectedId !== undefined) { setSelected(selectedId); if (controlledScope === undefined) setLocalScope(s => ({ ...s, channel: scopeFor(selectedId).channel })) } }, [selectedId]) // eslint-disable-line react-hooks/exhaustive-deps
  const [localThrough, setLocalThrough] = useState('')
  const through = controlledThrough ?? localThrough
  const setThrough = (at: string) => { if (controlledThrough === undefined) setLocalThrough(at); onThrough?.(at) }
  const observed = evidenceThrough(snapshot.exchanges, through)
  const projection = projectCommunication(snapshot.exchanges, through, { channel, member }, selected)
  const exchanges = projection.exchanges
  const picked = projection.exchange
  const told = useRef('')
  useEffect(() => { if (!onProjection) return; const key = projectionKey(projection); if (key === told.current) return; told.current = key; const { exchange: _, ...out } = projection; onProjection(out) })
  const label = (id?: string) => memberName(snapshot.members, id, 'Unknown member')
  const row = (x: Exchange) => { const state = rowState(x), at = lastAt(x); return <button key={x.channel + ':' + x.id} className="comm-row" aria-pressed={picked === x} onClick={() => select(x.channel + ':' + x.id)}>
    <strong>{letterHeadline(x)}</strong><span className={'comm-row-state' + (state.warn ? ' is-warn' : '')}>{state.text}</span>
    <small>{label(x.from)} → {label(x.to)}{at ? ' · ' + chicagoTime(at) : ''}</small>
  </button> }
  const { coverage } = snapshot
  const ready = coverage.state === 'ready'
  const listed = ready || observed.length > 0 || Boolean(selected)
  return <section className="comm-studio" style={worldVars()} aria-label="Agent collaboration" data-requested-exchange={selected||undefined} data-resolved-exchange={picked?picked.channel+':'+picked.id:undefined} data-selection-state={selected&&!picked?'missing':picked?'resolved':'empty'}>
    <div className="comm-bar">
      <select aria-label="Communication channel" value={channel} onChange={e => setChannel(e.target.value as 'message' | 'event')}><option value="message">Agent messages</option><option value="event">Event deliveries</option></select>
      {!ledgerOnly && <><button aria-pressed={layout === 'studio'} onClick={() => setLayout('studio')}><LayoutGrid size={16} aria-hidden /> Studio</button><button aria-pressed={layout === 'ledger'} onClick={() => setLayout('ledger')}><List size={16} aria-hidden /> Ledger</button></>}
      {member && <button onClick={() => focus('')}>{label(member)} ×</button>}
      {through && <button onClick={() => setThrough('')}>Return to latest</button>}
      <small>{coverage.updatedAt ? 'Last read ' + chicagoTime(coverage.updatedAt) : 'No successful read yet'}</small>
    </div>
    {!ready && <div className="comm-read" role="status"><strong>{coverage.state === 'error' ? 'Letters not read' : 'Reading letters…'}</strong>{coverage.state === 'error' && <span>{readFailure(coverage.note)}</span>}</div>}
    {observed.some(x => x.issue) && <div className="comm-issues">{observed.filter(x=>x.issue).map(x=><button key={x.channel+':'+x.id} onClick={()=>{setChannel(x.channel);select(x.channel+':'+x.id)}}>! {x.issue!.label} <small>{label(x.from)} → {label(x.to)}</small></button>)}</div>}
    {layout === 'studio' && <OfficeWorld snapshot={{...snapshot, exchanges: observed.filter(x=>x.channel===channel)}} image={stationImage} selected={picked} onSelect={select} onMember={id=>focus(member===id?'':id)} />}
    {listed && <div className={'comm-columns' + (selected ? ' is-picked' : '')}>
      <section className="comm-card comm-list" aria-label="Letters"><header><h3>{channel === 'event' ? 'Deliveries' : 'Letters'}{member ? ' · ' + label(member) : ''}</h3><span>{exchanges.length}</span></header>
        {exchanges.length ? <div className="comm-rows">{exchanges.map(row)}</div> : <p className="comm-note">None in the loaded window. This does not establish inactivity.</p>}
      </section>
      <aside className="comm-card comm-inspector" aria-label="Exchange evidence">
        {picked ? <><header><h3>{letterHeadline(picked)}</h3></header>
          <p className="comm-direction"><span className="comm-name">{label(picked.from)}</span> <ArrowRight size={16} aria-hidden /> <span className="comm-name">{label(picked.to)}</span></p>
          {picked.issue && <div className="comm-issue"><strong>! {picked.issue.label}</strong><small>{picked.issue.evidence.source} · {picked.issue.evidence.id}</small></div>}
          {picked.channel === 'message' && snapshot.letters && <LetterBody key={picked.id} letter={picked} letters={snapshot.letters} />}
          <ReplyTrail exchange={picked} exchanges={observed} asOf={through || coverage.updatedAt} onSelect={select}/>
          <dl>{STAGES.map(stage => <div key={stage}><dt>{STAGE_LABEL[stage]}</dt><dd>{picked.stages[stage]?.map(e => <details key={e.id}><summary>{chicagoTime(e.at,{seconds:true})}</summary><small>{e.source}<br />{e.id}{e.actor ? ' · ' + label(e.actor) : ''}</small></details>) ?? <span className="comm-unknown">Not observed</span>}</dd></div>)}</dl>
          <p className="comm-note"><span>{picked.channel} · {picked.id}</span><br/>Delivery, ACK, acceptance and completion are separate facts. Missing evidence is not a rejection or failure.</p></>
          : <><header><h3>Evidence</h3></header><p role="status">{selected?`Requested communication ${selected} is not in the loaded evidence at this time.`:'Select a letter to see its evidence.'}</p>{selected&&<button className="comm-clear" onClick={()=>select('')}>Clear unavailable selection</button>}</>}
      </aside></div>}
    <details className="comm-fold"><summary>Evidence scope and history</summary><form className="comm-history" onSubmit={event => { event.preventDefault(); const value=String(new FormData(event.currentTarget).get('through') ?? ''); setThrough(value?new Date(value).toISOString():'') }}><label>Evidence through <input aria-label="Evidence through" type="datetime-local" name="through" key={through} defaultValue={through && Number.isFinite(Date.parse(through)) ? new Date(Date.parse(through)-new Date(through).getTimezoneOffset()*60000).toISOString().slice(0,19) : ''} /></label><button type="submit">Apply time</button><small>Filters retained evidence; not a replay of member presence.</small></form><p className="comm-note">{coverage.note}{coverage.truncated ? ' This is a bounded window, not the complete history.' : ''}</p></details>
    {snapshot.members.length > 0 && <details className="comm-fold"><summary>Members and source evidence <span>{snapshot.members.length}</span></summary><div className="comm-members">{snapshot.members.map(m=><p key={m.id}><strong>{memberName(snapshot.members, m.id, m.id)}</strong><span>{m.memberships.map(s=>s.organization+' / '+(s.domain??'No domain')+' · '+s.role).join('; ')||'Not in the seat roster'}</span><small>{m.activity ? m.activity.label+' · '+m.activity.evidence.source+' · '+chicagoTime(m.activity.evidence.at) : 'Activity unknown'}</small></p>)}</div></details>}
  </section>
}
