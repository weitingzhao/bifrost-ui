/**
 * A value that opens a menu of its alternatives (a pull-down; LANE-UILOOK). The button reads the current
 * value with an up-down mark; the menu is floating glass and marks the current one with a leading check.
 * For two to five short choices that should all stay visible, use SegmentControl.
 */
import * as React from 'react'
import { DropdownMenu } from 'radix-ui'
import { Check, ChevronsUpDown } from 'lucide-react'
import { cn } from '../lib/cn'

export interface SelectMenuOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectMenuProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onChange' | 'children'> {
  value: string
  onValueChange: (next: string) => void
  options: readonly SelectMenuOption[]
  /** What the button reads while `value` matches no option. */
  placeholder?: string
}

const SelectMenu = React.forwardRef<HTMLButtonElement, SelectMenuProps>(
  ({ value, onValueChange, options, placeholder = 'Choose', className, ...props }, ref) => {
    const current = options.find((o) => o.value === value)
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          ref={ref}
          type="button"
          data-slot="select-menu-trigger"
          className={cn(
            'relative inline-flex h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-full border-0 bg-[var(--control-fill)] pr-2 pl-3 text-sm text-foreground',
            'after:absolute after:inset-x-[-2px] after:inset-y-[-8px] hover:bg-[var(--control-fill-hover)] data-[state=open]:text-primary',
            'outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 [[data-input=touch]_&]:h-8',
            className,
          )}
          {...props}
        >
          <span className={cn('truncate', !current && 'text-muted-foreground')}>{current?.label ?? placeholder}</span>
          <ChevronsUpDown aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            data-slot="select-menu-content"
            align="end"
            sideOffset={6}
            collisionPadding={8}
            className={cn(
              'z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-44 origin-(--radix-dropdown-menu-content-transform-origin) overflow-y-auto rounded-[20px] p-1.5',
              'border border-[var(--popper-border)] bg-[var(--popper-bg)] text-popover-foreground shadow-[var(--popper-shadow)] [backdrop-filter:var(--popper-filter)]',
              'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none',
            )}
          >
            <DropdownMenu.RadioGroup value={value} onValueChange={onValueChange}>
              {options.map((o) => (
                <DropdownMenu.RadioItem
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  data-slot="select-menu-item"
                  className={cn(
                    'relative flex min-h-8 cursor-pointer items-center rounded-[14px] py-1 pr-3 pl-8 text-sm outline-hidden select-none',
                    'data-highlighted:bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)] data-disabled:cursor-default data-disabled:opacity-40 [[data-input=touch]_&]:min-h-11',
                  )}
                >
                  <DropdownMenu.ItemIndicator className="absolute left-2.5 inline-flex">
                    <Check aria-hidden className="size-4" />
                  </DropdownMenu.ItemIndicator>
                  {o.label}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    )
  },
)
SelectMenu.displayName = 'SelectMenu'

export { SelectMenu }
