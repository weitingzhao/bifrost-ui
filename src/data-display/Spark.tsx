/**
 * A week as a line (LANE-FACE1-CIPAGE). Shared by MetricTile and WeekLines. A day can be a number, `few` (too few
 * to judge: a ring on the floor) or `null` (no record: the line breaks). Neither is ever drawn as 0.
 */
import * as React from 'react'

export type DayValue = number | 'few' | null

export interface SparkProps {
  /** This window, oldest first. */
  now: readonly DayValue[]
  /** The window before, drawn dashed behind it on the same scale. */
  before?: readonly DayValue[]
  /** The lowest value the scale starts from (a rate might start at 80); by default the lowest read or 0. */
  floor?: number
  /** What is drawn, spoken before the numbers. */
  label?: string
}

export interface Plot {
  x: (i: number) => number
  y: (v: number) => number
  hi: number
  lo: number
}

export function plot(series: readonly (readonly DayValue[])[], box: { w: number; h: number; top?: number; pad?: number }, floor?: number): Plot {
  const read = series.flat().filter((v): v is number => typeof v === 'number')
  const hi = read.length ? Math.max(...read) : 1
  const lo = Math.min(floor ?? 0, ...(read.length ? read : [0]))
  const n = Math.max(1, ...series.map((s) => s.length)) - 1 || 1
  const pad = box.pad ?? 0
  const top = box.top ?? 0
  return {
    x: (i) => pad + (i / n) * (box.w - 2 * pad),
    y: (v) => top + (1 - (v - lo) / (hi - lo || 1)) * (box.h - top),
    hi,
    lo,
  }
}

/** The path of the days that were read; a day not read lifts the pen. */
export function linePath(days: readonly DayValue[], p: Plot): string {
  let d = ''
  let pen = false
  days.forEach((v, i) => {
    if (typeof v === 'number') {
      d += `${pen ? 'L' : 'M'}${p.x(i).toFixed(1)} ${p.y(v).toFixed(1)}`
      pen = true
    } else pen = false
  })
  return d
}

/** A dot that stays round in a stretched box: a zero-length line with a round cap and an unscaled stroke. */
export function dot(x: number, y: number): string {
  return `M${x.toFixed(1)} ${y.toFixed(1)}h0`
}

export function spoken(days: readonly DayValue[]): string {
  return days.map((v) => (v == null ? 'no record' : v === 'few' ? 'too few' : String(v))).join(', ')
}

export function Spark({ now, before, floor, label }: SparkProps) {
  const H = 24
  const p = plot([now, before ?? []], { w: 100, h: H }, floor)
  const last = now.reduce<number>((at, v, i) => (typeof v === 'number' ? i : at), -1)
  return (
    <svg data-sr-spark="" viewBox="0 -2 100 28" preserveAspectRatio="none" role="img" aria-label={`${label ?? 'By day'}: ${spoken(now)}`}>
      {before ? <path data-k="before" d={linePath(before, p)} vectorEffect="non-scaling-stroke" /> : null}
      <path data-k="now" d={linePath(now, p)} vectorEffect="non-scaling-stroke" />
      {now.map((v, i) => (v === 'few' ? <path key={i} data-k="few" d={dot(p.x(i), H)} vectorEffect="non-scaling-stroke" /> : null))}
      {last >= 0 ? <path data-k="last" d={dot(p.x(last), p.y(now[last] as number))} vectorEffect="non-scaling-stroke" /> : null}
    </svg>
  )
}
