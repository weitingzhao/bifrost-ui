/**
 * StatusChip (Console layout rules v0 §4.8): the one way a status word is shown as a chip. Four words with their lamp
 * colour — ok · degraded · failing · unknown — and `info` for a fact that is not a status. A lamp dot and the word,
 * in the lamp colour pulled toward the page ink on a tint of the lamp (readable on both themes), a 1px rule of the
 * same colour, capsule, 24px tall, no glow and no shadow. The colour is never the only signal: the word is always
 * there, and a custom label is read with its status word before it.
 *
 * `status` takes the four words or a legacy one (`warn`, `failed`, `healthy`…) through `statusWordOf`; an unknown
 * word is `unknown`, never `ok`. With `href` it is a link, with `onClick` a button; either keeps the 24px look and
 * reaches 40px for the pointer and touch. The look lives on `data-sr-chip` / `data-sr-tone` in `styles/patterns`.
 */
import type { ReactNode } from 'react'

import { statusWordOf, type StatusTone } from './statusWords'

export interface StatusChipProps {
  /** ok · degraded · failing · unknown · info, or a legacy word mapped by `statusWordOf`. */
  status: StatusTone | (string & {}) | null | undefined
  /** A label in place of the word (`Blocked`, `3 stale`); the word is still read before it. */
  children?: ReactNode
  /** A link to what the status is about. */
  href?: string
  /** A button; ignored when `href` is set. */
  onClick?: () => void
  /** Hover text. */
  title?: string
  className?: string
}

export function StatusChip({ status, children, href, onClick, title, className }: StatusChipProps) {
  const tone = statusWordOf(status)
  const custom = children != null && children !== '' && children !== tone
  const body = (
    <>
      <span data-sr-chip-dot="" aria-hidden />
      {custom ? (
        <>
          {tone !== 'info' ? <span className="sr-only">{tone}: </span> : null}
          <span data-sr-chip-text="">{children}</span>
        </>
      ) : (
        <span data-sr-chip-text="">{tone}</span>
      )}
    </>
  )
  const common = { 'data-sr-chip': '', 'data-sr-tone': tone, title, className }
  if (href != null) {
    return (
      <a {...common} data-sr-chip-hit="" href={href}>
        {body}
      </a>
    )
  }
  if (onClick) {
    return (
      <button {...common} data-sr-chip-hit="" type="button" onClick={onClick}>
        {body}
      </button>
    )
  }
  return <span {...common}>{body}</span>
}
