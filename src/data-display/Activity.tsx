/**
 * Who is on a piece of work and when it last moved (LANE-FACE2-LIVE). One line: a mark, who, whether they are awake,
 * the newest sign and how long ago. The page decides the state from the platform's records; this only draws it.
 *
 * - moving: a sign of this very work within the page's window (a commit, a delivery, a read of its task letter); the
 *   mark pulses, still when the reader asks for reduced motion.
 * - awake / asleep: the doer's own signs, nothing of this work lately.
 * - none: no record ties anyone to this work; `what` says which record is missing. Never drawn as moving.
 */
import * as React from 'react'

export type ActivityState = 'moving' | 'awake' | 'asleep' | 'none'

export interface ActivityProps {
  state: ActivityState
  /** Who: a seat or a session's name. Left out when no record names one. */
  who?: React.ReactNode
  /** The newest sign ("commit on main: fix the row"), or why there is none. */
  what?: React.ReactNode
  /** How long ago the newest sign was ("4m"); the time itself goes in `title`. */
  ago?: React.ReactNode
  title?: string
  className?: string
}

const WORD: Record<ActivityState, string> = { moving: 'moving', awake: 'awake', asleep: 'asleep', none: 'not measured' }

export function Activity({ state, who, what, ago, title, className }: ActivityProps) {
  return (
    <span data-sr-activity={state} className={className} title={title}>
      <i role="img" aria-label={WORD[state]} />
      {who != null ? <b>{who}</b> : null}
      <span data-sr-activity-s="">{WORD[state]}</span>
      {what != null ? <span data-sr-activity-w="">{what}</span> : null}
      {ago != null ? <span data-sr-activity-ago="">{ago} ago</span> : null}
    </span>
  )
}
