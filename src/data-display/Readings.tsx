/**
 * Reading parts (LANE-FACE1-CIPAGE, task m_01M92NSH7FTP13AEQQ4QASAECR): the pieces a page of service readings is made
 * of (CI first, the services-* blocks after). Markup carries `data-sr-*`; the look is in `styles/patterns.css`; each
 * part lays itself out by the width of its own box.
 *
 * A page is named sections. A Section also stands alone (inside SectionPage) and mixes with sections of other topics
 * (with `topic`). Colour says only that something got worse (yellow) or failed (red): CI keeps no thresholds, so
 * nothing here says good.
 */
import * as React from 'react'

import { InfoDot } from './Plan'
import { dot, linePath, plot, spoken, type DayValue } from './Spark'

export interface SectionProps {
  /** Used for the anchor (`sec-<id>`). */
  id: string
  title: React.ReactNode
  /** The topic, written before the title when the section sits on a page of another topic ("CI", "Plan · CI line"). */
  topic?: React.ReactNode
  /** One line after the title: what the section covers. Wraps on a phone, never cut. */
  meta?: React.ReactNode
  /** How it is measured; opens from the `i`. */
  info?: React.ReactNode
  /** Controls before the `i` (a SegmentControl). */
  tools?: React.ReactNode
  /** Where "only this section" goes; left out = no such link. */
  aloneHref?: string
  /** No card: the section sits on the page ground. */
  bare?: boolean
  children: React.ReactNode
  className?: string
}

/** The one mark for "show only this section", the same on every page. */
function AloneMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.5 2.5h4v4M13.5 2.5 8 8M6.5 3.5h-3v9h9v-3" />
    </svg>
  )
}

export function Section({ id, title, topic, meta, info, tools, aloneHref, bare, children, className }: SectionProps) {
  const name = typeof title === 'string' ? title : 'this section'
  return (
    <section data-sr-sec={bare ? 'bare' : ''} id={`sec-${id}`} aria-labelledby={`sec-${id}-h`} className={className}>
      <header data-sr-sec-head="">
        <h2 id={`sec-${id}-h`}>
          {topic != null ? <small>{topic} ·</small> : null}
          {title}
        </h2>
        <span data-sr-sec-tools="">
          {tools}
          {info != null ? <InfoDot label={`How ${name} is measured`}>{info}</InfoDot> : null}
          {aloneHref != null ? (
            <a data-sr-alone="" href={aloneHref} aria-label={`Show only ${name}`} title="Only this section">
              <AloneMark />
            </a>
          ) : null}
        </span>
        {meta != null ? <span data-sr-sec-meta="">{meta}</span> : null}
      </header>
      {children}
    </section>
  )
}

export interface SectionPageProps {
  /** The page the section comes from ("CI"). */
  topic: React.ReactNode
  title: React.ReactNode
  /** When it was read. */
  read?: React.ReactNode
  /** The one sentence of what this section answers, under the head. */
  goal?: React.ReactNode
  /** Back to the whole page. */
  wholeHref: string
  children: React.ReactNode
}

/** One section shown alone: a small head names it, so the section's own name and its "only this" link are not drawn. */
export function SectionPage({ topic, title, read, goal, wholeHref, children }: SectionPageProps) {
  return (
    <div data-sr-sec-alone="">
      <header data-sr-sec-page="">
        <span>{topic} ›</span>
        <b>{title}</b>
        {read != null ? <small>read {read}</small> : null}
        <a data-sr-pill="" href={wholeHref}>
          Whole page
        </a>
      </header>
      {goal != null ? <p data-sr-sec-goal="">{goal}</p> : null}
      {children}
    </div>
  )
}

/** The one sentence a page opens with, picked by the system: the worst thing, then a quieter line. */
export function Verdict({ tone = 'worse', children, detail }: { tone?: 'worse' | 'bad' | 'quiet'; children: React.ReactNode; detail?: React.ReactNode }) {
  return (
    <p data-sr-verdict={tone}>
      <i aria-hidden="true" />
      <span>
        {children}
        {detail != null ? <small>{detail}</small> : null}
      </span>
    </p>
  )
}

export interface CompareItem {
  key: string
  /** Where it is (the pipeline), quiet before the name. */
  where?: React.ReactNode
  /** The name; cut to one line, the whole of it in `title`. */
  name: string
  now: number
  /** `null` = none before (drawn as "new"). */
  before: number | null
}

