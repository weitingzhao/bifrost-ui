/**
 * How far a plan's work got through the release stages, and when each piece passed them (LANE-FACE2-STAGES). The page
 * counts from the platform's records; these parts only draw what they are given. Markup carries `data-sr-*`; the look
 * is in `styles/patterns.css`; each part asks its own box for its width (a container query).
 *
 * - StageBars: one bar per stage (main, STG, PROD, …): the share reached, "n of m" beside it, a small line under it
 *   (what it counts, why it is short). `of` 0 is measured and empty; `null` is not measured, dashed, never 0%. What
 *   the counts leave out goes in `apart`, one line each, so nothing is folded in silently.
 * - DeliveryRhythm: one row per piece of work on one clock; each commit a run main → STG → PROD, a stop not reached
 *   drawn empty. The newest run is solid, older ones faint. A row with no run says why in `quiet`. On a phone the
 *   clock's ticks go and each row keeps its newest run's three times in words.
 */
import * as React from 'react'

import { cn } from '../lib/cn'

export type StageKey = 'main' | 'stg' | 'prod' | 'done'

export interface StageBar {
  key: StageKey | string
  label: React.ReactNode
  /** How many reached it. */
  value: number
  /** Out of how many; `null` = not measured. */
  of: number | null
  /** What it counts, said small under the bar ("31 of 32 commits · of the 5 items that release"). */
  sub?: React.ReactNode
  /** Drawn apart from the stages above it, under a rule (a share by another rule, such as done). */
  apart?: boolean
}

export interface StageBarsProps {
  stages: readonly StageBar[]
  /** What the counts leave out, one line each ("2 release nothing: …"). */
  apart?: readonly { key: string; count: number; text: React.ReactNode }[]
  /** The spoken name of the whole ("Plan by release stage"). */
  label?: string
  className?: string
}

const pct = (value: number, of: number) => (of > 0 ? Math.round((value / of) * 100) : 0)

export function StageBars({ stages, apart = [], label, className }: StageBarsProps) {
  return (
    <div data-sr-stages="" className={className} {...(label ? { role: 'group', 'aria-label': label } : {})}>
      <ol>
        {stages.map(s => {
          const measured = s.of != null
          const share = measured ? pct(s.value, s.of!) : null
          return (
            <li key={s.key} data-sr-stage={s.key} {...(s.apart ? { 'data-apart': '' } : {})} {...(measured ? {} : { 'data-nm': '' })}>
              <span data-sr-stage-l="">{s.label}</span>
              <span data-sr-stage-bar="" role="img" aria-label={measured ? `${share}%: ${s.value} of ${s.of}` : 'not measured'}>
                {measured && s.of! > 0 ? <i style={{ width: `${(s.value / s.of!) * 100}%` }} /> : null}
              </span>
              <span data-sr-stage-n="">{measured ? <><b>{share}%</b> {s.value} of {s.of}</> : <b>not measured</b>}</span>
              {s.sub != null ? <span data-sr-stage-s="">{s.sub}</span> : null}
            </li>
          )
        })}
      </ol>
      {apart.length ? (
        <ul data-sr-stages-apart="">
          {apart.map(a => <li key={a.key}><b>{a.count}</b> {a.text}</li>)}
        </ul>
      ) : null}
    </div>
  )
}

/** One commit's way through the stages; times in ms since the epoch. A stop not reached is left out. */
export interface RhythmRun {
  main: number
  stg?: number | null
  prod?: number | null
  /** The hover text ("platform@31260fa · main 7:36 · STG 7:47 · PROD 7:54"). */
  title?: string
}

export type RhythmState = 'done' | 'progress' | 'waiting' | 'overdue' | 'idle'

export interface RhythmRow {
  key: string
  name: React.ReactNode
  /** A small id after the name (I21, a Work key). */
  id?: React.ReactNode
  /** Marks beside the name. */
  chips?: React.ReactNode
  state?: RhythmState
  runs: readonly RhythmRun[]
  /** Why a row has no run ("no commit in the window"). */
  quiet?: React.ReactNode
  /** The line on the right: "3 to PROD", and what is off ("1 commit not on main"). */
  summary?: React.ReactNode
  /** The newest run's stops in words ("main 7:36 · STG 7:47 · PROD 7:54"). */
  stops?: readonly { at: 'main' | 'stg' | 'prod'; text: React.ReactNode }[]
}

