import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import {
  DEFAULT_SEGMENT_SIZE,
  segmentButtonClass,
  segmentGroupClass,
  type SegmentControlSize,
} from './segmentClasses'
import { useSegmentBead } from './useSegmentBead'

export type SegmentOption = {
  value: string
  label: ReactNode
  disabled?: boolean
  /**
   * Hover text for the button.
   *
   * A segment's label is usually one or two characters — S / M / L, 中 / EN —
   * which is enough to operate the control and not enough to explain it.
   * Callers were already passing `title` and it was silently dropped here, so
   * every one of those explanations went nowhere.
   */
  title?: string
}

export function SegmentControl({
  options,
  value,
  onChange,
  className,
  size = DEFAULT_SEGMENT_SIZE,
  ariaLabel,
  role = 'group',
}: {
  options: SegmentOption[]
  value: string
  onChange: (value: string) => void
  className?: string
  size?: SegmentControlSize
  ariaLabel?: string
  role?: string
}) {
  const group = useSegmentBead()
  return (
    <div
      ref={group}
      data-slot="segment-control"
      className={cn(segmentGroupClass(size), className)}
      role={role}
      aria-label={ariaLabel}
    >
      {options.map(opt => (
        <button
          key={opt.value}
          type="button"
          // A touch target (0.15.0, Rev .174 B7): `styles/layout` widens what a finger can hit.
          data-hit=""
          disabled={opt.disabled}
          onClick={() => onChange(opt.value)}
          className={segmentButtonClass(value === opt.value, size)}
          aria-pressed={value === opt.value}
          title={opt.title}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function IncludeExcludeToggle({
  label,
  include,
  onChange,
  layout = 'inline',
  size = DEFAULT_SEGMENT_SIZE,
}: {
  label: string
  include: boolean
  onChange: (include: boolean) => void
  layout?: 'inline' | 'stacked'
  size?: SegmentControlSize
}) {
  const control = (
    <SegmentControl
      size={size}
      className={layout === 'stacked' ? 'w-full [&>button]:flex-1' : undefined}
      options={[
        { value: 'exclude', label: 'Exclude' },
        { value: 'include', label: 'Include' },
      ]}
      value={include ? 'include' : 'exclude'}
      onChange={v => onChange(v === 'include')}
    />
  )

  if (layout === 'stacked') {
    return (
      <div
        className={cn(
          'flex flex-col items-stretch w-full min-w-0',
          size === 'xs' ? 'gap-0.5' : 'gap-1',
        )}
      >
        <span
          className={cn(
            'font-semibold text-muted-foreground leading-snug',
            'text-dense-meta',
          )}
        >
          {label}
        </span>
        {control}
      </div>
    )
  }

  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-muted-foreground whitespace-nowrap">{label}</span>
      {control}
    </div>
  )
}
