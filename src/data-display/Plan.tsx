/**
 * Plan parts (LANE-UILOOK, task m_01M92BZ9BTQVCGEPDABTSWYAY2): how much a plan holds, how far it got, what it is
 * made of and what is stuck. Markup carries `data-sr-*`; the look is in `styles/patterns.css`. Each part that
 * changes with width asks its own box (a container query), not the window.
 *
 * Two rules run through all of them: a reading that was not measured is dashed and says so, while a measured zero
 * is a plain empty track; and a state is one of the five below, each with one colour.
 */
import * as React from 'react'

import { cn } from '../lib/cn'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Spark, type SparkProps } from './Spark'

export type PlanState = 'done' | 'progress' | 'waiting' | 'overdue' | 'idle'

const LABEL: Record<PlanState, string> = {
  done: 'done',
  progress: 'in progress',
  waiting: 'waiting',
  overdue: 'overdue',
  idle: 'not started',
}
const ORDER: readonly PlanState[] = ['done', 'progress', 'waiting', 'overdue', 'idle']

export interface Segment {
  /** `rest` is the empty part of the whole: it takes room, has no colour and is not read out. */
  state: PlanState | 'rest'
  value: number
}

export interface SegmentBarProps {
  /** `null` = not measured (a dashed line). An empty list or all zeros = measured, nothing there. */
  segments: readonly Segment[] | null
  size?: 'md' | 'mini'
  /** All five states with their counts under the bar. */
  legend?: boolean
  /** The spoken reading; by default the non-zero counts. */
  label?: string
  className?: string
}