export interface DeliveryRhythmProps {
  /** The clock: from, to (ms). Runs outside it are clipped to its edges. */
  from: number
  to: number
  /** Ticks on the clock. */
  ticks?: readonly { at: number; label: React.ReactNode }[]
  /** The label at the right end ("now 8:30"). */
  end?: React.ReactNode
  rows: readonly RhythmRow[]
  /** A line under the rows (the legend's totals). */
  foot?: React.ReactNode
  /** On a phone, rows shown before "n more". */
  phoneFirst?: number
  label?: string
  className?: string
}

const STOP_WORD = { main: 'main', stg: 'STG', prod: 'PROD' } as const

function Run({ run, from, to, newest }: { run: RhythmRun; from: number; to: number; newest: boolean }) {
  const span = Math.max(1, to - from)
  const at = (t: number) => Math.min(100, Math.max(0, ((t - from) / span) * 100))
  const left = at(run.main)
  const last = run.prod ?? run.stg ?? run.main
  const width = Math.max(0, at(last) - left)
  const inRun = (t: number) => (width > 0 ? ((at(t) - left) / width) * 100 : 0)
  const reached = run.prod != null ? 'prod' : run.stg != null ? 'stg' : 'main'
  return (
    <span data-sr-run={reached} {...(newest ? { 'data-newest': '' } : {})} style={{ left: `${left}%`, width: `${width}%` }} title={run.title}>
      <i data-at="main" />
      {run.stg != null ? <i data-at="stg" style={{ left: `${inRun(run.stg)}%` }} /> : null}
      {run.prod != null ? <i data-at="prod" style={{ left: `${inRun(run.prod)}%` }} /> : null}
    </span>
  )
}

export function DeliveryRhythm({ from, to, ticks = [], end, rows, foot, phoneFirst = 4, label, className }: DeliveryRhythmProps) {
  const [all, setAll] = React.useState(false)
  const span = Math.max(1, to - from)
  const more = rows.length - phoneFirst
  return (
    <div data-sr-rhythm="" className={cn(className)} {...(all ? { 'data-all': '' } : {})} {...(label ? { role: 'group', 'aria-label': label } : {})}>
      <div data-sr-rhythm-axis="" aria-hidden="true">
        <span />
        <span data-sr-rhythm-ticks="">
          {ticks.map((t, i) => {
            // How far from the end label the tick sits (0 to 1 of the track): close ones are hidden, near ones on narrow
            // tracks, so a tick's label never runs into the end's ("now 10:31 AM") at 768.
            const f = (t.at - from) / span, near = end != null ? 1 - f : 1
            return <i key={i} style={{ left: `${f * 100}%` }} {...(near < 0.12 ? { 'data-close-end': '' } : near < 0.3 ? { 'data-near-end': '' } : {})}>{t.label}</i>
          })}
          {end != null ? <i data-end="">{end}</i> : null}
        </span>
        <span />
      </div>
      <ol>
        {rows.map((r, i) => (
          <li key={r.key} data-sr-rhythm-row={r.state ?? 'progress'} {...(r.runs.length ? {} : { 'data-quiet': '' })} {...(i >= phoneFirst ? { 'data-later': '' } : {})}>
            <span data-sr-rhythm-name=""><b>{r.name}</b>{r.chips}{r.id != null ? <span data-sr-rhythm-id="">{r.id}</span> : null}</span>
            <span data-sr-rhythm-track="">
              {r.runs.length ? r.runs.map((run, i) => <Run key={i} run={run} from={from} to={to} newest={i === r.runs.length - 1} />) : <span data-sr-rhythm-quiet="">{r.quiet}</span>}
            </span>
            <span data-sr-rhythm-sum="">
              {r.summary != null ? <span>{r.summary}</span> : null}
              {r.stops?.length ? <span data-sr-rhythm-stops="">{r.stops.map(s => <span key={s.at} data-at={s.at}>{STOP_WORD[s.at]} {s.text}</span>)}</span> : null}
            </span>
          </li>
        ))}
      </ol>
      {more > 0 && !all ? <button type="button" data-sr-rhythm-more="" onClick={() => setAll(true)}>{more} more</button> : null}
      <p data-sr-rhythm-legend="">
        <i data-at="main" />main <i data-at="stg" />STG <i data-at="prod" />PROD
        <span> · empty = not there yet</span>
        {foot != null ? <span> · {foot}</span> : null}
      </p>
    </div>
  )
}
