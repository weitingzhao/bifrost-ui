/**
 * A grouped form list (LANE-UILOOK): rows in one rounded card, a hairline between them that starts where the
 * words start, a heading above and a note below. A row is its name (and, under it, a short detail) with one
 * control at its trailing end; with `htmlFor` the whole row is that control's label, so tapping it works it.
 */
import * as React from 'react'
import { cn } from '../lib/cn'

export interface FormGroupProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  heading?: React.ReactNode
  footer?: React.ReactNode
}

export function FormGroup({ heading, footer, className, children, ...props }: FormGroupProps) {
  const id = React.useId()
  return (
    <section
      data-slot="form-group"
      aria-labelledby={heading ? id : undefined}
      className={cn('flex min-w-0 flex-col gap-1.5', className)}
      {...props}
    >
      {heading ? (
        <h3 id={id} className="m-0 px-4 text-xs font-medium text-muted-foreground">
          {heading}
        </h3>
      ) : null}
      <div className="flex flex-col overflow-hidden rounded-[var(--card-radius)] bg-[var(--card-fill)]">{children}</div>
      {footer ? <p className="m-0 px-4 text-xs text-muted-foreground">{footer}</p> : null}
    </section>
  )
}

export interface FormRowProps {
  label: React.ReactNode
  detail?: React.ReactNode
  /** The id of the row's control; the row then labels it. */
  htmlFor?: string
  className?: string
  /** The control, or the value, at the trailing end. */
  children?: React.ReactNode
}

export function FormRow({ label, detail, htmlFor, className, children }: FormRowProps) {
  const Row = htmlFor ? 'label' : 'div'
  return (
    <Row
      data-slot="form-row"
      htmlFor={htmlFor}
      className={cn(
        'relative flex min-h-10 min-w-0 items-center gap-3 px-4 py-1.5 text-sm [[data-input=touch]_&]:min-h-11',
        'before:absolute before:top-0 before:right-0 before:left-4 before:h-px before:bg-[var(--table-rule)] first:before:hidden',
        htmlFor && 'cursor-pointer',
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="min-w-0 break-words">{label}</span>
        {detail ? <span className="min-w-0 text-xs break-words text-muted-foreground">{detail}</span> : null}
      </span>
      {children != null ? <span className="flex min-w-0 shrink-0 items-center gap-2">{children}</span> : null}
    </Row>
  )
}
