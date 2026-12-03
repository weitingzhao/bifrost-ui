/**
 * An on/off switch that acts at once (LANE-UILOOK). A capsule track and a capsule knob; while it is held the
 * knob swells into a clear drop. 42×25 with a pointer, 51×31 where `html[data-input='touch']`, and the press
 * area reaches 44px either way. For a choice that is sent later, use a checkbox.
 */
import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '../lib/cn'

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    data-slot="switch"
    className={cn(
      'group relative inline-flex h-[25px] w-[42px] shrink-0 cursor-pointer items-center rounded-full border-0 p-0',
      'bg-[rgb(120_128_148/0.38)] transition-colors duration-200 data-[state=checked]:bg-[var(--look-solid,var(--primary))]',
      'after:absolute after:inset-x-[-4px] after:inset-y-[-10px]',
      'outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40',
      '[[data-input=touch]_&]:h-[31px] [[data-input=touch]_&]:w-[51px]',
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb
      data-slot="switch-thumb"
      className={cn(
        'pointer-events-none block h-[21px] w-[26px] translate-x-[2px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.34)]',
        'transition-[translate,scale,background-color] duration-300 ease-[cubic-bezier(.34,1.45,.5,1)]',
        'data-[state=checked]:translate-x-[14px]',
        'group-active:group-enabled:scale-[1.3] group-active:group-enabled:bg-white/20 group-active:group-enabled:shadow-[inset_0_1.5px_1px_rgb(255_255_255/0.85),inset_0_-1.5px_2px_rgb(255_255_255/0.55),0_6px_16px_rgb(0_0_0/0.35)]',
        '[[data-input=touch]_&]:h-[27px] [[data-input=touch]_&]:w-[31px] [[data-input=touch]_&]:data-[state=checked]:translate-x-[18px]',
        'motion-reduce:transition-none motion-reduce:group-active:group-enabled:scale-100 motion-reduce:group-active:group-enabled:bg-white',
      )}
    />
  </SwitchPrimitive.Root>
))
Switch.displayName = 'Switch'

export { Switch }
