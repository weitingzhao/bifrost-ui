/**
 * The search capsule (LANE-UILOOK). `SearchField` is a native search input with a leading mark and a clear
 * button; `SearchEntry` is the same capsule as a button, for a phone entry that opens a sheet to search in.
 * For a field that collects several filter tokens use TokenSearchField.
 */
import * as React from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '../lib/cn'

const capsule =
  'relative flex h-8 w-full min-w-0 items-center gap-2 rounded-full bg-[var(--control-fill)] pl-3 text-sm text-muted-foreground [[data-input=touch]_&]:h-[38px]'

export interface SearchFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: string
  onValueChange: (next: string) => void
  /** Required: what is searched. */
  'aria-label': string
}

export const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ value, onValueChange, className, placeholder = 'Search', ...props }, ref) => {
    const input = React.useRef<HTMLInputElement | null>(null)
    return (
      <div data-slot="search-field" className={cn(capsule, 'pr-1 focus-within:outline-2 focus-within:outline-ring', className)}>
        <Search aria-hidden className="size-4 shrink-0" />
        <input
          ref={(el) => {
            input.current = el
            if (typeof ref === 'function') ref(el)
            else if (ref) ref.current = el
          }}
          type="search"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onValueChange(e.target.value)}
          className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-foreground outline-none placeholder:text-muted-foreground [[data-input=touch]_&]:text-base [&::-webkit-search-cancel-button]:hidden"
          {...props}
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onValueChange('')
              input.current?.focus()
            }}
            className="relative grid size-6 shrink-0 cursor-pointer place-content-center rounded-full border-0 bg-transparent p-0 text-muted-foreground after:absolute after:-inset-2 hover:text-foreground"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        ) : null}
      </div>
    )
  },
)
SearchField.displayName = 'SearchField'

export const SearchEntry = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, children = 'Search', ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      data-slot="search-entry"
      className={cn(
        capsule,
        'cursor-pointer border-0 pr-3 text-left after:absolute after:inset-x-0 after:-inset-y-1.5 hover:bg-[var(--control-fill-hover)]',
        'outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
      {...props}
    >
      <Search aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{children}</span>
    </button>
  ),
)
SearchEntry.displayName = 'SearchEntry'
