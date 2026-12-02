import './administration.css'
import { CardView } from '../city/CardView'
import type { Block, Cell } from '../city/cards'
import { STATUS, STATUS_WORDS } from '../city/world'
import { shortAgo } from '../lanes/DeliveryLanes'
import {
  CLASSES_DECLARED_FROM, HOLDER_LABEL, SIX_CLASSES, cardWord, type TicketCard, type TicketReadings,
} from './model'

export type AdministrationTicketsProps = {
  /** The approval readings, or null before the first answer. */
  readings: TicketReadings | null
  /** The cards (status=all), or null when they were not read; the numbers then stand without their card. */
  cards: TicketCard[] | null
  /** Why a read failed, said above what was read. */
  errors?: string[]
  /** Where a card opens in the host (an in-app address). */
  cardHref?: (number: number) => string
  /** The clock short times are counted from (the host's; tests pass one). */
  now?: number
}

const statusVars = Object.fromEntries(STATUS_WORDS.flatMap(w => [[`--adm-${w}`, STATUS[w].fill], [`--adm-ink-${w}`, STATUS[w].ink], [`--adm-paper-${w}`, STATUS[w].paper]]))
/** A time on the operator's clock (America/Chicago, the zone's own abbreviation); the ISO time goes in titles. */
const fullTime = (at?: string | null) => {
  if (!at) return ''
  const t = new Date(at)
  return Number.isNaN(t.getTime()) ? at : t.toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' })
}
const thread = (card: TicketCard) => card.requester_thread ?? card.requester ?? 'Not recorded'

/** One table of cards by number: the card's own words where it was read, the number alone where it was not. */
function cardRows(numbers: number[], byNumber: Map<number, TicketCard>, now: number, href?: (n: number) => string, mark?: (c: TicketCard) => string | null) {
  return numbers.map(n => {
    const card = byNumber.get(n)
    if (!card) return { key: String(n), href: href?.(n), cells: [`#${n}`, { text: 'card not read', tone: 'unknown' as const }, '', ''] as Cell[] }
    const note = mark?.(card)
    return {
      key: String(n), href: href?.(n), title: card.summary,
      cells: [
        `#${n}`,
        { lines: [card.action, { text: thread(card), tone: 'pending' as const }, ...(note ? [{ text: note, tone: 'unknown' as const }] : [])] },
        { text: card.status, tone: cardWord(card.status) },
        { text: shortAgo(card.created_at, now) || '—', title: fullTime(card.created_at) },
      ] as Cell[],
    }
  })
}
const CARD_HEAD = [{ label: 'Card' }, { label: 'Action · asked by' }, { label: 'Status' }, { label: 'Made' }]

function Counter({ label, n, word }: { label: string; n: number | null; word?: 'ok' | 'fail' }) {
  return <div className={`adm-counter${word ? ` adm-counter-${word}` : ''}`}>
    <span className="adm-counter-n">{n ?? '?'}</span>
    <span className="adm-counter-label">{label}</span>
  </div>
}

/**
 * What reached the Owner today: law tickets, the six classes, and daily cards (target 0, each listed when not); then
 * the cards still open, whose turn and since when. Data only; how to read it sits behind "?".
 */
