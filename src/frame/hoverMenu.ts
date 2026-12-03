/**
 * A menu a mouse opens by resting on its button. The mark glides after the pointer at once; an item it stays on for a
 * moment is gone to, with the menu still up. Moving away puts the menu away; Escape asks to go back. Sweeping
 * across goes nowhere. Touch and keys are left to the menu itself.
 */
import * as React from 'react'

import { holdBox, placeLens, releaseBox } from './glide'

export interface HoverMenuOptions {
  onOpenChange(open: boolean): void
  /** The pointer stayed on an element marked `data-rest` inside the menu: go there, keep the menu open. */
  onRest(item: HTMLElement): void
  /** The pointer is on this item now, or on none: the mark moves with it, before anything is gone to. */
  onAim?(item: HTMLElement | null): void
  /** Escape after something was gone to by resting: put the reader back where they were. */
  onBack?(): void
  openDelay?: number
  closeDelay?: number
  /** `data-rest-ms` on an item overrides it, for places that are heavy to show. */
  /** Long enough that the mark has all but landed before the page behind changes. */
  restDelay?: number
}

export interface RestPointer {
  pointerType: string
  item: HTMLElement | null
}

/** The timing, apart from React, so it can be tested with a mocked clock. */
export function createHoverMenu(options: () => HoverMenuOptions) {
  let open = false
  let byHover = false
  let went = false
  let openT: ReturnType<typeof setTimeout> | undefined
  let closeT: ReturnType<typeof setTimeout> | undefined
  let restT: ReturnType<typeof setTimeout> | undefined
  let key = ''
  let aimed = false
  const aim = (item: HTMLElement | null) => {
    if (!item && !aimed) return
    aimed = item !== null
    options().onAim?.(item)
  }
  const stop = () => {
    clearTimeout(openT); clearTimeout(closeT); clearTimeout(restT)
    openT = closeT = restT = undefined
    key = ''
  }
  const set = (next: boolean) => {
    stop()
    if (!next) { byHover = went = false; aimed = false }
    open = next
  }
  return {
    /** The menu's open state as the app holds it. */
    sync(next: boolean) {
      if (next !== open) set(next)
    },
    triggerEnter(pointerType: string) {
      if (pointerType !== 'mouse') return
      clearTimeout(closeT); closeT = undefined
      if (open || openT !== undefined) return
      openT = setTimeout(() => {
        set(true); byHover = true
        options().onOpenChange(true)
      }, options().openDelay ?? 90)
    },
    /** The pointer left the button or the menu. */
    leave(pointerType: string) {
      if (pointerType !== 'mouse') return
      clearTimeout(openT); openT = undefined
      clearTimeout(restT); restT = undefined
      key = ''
      aim(null)
      if (!open || !byHover || closeT !== undefined) return
      closeT = setTimeout(() => {
        set(false)
        options().onOpenChange(false)
      }, options().closeDelay ?? 360)
    },
    enter() {
      clearTimeout(closeT); closeT = undefined
    },
    move({ pointerType, item }: RestPointer) {
      if (pointerType !== 'mouse') return
      clearTimeout(closeT); closeT = undefined
      const next = item?.getAttribute('data-rest') ?? ''
      // Moving about inside one item does not start its wait again.
      if (next === key) return
      key = next
      clearTimeout(restT); restT = undefined
      if (!item || !next) return
      aim(item)
      restT = setTimeout(() => {
        went = true
        options().onRest(item)
      }, Number(item.getAttribute('data-rest-ms')) || (options().restDelay ?? 160))
    },
    /** True when the button's click must not toggle the menu shut: hovering already opened it. */
    holdsClick: () => open && byHover,
    escape() {
      if (went) options().onBack?.()
    },
    openedByHover: () => byHover,
    dispose: stop,
  }
}

type Pointer = React.PointerEvent<HTMLElement>

const KINDS = ['menu', 'page'] as const

/** `data-aim` on the item under the pointer and on its column's menu name; the gliding mark goes to both. */
export function markAim(menu: HTMLElement | null, item: HTMLElement | null) {
  if (!menu) return
  menu.querySelectorAll('[data-aim]').forEach((el) => el.removeAttribute('data-aim'))
  item?.setAttribute('data-aim', '')
  item?.closest('[data-frame="switch-col"]')?.querySelector('[data-frame="switch-menu"]')?.setAttribute('data-aim', '')
  if (!item) return releaseBox(menu)
  holdBox(menu, 'aim')
  for (const kind of KINDS) {
    const mark = `[data-frame="switch-${kind}"]`
    placeLens(menu, kind, menu.querySelector<HTMLElement>(`${mark}[data-aim]`), menu.querySelector<HTMLElement>(`${mark}[aria-current]`))
  }
}

/** `triggerProps` go on the menu's button, `contentProps` on a Popover's content. */
export function useHoverMenu(open: boolean, options: HoverMenuOptions) {
  const latest = React.useRef(options)
  latest.current = options
  const surface = React.useRef<HTMLElement | null>(null)
  const [menu] = React.useState(() => createHoverMenu(() => ({
    ...latest.current,
    onAim: (item) => { markAim(surface.current, item); latest.current.onAim?.(item) },
  })))
  React.useEffect(() => { menu.sync(open) }, [menu, open])
  React.useEffect(() => menu.dispose, [menu])
  return {
    triggerProps: {
      onPointerEnter: (e: Pointer) => menu.triggerEnter(e.pointerType),
      onPointerLeave: (e: Pointer) => menu.leave(e.pointerType),
      onClick: (e: React.MouseEvent) => { if (menu.holdsClick()) e.preventDefault() },
    },
    contentProps: {
      onPointerEnter: () => menu.enter(),
      onPointerLeave: (e: Pointer) => menu.leave(e.pointerType),
      onPointerMove: (e: Pointer) => {
        surface.current = e.currentTarget
        menu.move({ pointerType: e.pointerType, item: (e.target as HTMLElement).closest<HTMLElement>('[data-rest]') })
      },
      // Opened by hovering, the menu takes no focus: nothing lights up under a pointer that has not chosen.
      onOpenAutoFocus: (e: Event) => { if (menu.openedByHover()) e.preventDefault() },
      onCloseAutoFocus: (e: Event) => { if (menu.openedByHover()) e.preventDefault() },
      onEscapeKeyDown: () => menu.escape(),
    },
  }
}
