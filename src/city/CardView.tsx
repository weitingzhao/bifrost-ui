import { useEffect, useRef, useState } from 'react'
import './cardParts.css'
import { isRead, type Block, type CardBody, type Cell, type Meter, type Tone, type Word } from './cards'

/** The engine draws a card from its data (cards.ts); the content never writes the markup. */

const TONE: Record<Tone, string> = { good: '', ok: '', warn: 'g2-warn', fail: 'g2-fail', boundary: 'g2-boundary', unknown: 'g2-unknown', pending: 'g2-pending', info: 'g2-info' }
const toneClass = (t?: Tone) => (t ? TONE[t] : '')

/** A computed share as a thin bar; the words beside it say the numbers (the bar alone is never the only reading). */
function MeterBar({ m }: { m: Meter }) {
  const share = m.of > 0 ? Math.max(0, Math.min(1, m.done / m.of)) : 0
  return <span className={cx('g2-meter', toneClass(m.tone))} role="meter" aria-valuemin={0} aria-valuemax={m.of} aria-valuenow={m.done} aria-label={`${m.done} of ${m.of}`}>
    <span className="g2-meter-fill" style={{ width: `${share * 100}%` }} />
  </span>
}

function WordView({ w }: { w: Word }) {
  if (typeof w !== 'object') return <>{w}</>
  if (w.fold) return <details className={cx('g2-fold', toneClass(w.tone))}><summary title={w.title}>{w.text}</summary></details>
  return <span className={toneClass(w.tone)} title={w.title}>
    {w.text}{w.mark && <span className={toneClass(w.mark.tone ?? 'warn')}> · {w.mark.text}</span>}
    {w.meter && <MeterBar m={w.meter} />}
  </span>
}

const isLines = (c: Cell): c is { lines: Word[]; more?: number; empty?: string } => typeof c === 'object' && 'lines' in c
const cellTone = (c: Cell) => (typeof c === 'object' && !isLines(c) ? c.tone : undefined)
const wordText = (w: Word) => (typeof w === 'object' ? `${w.text}` : `${w}`)
/** A cell holding a long unbroken run (a route, a package path) may break anywhere; a short word never breaks inside. */
const LONG_RUN = /\S{18,}/
const isLong = (c: Cell) => (isLines(c) ? c.lines.some(w => LONG_RUN.test(wordText(w))) : LONG_RUN.test(wordText(c)))
const cx = (...names: (string | undefined | false)[]) => names.filter(Boolean).join(' ') || undefined

function CellView({ c }: { c: Cell }) {
  if (!isLines(c)) return <WordView w={c} />
  if (c.lines.length === 0) return <span className="g2-unknown">{c.empty ?? 'none'}</span>
  return <>
    {c.lines.map((w, i) => <div key={i}><WordView w={w} /></div>)}
    {c.more ? <div className="g2-unknown">+{c.more} more</div> : null}
  </>
}

/** An address inside this app (a hash route): the only kind a card row may link to. */
const isInApp = (href: string) => href.startsWith('#') && !/^#\s*$/.test(href)

function BlockView({ b, open }: { b: Block; open?: (id: string) => void }) {
  if (b.kind === 'group') return <details className="g2-group" open={!b.folded}>
    <summary><span className={cx('g2-group-title', toneClass(b.tone))}>{b.title}</span>{b.meter && <MeterBar m={b.meter} />}{b.sub !== undefined && <span className="g2-group-sub"><WordView w={b.sub} /></span>}</summary>
    {b.blocks.map((c, i) => <BlockView key={i} b={c} open={open} />)}
  </details>
  if (b.kind === 'note') return <p className={`g2-card-note ${toneClass(b.tone ?? 'unknown')}`} title={b.title}>{b.text}</p>
  if (b.kind === 'facts') return <table className="g2-table">
    <tbody>{b.rows.map(r => <tr key={r.label}>
      <th>{r.label}</th>
      <td className={cx(toneClass(r.tone ?? cellTone(r.value)), isLong(r.value) && 'g2-long')}><CellView c={r.value} /></td>
      {r.note !== undefined && <td className={cx('g2-unknown', isLong(r.note) && 'g2-long')}><CellView c={r.note} /></td>}
    </tr>)}</tbody>
  </table>
  const nums = (b.head ?? []).map(h => !!h.num)
  return <table className="g2-table">
    {b.head && <thead><tr>{b.head.map(h => <th key={h.label} className={h.num ? 'num' : undefined}>{h.label}</th>)}</tr></thead>}
    <tbody>
      {b.rows.length === 0 && <tr><td className="g2-unknown" colSpan={Math.max(1, b.head?.length ?? 1)}>{b.empty ?? 'Nothing'}</td></tr>}
      {b.rows.map(r => <tr key={r.key} className={[r.ghost ? 'g2-ghost-row' : '', b.selected !== undefined && b.selected === r.key ? 'g2-selected' : ''].filter(Boolean).join(' ') || undefined} title={r.title} aria-selected={b.selected !== undefined ? b.selected === r.key : undefined}>
        {r.cells.map((c, i) => {
          const cls = cx(nums[i] && 'num', toneClass(cellTone(c) ?? (i === 0 ? r.tone : undefined)), isLong(c) && 'g2-long')
          return <td key={i} className={cls} data-label={i > 0 ? b.head?.[i]?.label : undefined}>
            {i === 0 && r.open && open && r.href && isInApp(r.href) ? <div className="g2-link-pair">
                <a className="g2-link" href={r.href}><CellView c={c} /></a>
                <button type="button" className="g2-open-here" onClick={() => open(r.open!)} aria-pressed={b.selected !== undefined ? b.selected === r.key : undefined} aria-label={`${b.openLabel ?? 'Open here'}: ${r.key}`}>{b.openLabel ?? 'Open here'}</button>
              </div>
              : i === 0 && r.open && open ? <button className="g2-link" onClick={() => open(r.open!)} aria-pressed={b.selected !== undefined ? b.selected === r.key : undefined}><CellView c={c} /></button>
              : i === 0 && !r.open && r.href && isInApp(r.href) ? <a className="g2-link" href={r.href}><CellView c={c} /></a>
              : <CellView c={c} />}
          </td>
        })}
      </tr>)}
    </tbody>
  </table>
}

/** A read card: reading, then its blocks, or "not known" with why (never an empty card as if all were well). */
function ReadCard({ read, readKey, open }: { read: () => Promise<Block[]>; readKey: string; open?: (id: string) => void }) {
  const [got, setGot] = useState<{ blocks?: Block[]; error?: string } | null>(null)
  // Read once per key (the content builds a new function every render; the key says when it is a new read).
  const readRef = useRef(read)
  readRef.current = read
  useEffect(() => {
    let on = true
    setGot(null)
    readRef.current().then(blocks => { if (on) setGot({ blocks }) }, e => { if (on) setGot({ error: e instanceof Error ? e.message : String(e) }) })
    return () => { on = false }
  }, [readKey])
  if (!got) return <p className="g2-card-note g2-unknown">Reading…</p>
  if (!got.blocks) return <p className="g2-card-note g2-unknown">Not known: {got.error || 'no answer'}</p>
  return <>{got.blocks.map((b, i) => <BlockView key={i} b={b} open={open} />)}</>
}

export function CardView({ body, open }: { body: CardBody; open?: (id: string) => void }) {
  if (isRead(body)) return <ReadCard key={body.key} readKey={body.key} read={body.read} open={open} />
  return <>{body.map((b, i) => <BlockView key={i} b={b} open={open} />)}</>
}