export interface CompareBarsProps {
  items: readonly CompareItem[]
  /** How many more there are than shown, and where they are. */
  more?: { count: number; href: string }
  nowLabel?: string
  beforeLabel?: string
}

/** Now against before, two bars per row on one scale for the whole list. */
export function CompareBars({ items, more, nowLabel = 'this week', beforeLabel = 'week before' }: CompareBarsProps) {
  const max = Math.max(1, ...items.map((r) => Math.max(r.now, r.before ?? 0)))
  return (
    <div data-sr-compare="">
      {items.map((r) => (
        <div key={r.key} data-sr-cmp="">
          <span data-sr-cmp-name="">
            {r.where != null ? <span>{r.where}</span> : null}
            <b title={r.name}>{r.name}</b>
            {r.before == null || r.before === 0 ? <span data-sr-plan-chip="warn">new</span> : null}
          </span>
          <span data-sr-cmp-num="">
            <b>{r.now}</b> · was {r.before ?? 0}
            {r.before ? ` · +${Math.round(((r.now - r.before) / r.before) * 100)}%` : ''}
          </span>
          <span data-sr-cmp-bars="" role="img" aria-label={`${r.now} ${nowLabel}, ${r.before ?? 0} ${beforeLabel}`}>
            <span data-k="now">
              <i style={{ width: `${(r.now / max) * 100}%` }} />
            </span>
            <span data-k="before">
              <i data-zero={r.before ? undefined : ''} style={{ width: `${((r.before ?? 0) / max) * 100}%` }} />
            </span>
          </span>
        </div>
      ))}
      <div data-sr-cmp-foot="">
        <span data-sr-key="">
          <span>
            <i data-k="now" />
            {nowLabel}
          </span>
          <span>
            <i data-k="before" />
            {beforeLabel}
          </span>
        </span>
        {more && more.count > 0 ? <a href={more.href}>{more.count} more got worse</a> : null}
      </div>
    </div>
  )
}

export interface ReadingColumn {
  key: string
  label: React.ReactNode
  /** A CSS track for the wide form ("118px", "1fr"); default "minmax(0, 1fr)". */
  width?: string
  /** Left-aligned in the wide form (numbers are right-aligned). */
  start?: boolean
}

export interface ReadingCell {
  key: string
  value: React.ReactNode
  /** The change, after the value; worse is yellow. */
  delta?: React.ReactNode
  deltaTone?: 'worse' | 'quiet'
  /** The share of the column's whole, drawn as a thin bar before the value in the wide form. */
  share?: number
  /** The word a narrow card writes before the value ("success"). */
  label?: React.ReactNode
}

export interface ReadingRowsProps {
  columns: readonly ReadingColumn[]
  /** The name column's heading. */
  nameLabel?: React.ReactNode
  children: React.ReactNode
}

/** One row per thing that is read (a pipeline): a table row in a wide box, a card in a narrow one. */
export function ReadingRows({ columns, nameLabel = 'Name', children }: ReadingRowsProps) {
  const tracks = ['9px', 'minmax(170px, 1.5fr)', ...columns.map((c) => c.width ?? 'minmax(0, 1fr)')].join(' ')
  return (
    <div data-sr-rows="" style={{ ['--sr-rows' as string]: tracks }}>
      <div data-sr-rows-head="" aria-hidden="true">
        <span />
        <span>{nameLabel}</span>
        {columns.map((c) => (
          <span key={c.key} data-start={c.start ? '' : undefined}>
            {c.label}
          </span>
        ))}
      </div>
      {children}
    </div>
  )
}

export interface ReadingRowProps {
  name: React.ReactNode
  /** One quiet line under the name ("most: test-console 87"). */
  sub?: React.ReactNode
  /** A yellow dot: it got worse than the window before. */
  worse?: boolean
  /** In the columns' order. */
  cells: readonly ReadingCell[]
  /** Opens under the row on tap. */
  detail?: React.ReactNode
  defaultOpen?: boolean
}

