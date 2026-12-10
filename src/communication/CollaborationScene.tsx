import { useEffect, useRef, useState } from 'react'
import { memberHue, workstation } from './cityArt'
import { spriteUrl } from '../city/sprites'
import { lastAt, type CommunicationSnapshot, type Exchange, type Member } from './model'
import { shortName, toolName } from './names'
import { letterHeadline } from './letters'
import { Glyph } from '../city/worldGlyphs'
import { TOWN_LANDMARKS } from '../city/library/towns'
type Props={snapshot:CommunicationSnapshot; selected?:Exchange; pending?:Exchange; focusedMember:string; historical:boolean; onMember:(id:string)=>void; onSelect:(id:string)=>void
  /** The time the scene stands at (the cutoff in history, else the last read): recency is measured from it. */
  asOf?:string; glyphOf?:(domain:string)=>string|undefined
  /** The City landmark a domain stands as (a TOWN_LANDMARKS key); the room shows it small on its back corner. */
  landmarkOf?:(domain:string)=>string|undefined
  /** No member was read, so the empty scene does not ask the viewer to pick one. */
  noneToPick?:boolean}
/** Landmarks whose detail is lost at the usual size are drawn larger. */
const LARGE_LANDMARKS=new Set(['measuring-office','payload-hangar'])
const landmarkUrls=new Map<string,string>()
/** A City landmark as an image, drawn once per kind; undefined for a kind the catalogue does not have. */
export function landmarkUrl(kind:string):string|undefined{
  if(landmarkUrls.has(kind))return landmarkUrls.get(kind)
  const make=TOWN_LANDMARKS[kind];if(!make)return undefined
  const url=spriteUrl(make());landmarkUrls.set(kind,url);return url
}
/** A room counts as quiet when nothing of its own is recorded for this long. */
export const QUIET_AFTER_MS=3*3600_000
/**
 * The latest thing a member itself is recorded doing, by the time looked at: its activity or work report, a letter it
 * sent, an ACK it gave. Never inferred from letters to it.
 */
