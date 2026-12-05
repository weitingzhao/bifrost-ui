/**
 * A line's rounds on one track: past rounds, the current one, the next (LANE-FACE2-ROUNDS). The page reads the rounds
 * from the platform's ledger; this part only draws what it is given. Markup carries `data-sr-*`; the look is in
 * `styles/patterns.css`; the part asks its own box for its width (a container query).
 *
 * - Wide: one card per round left to right, the links between them saying what one round handed to the next ("6 →").
 *   The current round's card is marked; the picked one (aria-current) is outlined. A card links to its round.
 * - Phone: a row of steps (one per round, 44 px high to tap), the links' counts between them; only the picked round's
 *   card opens under the steps.
 * - The next round, while it is not scheduled, is a dashed card: its main number is the candidates' count.
 */
import * as React from 'react'

import { cn } from '../lib/cn'

export type RoundWhen = 'past' | 'now' | 'next'

export interface RoundCard {
  key: string
  when: RoundWhen
  /** The round's name ("计划这一圈…"). */
  name: React.ReactNode
  /** The small label above the name ("R1", "R2 · now", "Next"). */
  tag: React.ReactNode
  /** Where the card goes (the page for that round). */
  href?: string
  /** Its dates ("Dec 4 6:58 PM – Dec 5 3:28 AM CT · 8.5 h"). */
  dates?: React.ReactNode
  /** The main number and what it counts ("80%", "items at PROD"). */
  main?: { value: React.ReactNode; label: React.ReactNode }
  /** The state bar: parts of the round's items by state. */
  bar?: readonly { state: 'done' | 'progress' | 'waiting' | 'idle' | 'carry'; n: number; title?: string }[]
  /** Small lines under the bar ("5 done · 6 carried to R2"). */
  lines?: readonly React.ReactNode[]
  /** The step's two words on a phone ("R2 now", "13%"). */
  step: { label: React.ReactNode; sub?: React.ReactNode }
}

export interface RoundTrackProps {
  rounds: readonly RoundCard[]
  /** What each round handed to the next, between card i and i+1 ("6 →"); null draws a bare link. */
  links?: readonly (React.ReactNode | null)[]
  /** The round shown below (aria-current); the current one when left out. */
  picked?: string
  label?: string
  className?: string
}

function Bar({ parts }: { parts: NonNullable<RoundCard['bar']> }) {
  const total = parts.reduce((n, p) => n + p.n, 0)
  if (!total) return null
  return (
    <span data-sr-round-bar="" role="img" aria-label={parts.filter(p => p.n).map(p => `${p.n} ${p.state}`).join(', ')}>
      {parts.filter(p => p.n).map(p => <i key={p.state} data-s={p.state} style={{ flexGrow: p.n }} title={p.title} />)}
    </span>
  )
}

export function RoundTrack({ rounds, links = [], picked, label, className }: RoundTrackProps) {
  const pick = picked ?? rounds.find(r => r.when === 'now')?.key ?? rounds[rounds.length - 1]?.key
  const cur = (r: RoundCard) => (r.key === pick ? { 'aria-current': 'page' as const } : {})
  const wrap = (r: RoundCard, kids: React.ReactNode) => (r.href ? <a href={r.href}>{kids}</a> : <div>{kids}</div>)
  return (
    <div data-sr-rounds="" className={cn(className)} {...(label ? { role: 'group', 'aria-label': label } : {})}>
      <ol data-sr-rounds-steps="">
        {rounds.map((r, i) => (
          <React.Fragment key={r.key}>
            {i > 0 ? <li data-sr-rounds-link="" aria-hidden="true">{links[i - 1] ?? '→'}</li> : null}
            <li data-sr-round-step={r.when} {...cur(r)}>
              {wrap(r, <><b>{r.step.label}</b>{r.step.sub != null ? <span>{r.step.sub}</span> : null}</>)}
            </li>
          </React.Fragment>
        ))}
      </ol>
      <ol data-sr-rounds-track="" style={{ '--sr-rounds': rounds.length } as React.CSSProperties}>
        {rounds.map((r, i) => (
          <React.Fragment key={r.key}>
            {i > 0 ? <li data-sr-rounds-link="" aria-hidden="true"><i />{links[i - 1] != null ? <span>{links[i - 1]}</span> : null}</li> : null}
            <li data-sr-round={r.when} {...cur(r)}>
              {wrap(r, <>
                <span data-sr-round-tag="">{r.tag}</span>
                <span data-sr-round-name="">{r.name}</span>
                {r.dates != null ? <span data-sr-round-dates="">{r.dates}</span> : null}
                {r.main ? <span data-sr-round-main=""><b>{r.main.value}</b> {r.main.label}</span> : null}
                {r.bar ? <Bar parts={r.bar} /> : null}
                {r.lines?.map((l, j) => <span key={j} data-sr-round-line="">{l}</span>)}
              </>)}
            </li>
          </React.Fragment>
        ))}
      </ol>
    </div>
  )
}