export function ReadingRow({ name, sub, worse, cells, detail, defaultOpen = false }: ReadingRowProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const expands = detail != null
  // A row with nothing under it is not a control.
  const Row = expands ? 'button' : 'div'
  return (
    <div data-sr-reading="">
      <Row data-sr-reading-row="" {...(expands ? { type: 'button', 'aria-expanded': open, onClick: () => setOpen((o) => !o) } : {})}>
        <i data-s={worse ? 'worse' : undefined} role="img" aria-label={worse ? 'worse than before' : 'not worse'} />
        <span data-sr-reading-name="">
          <b>{name}</b>
          {sub != null ? <small>{sub}</small> : null}
        </span>
        {cells.map((c) => (
          <span key={c.key} data-sr-reading-cell="">
            {c.share != null ? (
              <span data-sr-seg="mini" aria-hidden="true">
                <i data-s="share" style={{ flexGrow: c.share }} />
                <i data-s="rest" style={{ flexGrow: Math.max(0, 1 - c.share) }} />
              </span>
            ) : null}
            <span>
              {c.label != null ? <span data-sr-reading-l="">{c.label} </span> : null}
              <b>{c.value}</b>
              {c.delta != null ? <span data-d={c.deltaTone ?? 'quiet'}>{c.delta}</span> : null}
            </span>
          </span>
        ))}
      </Row>
      {expands && open ? <div data-sr-reading-detail="">{detail}</div> : null}
    </div>
  )
}

export interface WeekSeries {
  key: string
  name: React.ReactNode
  /** Oldest first: the window before, then this one, each `days` long. */
  values: readonly DayValue[]
  /** What the head says on the right ("last 93.6%"). */
  summary?: React.ReactNode
}

export interface WeekLinesProps {
  series: readonly WeekSeries[]
  /** Days in a week; the first `days` values are the week before. */
  days?: number
  /** Labels under the columns (Fri … Thu). */
  ticks: readonly string[]
  /** Writes a value for the scale and the spoken label. */
  format?: (v: number) => string
  /** The scale's floor (a rate might start at 85). */
  floor?: number
  label: string
}