export function SegmentBar({ segments, size = 'md', legend = false, label, className }: SegmentBarProps) {
  if (segments == null) {
    return <span data-sr-seg="none" role="img" aria-label={label ?? 'not measured'} className={className} />
  }
  const count = (state: PlanState) => segments.reduce((n, s) => (s.state === state ? n + s.value : n), 0)
  const spoken = ORDER.filter((s) => count(s) > 0).map((s) => `${count(s)} ${LABEL[s]}`)
  const bar = (
    <span data-sr-seg={size} role="img" aria-label={label ?? (spoken.join(', ') || 'none')} className={legend ? undefined : className}>
      {segments.map((s, i) => (s.value > 0 ? <i key={i} data-s={s.state} style={{ flexGrow: s.value }} /> : null))}
    </span>
  )
  if (!legend) return bar
  return (
    <div className={className}>
      {bar}
      <ul data-sr-legend="">
        {ORDER.map((s) => (
          <li key={s}>
            <i data-s={s} />
            {LABEL[s]} <b>{count(s)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

export interface InfoDotProps {
  /** What the button is called, e.g. "How Flow is measured". */
  label: string
  children: React.ReactNode
}

/** The one place a page keeps how a number is counted: an `i` that opens it. */
export function InfoDot({ label, children }: InfoDotProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" data-sr-info="" aria-label={label}>
          i
        </button>
      </PopoverTrigger>
      <PopoverContent compact="keep" align="end" data-sr-info-body="">
        {children}
      </PopoverContent>
    </Popover>
  )
}

export interface MetricTileProps {
  label: string
  value?: React.ReactNode
  /** The explanation under the number, and the one line a narrow box shows instead. */
  sub?: React.ReactNode
  shortSub?: React.ReactNode
  /** The bar on the bottom edge: counts, or `null` for a dashed line (no history to draw). */
  segments?: readonly Segment[] | null
  /** How it is counted; opens from the `i`. */
  info?: React.ReactNode
  /** The number's own ink. */
  tone?: 'warn' | 'bad'
  /** The change against the window before, under the number; `short` is what a narrow box shows. */
  delta?: MetricDelta
  /** Seven days under the text in place of the bottom bar; `caption` says whose days they are. */
  spark?: SparkProps & { caption?: React.ReactNode }
  notMeasured?: boolean
  className?: string
}

export interface MetricDelta {
  text: React.ReactNode
  short?: React.ReactNode
  /** worse = yellow, bad = red, better = green; left out = quiet. */
  tone?: 'worse' | 'bad' | 'better'
}

export function MetricTile({ label, value, sub, shortSub, segments, info, tone, delta, spark, notMeasured = false, className }: MetricTileProps) {
  return (
    <div data-sr-metric={notMeasured ? 'none' : ''} className={className}>
      <div data-sr-metric-top="">
        <span data-sr-metric-l="">{label}</span>
        {info != null ? <InfoDot label={`How ${label} is measured`}>{info}</InfoDot> : null}
      </div>
      <span data-sr-metric-v="" data-tone={tone}>
        {notMeasured ? 'not measured' : value}
      </span>
      {delta != null && !notMeasured ? (
        <span data-sr-metric-d="" data-tone={delta.tone}>
          <span data-sr-long="">{delta.text}</span>
          <span data-sr-short="">{delta.short ?? delta.text}</span>
        </span>
      ) : null}
      <span data-sr-metric-s="">
        <span data-sr-long="">{sub}</span>
        <span data-sr-short="">{shortSub ?? sub}</span>
      </span>
      {spark != null && !notMeasured ? (
        <>
          <Spark now={spark.now} before={spark.before} floor={spark.floor} label={spark.label} />
          {spark.caption != null ? <span data-sr-spark-cap="">{spark.caption}</span> : null}
        </>
      ) : notMeasured || segments !== undefined ? (
        <SegmentBar size="mini" segments={notMeasured ? null : (segments ?? null)} />
      ) : null}
    </div>
  )
}

/**
 * Eight across a wide box, four in a middle one, two on a phone. With `count` 4 (or fewer) the tiles fill one row
 * of a wide box instead of half of an eight-column one: two across up to 900px, then four.
 */
export function MetricGrid({ children, count, className }: { children: React.ReactNode; count?: number; className?: string }) {
  return (
    <div data-sr-metrics="" data-n={count != null && count <= 4 ? '4' : undefined} className={className}>
      <div>{children}</div>
    </div>
  )
}

export interface DayColumn {
  key: string
  /** Under the column (`04`). */
  label: string
  title?: string
}

export interface DayBar extends DayColumn {
  /** `null` = that day was not read; it shows a dash, never 0. */
  value: number | null
}

export interface DaySeries {
  key: string
  /** What is counted ("commits reached PROD"). */
  label: string
  /** One per day, in the days' order; `null` or missing = not read. */
  values: readonly (number | null)[]
}

export type DayBarsProps = {
  /** What the chart is called, spoken before the numbers. */
  label: string
  className?: string
} & ({ days: readonly DayBar[]; series?: undefined } | { days: readonly DayColumn[]; series: readonly DaySeries[] })

function Columns({ days, values }: { days: readonly DayColumn[]; values: readonly (number | null)[] }) {
  const max = Math.max(1, ...values.map((v) => v ?? 0))
  return (
    <span data-sr-day-row="">
      {days.map((d, i) => {
        const v = values[i] ?? null
        return (
          <span key={d.key} title={d.title}>
            <span data-sr-day-col="">
              <i data-v={v == null ? 'none' : v === 0 ? 'zero' : 'some'} style={v ? { height: `${(v / max) * 100}%` } : undefined} />
            </span>
            <b>{v ?? '–'}</b>
          </span>
        )
      })}
    </span>
  )
}

/**
 * Counts by day. With `series`, each count gets its own row on its own scale over one shared line of dates:
 * counts of different things (commits, items, versions) are not put on one axis, where the small one is a
 * hairline. Each row's heading says what its tallest column stands for.
 */
export function DayBars({ days, series, label, className }: DayBarsProps) {
  const rows: readonly DaySeries[] = series ?? [{ key: 'only', label, values: days.map((d) => (d as DayBar).value) }]
  const spoken = rows.map((r) => `${series ? `${r.label}: ` : ''}${days.map((d, i) => `${d.label} ${r.values[i] ?? 'not read'}`).join(', ')}`).join('; ')
  return (
    <div data-sr-daybars={series ? 'series' : ''} role="img" aria-label={`${label}: ${spoken}`} className={className}>
      {rows.map((r) => {
        const read = days.map((_, i) => r.values[i]).filter((v): v is number => v != null)
        return (
          <React.Fragment key={r.key}>
            {series ? (
              <span data-sr-day-name="">
                {r.label}
                <small>{read.length ? `top ${Math.max(...read)}` : 'not measured'}</small>
              </span>
            ) : null}
            <Columns days={days} values={r.values} />
          </React.Fragment>
        )
      })}
      <span data-sr-day-row="dates">
        {days.map((d) => (
          <small key={d.key}>{d.label}</small>
        ))}
      </span>
    </div>
  )
}

export interface GoalReading {
  key: string
  value: React.ReactNode
  label: React.ReactNode
  tone?: 'warn' | 'bad' | 'mute'
  /** Left out where the box is too narrow for every reading. */
  wideOnly?: boolean
}

export interface PlanGoal {
  id: string
  name: React.ReactNode
  /** How many of the plan's items sit under this goal. */
  items: number
  segments: readonly Segment[]
  readings: readonly GoalReading[]
}

export interface GoalRowsProps {
  goals: readonly PlanGoal[]
  /** Items in the whole plan; what no goal holds gets its own row. */
  total: number
  selected?: string | null
  onSelect?: (id: string) => void
  className?: string
}

/** One row per goal: its bar is as wide as its share of the plan and starts where the goal before it ended. */
export function GoalRows({ goals, total, selected, onSelect, className }: GoalRowsProps) {
  const whole = Math.max(total, 1)
  const loose = total - goals.reduce((n, g) => n + g.items, 0)
  let before = 0
  return (
    <div data-sr-goals="" className={className}>
      {goals.map((g) => {
        const left = (before / whole) * 100
        before += g.items
        return (
          <button type="button" key={g.id} data-sr-goal="" aria-pressed={selected === g.id} onClick={() => onSelect?.(g.id)}>
            <span data-sr-goal-name="">
              <b>{g.id}</b>
              <span>{g.name}</span>
            </span>
            <span data-sr-goal-track="">
              <span style={{ left: `${left}%`, width: `${(g.items / whole) * 100}%` }}>
                <SegmentBar segments={g.segments} />
              </span>
            </span>
            <span data-sr-goal-share="">
              {g.items} of {total}
            </span>
            <span data-sr-goal-readings="">
              {g.readings.map((r) => (
                <span key={r.key} data-tone={r.tone} data-wide={r.wideOnly ? '' : undefined}>
                  <b>{r.value}</b> {r.label}
                </span>
              ))}
            </span>
          </button>
        )
      })}
      {loose > 0 ? (
        <div data-sr-goal="loose">
          <span data-sr-goal-name="">
            <b>no goal</b>
          </span>
          <span data-sr-goal-share="">
            {loose} of {total}
          </span>
        </div>
      ) : null}
    </div>
  )
}

/** A short mark beside a row's name; the whole of what it stands for goes in `title`. */
export function PlanChip({ tone = 'quiet', title, children }: { tone?: 'quiet' | 'warn'; title?: string; children: React.ReactNode }) {
  return (
    <span data-sr-plan-chip={tone} title={title}>
      {children}
    </span>
  )
}

export interface PlanRowProps {
  state: PlanState
  name: React.ReactNode
  /** The work key or ledger id. */
  id?: React.ReactNode
  /** Marks beside the name: "blocked by …", "blocks 2". */
  chips?: React.ReactNode
  /** `null` = nothing counts it yet. */
  progress?: { done: number; total: number } | null
  stuck?: React.ReactNode
  due?: React.ReactNode
  overdue?: boolean
  changed?: React.ReactNode
  /** Opens under the row on tap. */
  detail?: React.ReactNode
  defaultOpen?: boolean
  /** One line under the row, always shown: who is on it and when it last moved (an Activity). */
  activity?: React.ReactNode
}

export function PlanRow({ state, name, id, chips, progress, stuck, due, overdue, changed, detail, defaultOpen = false, activity }: PlanRowProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const expands = detail != null
  return (
    <div data-sr-plan-item="">
      <button type="button" data-sr-plan-row="" aria-expanded={expands ? open : undefined} onClick={expands ? () => setOpen((o) => !o) : undefined}>
        <i data-s={state} role="img" aria-label={LABEL[state]} />
        <span data-sr-plan-name="">
          <b>{name}</b>
          {chips}
          {id != null ? <code>{id}</code> : null}
        </span>
        <span data-sr-plan-progress="">
          {progress ? (
            <>
              <SegmentBar
                size="mini"
                segments={[
                  { state: state === 'done' ? 'done' : 'progress', value: progress.done },
                  { state: 'rest', value: Math.max(0, progress.total - progress.done) },
                ]}
                label={`${progress.done} of ${progress.total}`}
              />
              <span aria-hidden="true">
                {progress.done}/{progress.total}
              </span>
            </>
          ) : null}
        </span>
        <span data-sr-plan-stuck="">{stuck ?? '–'}</span>
        <span data-sr-plan-due="" data-overdue={overdue ? '' : undefined} data-empty={due == null ? '' : undefined}>
          {due ?? '–'}
        </span>
        <span data-sr-plan-changed="">{changed}</span>
      </button>
      {activity != null ? <div data-sr-plan-activity="">{activity}</div> : null}
      {expands && open ? <div data-sr-plan-detail="">{detail}</div> : null}
    </div>
  )
}

/** The list of rows: table rows in a wide box, cards in a narrow one. */
export function PlanRows({ head = true, children, className }: { head?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div data-sr-plan="" className={cn(className)}>
      {head ? (
        <div data-sr-plan-head="" aria-hidden="true">
          <span />
          <span>Item</span>
          <span data-sr-plan-progress="">Commits on PROD</span>
          <span data-sr-plan-stuck="">Stuck at</span>
          <span data-sr-plan-due="">Due</span>
          <span data-sr-plan-changed="">Changed</span>
        </div>
      ) : null}
      {children}
    </div>
  )
}

export interface AgentNoteProps {
  title?: string
  /** Who wrote it and when. */
  by: React.ReactNode
  /** Written before the thing it describes last changed. */
  stale?: boolean
  caveat?: React.ReactNode
  children: React.ReactNode
  defaultOpen?: boolean
  className?: string
}

/** An agent's own words, set apart from readings: a dashed frame, a byline, three lines until asked for more. */
export function AgentNote({ title = 'Line’s note', by, stale, caveat = 'An agent’s words; numbers in it are not readings.', children, defaultOpen = false, className }: AgentNoteProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  return (
    <section data-sr-note="" className={className}>
      <header>
        <h3>{title}</h3>
        {stale ? <span data-sr-plan-chip="warn">older than the last change</span> : null}
      </header>
      <p data-sr-note-by="">{by}</p>
      <div data-sr-note-text={open ? 'open' : ''}>{children}</div>
      <button type="button" data-sr-note-more="" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Show less' : 'Read all'}
      </button>
      <p data-sr-note-by="">{caveat}</p>
    </section>
  )
}