export function AdministrationTickets({ readings, cards, errors = [], cardHref, now = Date.now() }: AdministrationTicketsProps) {
  const today = Array.isArray(readings?.days) ? readings.days[0] : undefined
  const raw = today?.to_owner
  const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => typeof n === 'number') : [])
  const to = raw ? { law: list(raw.law), six: list(raw.six), daily: list(raw.daily), six_by_class: raw.six_by_class } : undefined
  const byNumber = new Map((cards ?? []).map(c => [c.number, c]))
  const undeclared = (c: TicketCard) => (c.created_at < CLASSES_DECLARED_FROM ? 'classes not declared yet' : null)
  const lawNumbers = [...new Set([...(to?.law ?? []), ...(cards ?? []).filter(c => c.track === 'law' && cardWord(c.status) === 'info').map(c => c.number)])]
  const blocks: { title: string; body: Block[] }[] = []
  if (to) {
    blocks.push({ title: `Daily cards · ${to.daily.length}`, body: to.daily.length === 0
      ? [{ kind: 'note', text: 'None today.', tone: 'ok' }]
      : [{ kind: 'table', head: CARD_HEAD, rows: cardRows(to.daily, byNumber, now, cardHref, undeclared) }] })
  }
  const open = Array.isArray(readings?.open) ? readings.open : []
  blocks.push({ title: `Open cards · ${open.length}`, body: open.length === 0
    ? [{ kind: 'note', text: readings ? 'None open.' : 'Not read.', tone: readings ? 'ok' : 'unknown' }]
    : [{ kind: 'table', head: [{ label: 'Card' }, { label: 'Action' }, { label: 'Whose turn' }, { label: 'Since' }], rows: open.map(o => ({
        key: String(o.number), href: cardHref?.(o.number),
        cells: [`#${o.number}`, o.action, { text: HOLDER_LABEL[o.holder] ?? o.holder, tone: o.holder === 'owner' ? 'info' : 'pending' }, { text: shortAgo(o.since, now) || '—', title: fullTime(o.since) }] as Cell[],
      })) }] })

  if (to) {
    const byClass = to.six_by_class
    blocks.push({ title: `Six classes · ${to.six.length}`, body: to.six.length === 0
      ? [{ kind: 'note', text: 'None today.', tone: 'boundary' }]
      : byClass
        ? [{ kind: 'table', head: [{ label: 'Class' }, { label: 'Cards' }], rows: SIX_CLASSES.filter(k => (byClass[k]?.length ?? 0) > 0).map(k => ({
            key: k, cells: [{ lines: [k, { text: readings?.six_classes?.[k] ?? '', tone: 'pending' as const }] }, byClass[k]!.map(n => `#${n}`).join(' ')] as Cell[],
          })) }]
        : [{ kind: 'table', head: CARD_HEAD, rows: cardRows(to.six, byNumber, now, cardHref) },
           { kind: 'note', text: 'Shown together: this platform does not split the six by class yet.', tone: 'unknown' }] })
    blocks.push({ title: `Law tickets · ${lawNumbers.length}`, body: lawNumbers.length === 0
      ? [{ kind: 'note', text: 'None today.', tone: 'boundary' }]
      : [{ kind: 'table', head: CARD_HEAD, rows: cardRows(lawNumbers, byNumber, now, cardHref) }] })
  }

  return <section className="admin-tickets" aria-label="What reaches the Owner" style={statusVars}>
    {errors.map(e => <p key={e} className="adm-error" role="alert">{e}</p>)}
    <div className="adm-head">
      <span className="adm-day">{today ? `Today ${today.day}` : readings ? 'No day recorded' : 'Reading…'}</span>
      <details className="adm-help">
        <summary aria-label="About these numbers">?</summary>
        <p>Cards pushed to the Owner today, by channel: law tickets, the six classes (as each card's maker declared), and everything else, daily, whose target is 0; each daily card is listed. A card made before {fullTime(CLASSES_DECLARED_FROM)} carries no class and counts as daily. Read from the platform's approval records{readings ? ` as of ${fullTime(readings.as_of)}, days counted in ${readings.zone}` : ''}.</p>
      </details>
      <div className="adm-counters">
        <Counter label="Law" n={to ? lawNumbers.length : null} />
        <Counter label="Six classes" n={to ? to.six.length : null} />
        <Counter label="Daily · target 0" n={to ? to.daily.length : null} word={to ? (to.daily.length > 0 ? 'fail' : 'ok') : undefined} />
      </div>
    </div>
    {/* Desktop: two columns, what reached the Owner beside what is still open, the six beside the law tickets. */}
    <div className="adm-grid">
      {blocks.map(b => <section key={b.title} className="adm-block" aria-label={b.title}>
        <h3 className="adm-title">{b.title}</h3>
        <CardView body={b.body} />
      </section>)}
    </div>
  </section>
}
