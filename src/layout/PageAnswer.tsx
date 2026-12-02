/**
 * PageAnswer (Console layout rules v0 §4.1, level L0): the top of a page —
 * one sentence that answers the page's question, its lamp and status word,
 * an optional one-line reason, an optional "As of … · source" line, up to a
 * few primary actions, and a short list of causes (every failing and
 * degraded one open, the rest filling three open slots, then folded). One per page; it replaces the hand-made verdict strips.
 *
 * - The sentence is the page's heading (`h1` by default, `level` to change).
 * - The status word is a `StatusChip` (lamp dot + word), with a visually
 *   hidden "Status:" before it.
 * - Not read yet, failed, signed out or not wired: `view` says so in
 *   `ViewState`'s words with the grey lamp and `unknown`, never `ok`
 *   (`pageAnswerState`). `stale` keeps the answer and notes the failed refresh.
 * - A flat card: 12px radius, 1px `--table-rule` border, `--card-fill`, no
 *   shadow; degraded and failing add a 4px status bar on the left.
 * - Actions share the sentence's row while it fits and wrap under it on a
 *   phone; every action and the fold are at least 40px tall.
 *
 * The look lives on `data-sr-answer` in `styles/patterns`.
 */
import { useId, useState, type ReactNode } from 'react'

import { StatusChip } from '../data-display/StatusChip'
import { StatusLamp } from '../data-display/StatusLamp'
import { Button } from '../ui/button'
import {
  pageAnswerState,
  splitCauses,
  PAGE_ANSWER_LAMP,
  type PageAnswerStatus,
  type PageAnswerView,
} from './pageAnswerModel'

export type { PageAnswerStatus, PageAnswerView } from './pageAnswerModel'

export interface PageAnswerAction {
  label: string
  /** A button when set; ignored when `href` is set. */
  onClick?: () => void
  /** A link (an in-app address or a URL). */
  href?: string
  /** Hover text; defaults to the label. */
  title?: string
  disabled?: boolean
  /** Emphasised with the accent colour (same capsule, no glow); one per answer at most. */
  primary?: boolean
}

export interface PageAnswerCause {
  /** The cause's own lamp; none draws a plain bullet. */
  status?: PageAnswerStatus
  text: ReactNode
  /** Stable key; the index by default. */
  key?: string
}

export interface PageAnswerProps {
  /** The answer, one sentence: `3 services failing`, `Nothing waits for you`. */
  answer?: string
  status?: PageAnswerStatus
  /** A non-ready page: the lamp goes grey and the word `unknown` whatever `status` says. */
  view?: PageAnswerView
  /** One line under the sentence: why, or what failed to read. */
  reason?: ReactNode
  /** When the answer was read (the host formats it). */
  asOf?: ReactNode
  /** Where it was read from. */
  source?: ReactNode
  actions?: readonly PageAnswerAction[]
  causes?: readonly PageAnswerCause[]
  /** Open causes at most (default 3); failing and degraded causes are always open, only the others fold. */
  maxCauses?: number
  /** Heading level of the sentence (default 1). */
  level?: 1 | 2 | 3
  /** Override the left bar; by default degraded and failing carry it. */
  alert?: boolean
  className?: string
  id?: string
}

function ActionButton({ action }: { action: PageAnswerAction }) {
  // Every action is the library's plain capsule; the primary one is told apart by the accent ink and tint alone
  // (`data-sr-answer-primary` in styles/patterns), not by the tinted-glass default variant with its glow.
  const title = action.title || action.label
  const primary = action.primary ? '' : undefined
  if (action.href != null && !action.disabled) {
    return (
      <Button asChild variant="outline" size="sm" title={title} data-sr-answer-primary={primary}>
        <a href={action.href}>{action.label}</a>
      </Button>
    )
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      title={title}
      disabled={action.disabled}
      onClick={action.onClick}
      data-sr-answer-primary={primary}
    >
      {action.label}
    </Button>
  )
}

function CauseItem({ cause }: { cause: PageAnswerCause }) {
  return (
    <li data-sr-answer-cause={cause.status ?? ''}>
      {cause.status ? (
        <>
          <StatusLamp value={PAGE_ANSWER_LAMP[cause.status]} />
          <span className="sr-only">{cause.status}: </span>
        </>
      ) : (
        <span data-sr-answer-bullet="" aria-hidden />
      )}
      <span data-sr-answer-cause-text="">{cause.text}</span>
    </li>
  )
}

export function PageAnswer({
  answer,
  status,
  view,
  reason,
  asOf,
  source,
  actions,
  causes,
  maxCauses = 3,
  level = 1,
  alert,
  className,
  id,
}: PageAnswerProps) {
  const auto = useId()
  const headingId = `${id ?? auto}-answer`
  const causesId = `${id ?? auto}-causes`
  const state = pageAnswerState({ status, answer, view })
  const { shown, folded } = splitCauses(causes, maxCauses)
  const [open, setOpen] = useState(false)
  const Heading = (`h${level}` as 'h1' | 'h2' | 'h3')
  const bar = alert ?? state.alert
  const metaParts = [
    asOf != null && asOf !== '' ? <span key="as-of">As of {asOf}</span> : null,
    source != null && source !== '' ? <span key="source">{source}</span> : null,
  ].filter(Boolean)

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      aria-busy={view === 'loading' || undefined}
      data-sr-answer={state.status}
      data-sr-tone={state.status}
      data-sr-answer-alert={bar ? '' : undefined}
      data-sr-answer-view={view}
      className={className}
    >
      <div data-sr-answer-card="">
        <div data-sr-answer-row="">
          <div data-sr-answer-main="">
            <p data-sr-answer-status="">
              <span className="sr-only">Status: </span>
              <StatusChip status={state.status} />
            </p>
            <Heading id={headingId} data-sr-answer-sentence="" data-sr-answer-failed={state.failed ? '' : undefined}>
              {state.sentence ?? (
                <>
                  <span className="sr-only">{state.loadingLabel}</span>
                  <span data-sr-answer-skeleton="" aria-hidden />
                </>
              )}
            </Heading>
            {reason != null && reason !== '' ? <p data-sr-answer-reason="">{reason}</p> : null}
            {metaParts.length > 0 || state.staleNote ? (
              <p data-sr-answer-meta="">
                {state.staleNote ? <span data-sr-answer-stale="">{state.staleNote}</span> : null}
                {metaParts}
              </p>
            ) : null}
          </div>
          {actions && actions.length > 0 ? (
            <div data-sr-answer-actions="">
              {actions.map((a, i) => (
                <ActionButton key={`${a.label}-${i}`} action={a} />
              ))}
            </div>
          ) : null}
        </div>
        {shown.length > 0 ? (
          <div data-sr-answer-causes="">
            <ul id={causesId} aria-label="Causes">
              {shown.map((c, i) => (
                <CauseItem key={c.key ?? i} cause={c} />
              ))}
              {open ? folded.map((c, i) => <CauseItem key={c.key ?? shown.length + i} cause={c} />) : null}
            </ul>
            {folded.length > 0 ? (
              <button
                type="button"
                data-sr-answer-fold=""
                aria-expanded={open}
                aria-controls={causesId}
                onClick={() => setOpen(o => !o)}
              >
                {open ? 'Show fewer' : `${folded.length} more`}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