/** One small chart per series: this week solid over last week dashed, each on its own scale. */
export function WeekLines({ series, days = 7, ticks, format = String, floor, label }: WeekLinesProps) {
  const W = 210
  const H = 62
  return (
    <div data-sr-multiples="" data-n={series.length}>
      {series.map((s) => {
        const before = s.values.slice(0, days)
        const now = s.values.slice(days, days * 2)
        const p = plot([before, now], { w: W, h: H - 4, top: 17, pad: 6 }, floor)
        return (
          <div key={s.key} data-sr-small="">
            <header>
              <b>{s.name}</b>
              {s.summary != null ? <span>{s.summary}</span> : null}
            </header>
            {/* The top of the scale sits outside the stretched SVG, where text keeps its shape. */}
            <span data-sr-small-max="" aria-hidden="true">
              {format(p.hi)}
            </span>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${label}, ${typeof s.name === 'string' ? s.name : s.key}: this week ${spoken(now)}; last week ${spoken(before)}`}>
              <line data-k="floor" x1="0" x2={W} y1={H - 0.5} y2={H - 0.5} vectorEffect="non-scaling-stroke" />
              <path data-k="before" d={linePath(before, p)} vectorEffect="non-scaling-stroke" />
              <path data-k="now" d={linePath(now, p)} vectorEffect="non-scaling-stroke" />
              {now.map((v, i) =>
                typeof v === 'number' ? (
                  <path key={i} data-k="dot" d={dot(p.x(i), p.y(v))} vectorEffect="non-scaling-stroke" />
                ) : v === 'few' ? (
                  <path key={i} data-k="few" d={dot(p.x(i), H - 3)} vectorEffect="non-scaling-stroke" />
                ) : null,
              )}
            </svg>
            <footer aria-hidden="true">
              {ticks.map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </footer>
          </div>
        )
      })}
    </div>
  )
}

export interface FlowStop {
  key: string
  name: React.ReactNode
  /** `null` = not measured: the stop says so and the link to the next stop is dashed. */
  value: React.ReactNode | null
  /** What the value counts, and why when it is not measured. */
  note: React.ReactNode
  tone?: 'warn'
  /** What came in this week; `null` = not measured. Left out = not asked. */
  arrived?: { label: React.ReactNode; value: React.ReactNode | null }
}

/** Stops of one river (branch → main → STG → PROD), each with what waits there; a column on a phone. */
export function FlowRiver({ stops }: { stops: readonly FlowStop[] }) {
  return (
    <ol data-sr-river="">
      {stops.map((s) => (
        <li key={s.key} data-sr-stop="">
          <header>
            <b>{s.name}</b>
            <span data-w={s.value == null ? 'none' : ''} aria-hidden="true" />
          </header>
          <div>
            {s.value == null ? <b data-none="">not measured</b> : <b data-tone={s.tone}>{s.value}</b>}
            {s.note}
            {s.arrived ? (
              <small data-in="">
                {s.arrived.label}: {s.arrived.value == null ? <span>not measured</span> : <b>{s.arrived.value}</b>}
              </small>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

export interface StopLine {
  key: string
  name: React.ReactNode
  /** Where it is stuck ("main → STG"). */
  at: React.ReactNode
  /** How far behind and how long ("200+ behind · 11d"). */
  reading: React.ReactNode
}

/** One line per thing in the river and the stretch it is stuck on: two columns in a wide box. */
export function StopLines({ lines }: { lines: readonly StopLine[] }) {
  return (
    <div data-sr-stoplines="">
      {lines.map((l) => (
        <div key={l.key} data-sr-stopline="">
          <b>{l.name}</b>
          <span data-sr-plan-chip="warn">stuck {l.at}</span>
          <span>{l.reading}</span>
        </div>
      ))}
    </div>
  )
}

export interface FailedStep {
  key: string
  name: string
  now: number
  /** `null` = not failing before ("new"). */
  before: number | null
  /** Tests inside the step, each with its own counts; the step's row opens to them. */
  tests?: readonly { name: string; now: number; before: number | null }[]
  defaultOpen?: boolean
}

export interface StepGroupProps {
  name: React.ReactNode
  steps: readonly FailedStep[]
  /** The largest count on the page, so every group's bars share one scale. */
  scale: number
}

/** Breaks a CamelCase name only where a word starts, so a phone never wraps it letter by letter. */
function words(name: string): React.ReactNode {
  const parts = name.split(/(?<=[a-z0-9])(?=[A-Z])/)
  return parts.map((p, i) => (
    <React.Fragment key={i}>
      {i ? <wbr /> : null}
      {p}
    </React.Fragment>
  ))
}

const was = (n: number | null) => (n == null ? 'new' : `was ${n}`)

function Step({ step, scale }: { step: FailedStep; scale: number }) {
  const [open, setOpen] = React.useState(step.defaultOpen ?? false)
  const row = (
    <>
      <span data-n="">
        {step.name}
        {step.tests?.length ? <small>{step.tests.length} tests</small> : null}
      </span>
      <span data-bar="" aria-hidden="true">
        <i style={{ width: `${(step.now / Math.max(scale, 1)) * 100}%` }} />
      </span>
      <span data-k="">{step.now}</span>
      <span data-was="">{was(step.before)}</span>
    </>
  )
  return (
    <div data-sr-fstep="">
      {step.tests?.length ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {row}
        </button>
      ) : (
        <div>{row}</div>
      )}
      {step.tests?.length && open ? (
        <ul data-sr-ftests="">
          {step.tests.map((t) => (
            <li key={t.name}>
              <span>{words(t.name)}</span>
              <b>{t.now}</b>
              <span>{was(t.before)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** One group (a pipeline): its failed steps, most first, each opening to the tests inside it. */
export function StepGroup({ name, steps, scale }: StepGroupProps) {
  const now = steps.reduce((n, s) => n + s.now, 0)
  const before = steps.reduce((n, s) => n + (s.before ?? 0), 0)
  return (
    <div data-sr-fgroup="">
      <header>
        <b>{name}</b>
        <span>
          {now} failed step{now === 1 ? '' : 's'} · was {before}
        </span>
      </header>
      {steps.map((s) => (
        <Step key={s.key} step={s} scale={scale} />
      ))}
    </div>
  )
}

/** The groups: the first (the largest) in its own column beside the rest in a wide box. */
export function StepGroups({ children }: { children: React.ReactNode }) {
  const [first, ...rest] = React.Children.toArray(children)
  return (
    <div data-sr-fgroups="">
      <div>{first}</div>
      {rest.length ? <div data-sr-fgroups-rest="">{rest}</div> : null}
    </div>
  )
}