export function lastSeenAt(m:Member,exchanges:readonly Exchange[],asOf?:string):number|undefined{
  const cutoff=asOf?Date.parse(asOf):Infinity
  const times=[m.activity?.evidence.at,m.work?.evidence.at,...exchanges.flatMap(x=>[...(x.from===m.id?x.stages.sent??[]:[]),...(x.to===m.id?x.stages.acknowledged??[]:[])].map(e=>e.at))]
    .map(t=>t?Date.parse(t):NaN).filter(t=>Number.isFinite(t)&&t<=cutoff)
  return times.length?Math.max(...times):undefined
}
const ago=(ms:number)=>ms<3600_000?Math.max(1,Math.round(ms/60_000))+' min':Math.round(ms/3600_000)+' h'
/** A local collaboration lens, using City's existing drawing kit, never a simulated workflow. */
// A letter always shows both parties and the line between them: the selected
// one, else a requested one not in view yet (pending, drawn faint). A party the source does not name is drawn as an
// unknown seat with a dashed outline, never left out.
const UNKNOWN_FROM='\u0000unknown-sender', UNKNOWN_TO='\u0000unknown-recipient'
export function CollaborationScene({snapshot,selected,pending,focusedMember,historical,onMember,onSelect,asOf,glyphOf,landmarkOf,noneToPick}:Props){
 const letter=selected??pending
 const pair=letter?[letter.from||UNKNOWN_FROM,letter.to||UNKNOWN_TO]:[]
 const ids=[...new Set([...pair,focusedMember].filter((id):id is string=>Boolean(id)))].slice(0,3)
 const members=ids.flatMap(id=>{if(id===UNKNOWN_FROM||id===UNKNOWN_TO)return [{id,label:id===UNKNOWN_FROM?'Unknown sender':'Unknown recipient',memberships:[]}];const m=snapshot.members.find(m=>m.id===id);return m?[m]:[{id,label:shortName(id),memberships:[]}]})
 const seen=useRef(new Set<string>()),initialized=useRef(false)
 const [pulse,setPulse]=useState('')
 useEffect(()=>{const keys=new Set(snapshot.exchanges.map(x=>x.channel+x.id+lastAt(x)));const key=selected?selected.channel+selected.id+lastAt(selected):'';if(initialized.current&&key&&!seen.current.has(key)&&!historical)setPulse(key);seen.current=keys;initialized.current=true},[snapshot.exchanges,selected,historical])
 const positions=members.map((_,i)=>({x:members.length===1?50:members.length===2?27+i*46:18+i*32,y:48}))
 return <section className="agent-city-scene" aria-label="Collaboration workspace">
  <div className="agent-scene-ground"/>
  {members.length>1&&letter&&<svg className="agent-scene-links" viewBox="0 0 1000 500" aria-label="Selected communication path"><defs><marker id="agent-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="none" stroke="currentColor"/></marker></defs><path key={pulse} className={!historical&&pulse?'agent-evidence-pulse':''} d={`M ${positions[0].x*10} 185 Q 500 20 ${positions[1].x*10} 185`} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={selected?.stages.delivered?undefined:'7 6'} opacity={selected?1:.55} markerEnd="url(#agent-arrow)"/></svg>}
  {members.map((m,i)=>{const unknown=m.id===UNKNOWN_FROM||m.id===UNKNOWN_TO;const seen=unknown?undefined:lastSeenAt(m,snapshot.exchanges,asOf);const now=asOf?Date.parse(asOf):NaN;const since=seen!==undefined&&Number.isFinite(now)?now-seen:undefined;const quiet=!unknown&&(since===undefined||since>QUIET_AFTER_MS);const seat=m.memberships[0];const glyph=seat?.domain&&glyphOf?glyphOf(seat.domain):undefined;const landmark=seat?.domain&&landmarkOf?landmarkOf(seat.domain):undefined;const landmarkSrc=landmark?landmarkUrl(landmark):undefined
  return <button className={'agent-city-station'+(unknown?' is-unknown':'')+(!selected&&pending?' is-pending':'')+(quiet?' is-quiet':'')} style={{left:positions[i].x+'%',top:positions[i].y+'%'}} key={m.id} aria-label={'Inspect '+m.label} onClick={()=>{if(m.id!==UNKNOWN_FROM&&m.id!==UNKNOWN_TO)onMember(m.id)}}><img src={spriteUrl(workstation(m.id))} alt=""/>{landmarkSrc&&<span className={'agent-room-landmark'+(LARGE_LANDMARKS.has(landmark!)?' is-large':'')+(positions[i].x<50?' is-west':'')} data-landmark={landmark} title={seat?.domain+' domain stands as '+landmark+' in City'}><img src={landmarkSrc} alt=""/></span>}<span className="agent-station-name" style={{borderTopColor:memberHue(m.id)}}><strong>{m.label}</strong>
   <small className="agent-station-domain">{unknown?'The ledger does not name this party':seat?<>{glyph&&<Glyph name={glyph} size={12} title={seat.domain+' domain'}/>}{seat.domain??'No domain'}</>:'Not in the seat roster'}</small>
   {seat&&<small>{seat.role}{m.memberships.length>1?' · '+m.memberships.length+' memberships':''}{m.tool?' · '+toolName(m.tool):''}</small>}
   {!unknown&&<small className={'agent-station-seen'+(quiet?'':' is-recent')} title={'Recency of what this member itself is recorded doing (its reports, letters it sent, ACKs it gave); quiet after '+QUIET_AFTER_MS/3600_000+' h'}>{since===undefined?'Nothing of its own recorded':quiet?'Quiet · last seen '+ago(since)+' ago':'Seen '+ago(since)+' ago'}</small>}
   {!historical&&(m.work?.doing||m.activity?.label)&&<small className="agent-station-work">{m.work?.doing||m.activity?.label}</small>}</span></button>})}
  {selected?<button className="agent-scene-exchange" onClick={()=>onSelect(selected.channel+':'+selected.id)}><strong>{selected.issue?'! '+selected.issue.label:letterHeadline(selected)}</strong><span>Inspect communication →</span></button>
   :pending&&<div className="agent-scene-exchange is-pending"><strong>{letterHeadline(pending)??'letter'}</strong><span>Not at this time yet</span></div>}
  {!members.length&&!noneToPick&&<p className="agent-scene-empty">Select a member to explore their work and collaborations.</p>}
  <p className="agent-scene-legend" title={'Solid path: '+(selected?.channel==='event'?'consumer receipt':'inbox evidence')+'. Dashed: delivery not observed. Color identifies a member, never status. A dim room: nothing of its own recorded in the last 3 h.'}>Solid: {selected?.channel==='event'?'receipt':'delivered'} · Dashed: not observed · Color = member · Dim = quiet 3 h</p>
 </section>
}
