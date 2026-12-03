/**
 * A row that opens and shuts what is under it (LANE-UILOOK): native details / summary, so keyboard and screen
 * readers work as they do. One line of title with an optional count at its end; neighbours are told apart by a
 * hairline, not a box. The arrow turns as it opens; with reduced motion it does not animate.
 */
import * as React from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '../lib/cn'

export interface DisclosureProps
  extends Omit<React.DetailsHTMLAttributes<HTMLDetailsElement>, 'title' | 'open' | 'onToggle'> {
  title: React.ReactNode
  /** A count or a short value at the row's trailing end. */
  count?: React.ReactNode
  /** Controlled; leave out and use `defaultOpen` otherwise. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

export function Disclosure({ title, count, open, defaultOpen = false, onOpenChange, className, children, ...props }: DisclosureProps) {
  const [own, setOwn] = React.useState(defaultOpen)
  const shown = open ?? own
  return (
    <details
      data-slot="disclosure"
      open={shown}
      onToggle={(e) => {
        // `toggle` also reaches an outer disclosure from an inner one.
        if (e.target !== e.currentTarget) return
        const now = e.currentTarget.open
        if (now === shown) return
        setOwn(now)
        onOpenChange?.(now)
        // Controlled and not changed by the owner: put the element back.
        if (open !== undefined) e.currentTarget.open = open
      }}
      className={cn('min-w-0 border-t border-[var(--table-rule)] first-of-type:border-t-0', className)}
      {...props}
    >
      <summary
        data-slot="disclosure-summary"
        className={cn(
          'flex min-h-9 cursor-pointer list-none items-center gap-2 px-1 text-sm select-none [&::-webkit-details-marker]:hidden',
          'outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-ring [[data-input=touch]_&]:min-h-11',
        )}
      >
        <ChevronRight
          aria-hidden
          className="size-3.5 shrink-0 text-muted-foreground transition-[rotate] duration-200 [[open]>summary>&]:rotate-90 motion-reduce:transition-none"
        />
        <span className="min-w-0 flex-1 break-words">{title}</span>
        {count != null ? <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{count}</span> : null}
      </summary>
      <div data-slot="disclosure-body" className="min-w-0 pb-2 pl-[22px]">
        {children}
      </div>
    </details>
  )
}
