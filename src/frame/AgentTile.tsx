/**
 * AgentTile — an agent's face: a rounded square tinted with its domain's hue, its role's icon in the middle,
 * an optional fill that stands in it like liquid in a tube, a state ring outside, and a dashed outline when its
 * model is not known. SignalBars — a model's rung on its vendor's ladder, as rising bars.
 * Styles: `[data-frame='agent']` and `[data-frame='bars']` in `@bifrost/ui/styles/frame`.
 */

import * as React from 'react'
import type { LucideIcon } from 'lucide-react'

/** `unknown` is a dashed muted ring: the state was not read. `none` draws nothing. */
export type AgentRing = 'run' | 'warn' | 'fail' | 'ok' | 'unknown' | 'none'

/** Below this the fill takes the warn tone. */
export const AGENT_LEVEL_LOW = 0.15

export interface AgentTileProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The domain's hue, 0–360 on the OKLCH wheel; left out, the tile is neutral. */
  hue?: number
  /** The role. */
  icon: LucideIcon
  /** A 0–1 gauge shown as fill; left out means not measured: the tile is a flat tint. */
  level?: number
  ring?: AgentRing
  /** The model is not known: dashed outline, no tint, no fill, muted icon. */
  unknown?: boolean
  /** Side in px: 26 in rows, 30–40 in page heads. */
  size?: number
  /** What the tile says to a pointer and to a reader, e.g. the model's full name and vendor. */
  label?: string
}

export const AgentTile = React.forwardRef<HTMLSpanElement, AgentTileProps>(
  ({ hue, icon: Icon, level, ring = 'none', unknown, size = 26, label, style, ...props }, ref) => {
    const fill = unknown || level == null || !Number.isFinite(level) ? null : Math.min(1, Math.max(0, level))
    return (
      <span
        ref={ref}
        data-frame="agent"
        data-neutral={hue == null ? '' : undefined}
        data-ring={ring === 'none' ? undefined : ring}
        data-unknown={unknown ? '' : undefined}
        data-fill={fill == null ? undefined : fill < AGENT_LEVEL_LOW ? 'low' : ''}
        style={{ '--tile': `${size}px`, ...(hue == null ? null : { '--tile-h': hue }), ...(fill == null ? null : { '--tile-empty': `${Math.round((1 - fill) * 1000) / 10}%` }), ...style } as React.CSSProperties}
        {...(label ? { role: 'img', 'aria-label': label, title: label } : { 'aria-hidden': true })}
        {...props}
      >
        <Icon aria-hidden />
      </span>
    )
  },
)
AgentTile.displayName = 'AgentTile'

export interface SignalBarsProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** 1-based rung on the ladder; null when the model's tier is not known. */
  rung: number | null
  /** How many rungs the ladder has; null when there is no ladder. */
  of: number | null
  /** The model's full name and vendor. */
  label: string
}

/** Ladders longer than this are drawn at this many bars, the rung scaled onto them. */
const MAX_BARS = 6

export const SignalBars = React.forwardRef<HTMLSpanElement, SignalBarsProps>(({ rung, of, label, ...props }, ref) => {
  const rungs = of != null && of >= 1 ? Math.floor(of) : null
  const n = rungs == null ? 4 : Math.min(rungs, MAX_BARS)
  const lit = rung == null || rungs == null ? 0 : Math.max(1, Math.round((Math.min(Math.max(rung, 1), rungs) / rungs) * n))
  return (
    <span ref={ref} data-frame="bars" data-unknown={lit ? undefined : ''} role="img" aria-label={label} title={label} {...props}>
      {Array.from({ length: n }, (_, i) => {
        const t = n === 1 ? 1 : i / (n - 1)
        return <i key={i} data-lit={i < lit ? '' : undefined} style={{ height: `${40 + Math.round(t * 60)}%`, '--bar-t': `${Math.round(t * 100)}%` } as React.CSSProperties} />
      })}
    </span>
  )
})
SignalBars.displayName = 'SignalBars'
