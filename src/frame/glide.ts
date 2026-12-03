/**
 * The gliding mark, the standard for every menu a mouse moves over: one capsule per menu goes after the pointer (or
 * the key focus) and, when it leaves, goes back to the current item.
 *
 * Use: call `useGlide()` once in the shell, mark a menu's container `data-glide-box` and each of its items
 * `data-glide` (`data-glide="key"` for the stronger capsule of a segmented control). The current item is read from
 * aria-current, aria-selected, aria-checked, aria-pressed or data-state. Do not change an item's weight or width on
 * hover or when current: the capsule is sized to the item. Touch is left alone.
 */
import * as React from 'react'

const CURRENT = '[aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-checked="true"], [aria-pressed="true"], [data-state="on"], [data-state="active"], [data-state="checked"], [data-glide-current]'
const BACK_MS = 240

const lensOf = (box: HTMLElement, kind: string) => box.querySelector<HTMLElement>(`:scope > [data-frame="glide-lens"][data-kind="${kind}"]`)

/** Send the box's capsule of this kind to `target`. A new one sets down on `from` first, so it travels from there. */
export function placeLens(box: HTMLElement, kind: string, target: HTMLElement | null, from: HTMLElement | null) {
  let lens = lensOf(box, kind)
  if (!target) {
    lens?.setAttribute('data-off', '')
    return
  }
  const set = (to: HTMLElement) => {
    const t = to.getBoundingClientRect()
    const b = box.getBoundingClientRect()
    lens!.style.transform = `translate(${t.left - b.left - box.clientLeft + box.scrollLeft}px, ${t.top - b.top - box.clientTop + box.scrollTop}px)`
    lens!.style.width = `${t.width}px`
    lens!.style.height = `${t.height}px`
    const radius = box.ownerDocument.defaultView?.getComputedStyle(to).borderRadius
    if (radius !== undefined) lens!.style.borderRadius = radius
  }
  const fresh = !lens || lens.hasAttribute('data-off')
  if (!lens) {
    lens = box.ownerDocument.createElement('i')
    lens.setAttribute('data-frame', 'glide-lens')
    lens.setAttribute('data-kind', kind)
    lens.setAttribute('aria-hidden', 'true')
    box.append(lens)
  }
  if (fresh) {
    lens.setAttribute('data-still', '')
    set(from ?? target)
    void lens.offsetWidth
    lens.removeAttribute('data-still')
    lens.removeAttribute('data-off')
  }
  set(target)
}

/** Mark the box as gliding, giving it a place of its own only if it has none. */
export function holdBox(box: HTMLElement, mode: 'box' | 'aim') {
  const style = box.ownerDocument.defaultView?.getComputedStyle(box)
  if (style?.position === 'static') box.style.position = 'relative'
  box.setAttribute('data-frame-glide', mode)
}

export function releaseBox(box: HTMLElement) {
  box.removeAttribute('data-frame-glide')
  box.querySelectorAll(':scope > [data-frame="glide-lens"]').forEach((el) => el.remove())
}

/** Watch a document (or any element) for pointers and keys over marked menus. Returns the way to stop. */
export function installGlide(root: Document | HTMLElement): () => void {
  const state = new Map<HTMLElement, { item: HTMLElement; back?: ReturnType<typeof setTimeout> }>()
  const kindOf = (item: HTMLElement) => (item.getAttribute('data-glide') === 'key' ? 'key' : 'soft')
  const own = (box: HTMLElement, found: Element | null) => (found && found.closest('[data-glide-box]') === box ? (found as HTMLElement) : null)
  // A current item that is not drawn (a folded section) is no place to go home to.
  const currentOf = (box: HTMLElement) => {
    const found = own(box, box.querySelector(`[data-glide]:is(${CURRENT})`))
    return found && found.getBoundingClientRect().width > 0 ? found : null
  }
  const drop = (box: HTMLElement) => {
    clearTimeout(state.get(box)?.back)
    state.delete(box)
    releaseBox(box)
  }
  const aim = (box: HTMLElement, item: HTMLElement) => {
    const held = state.get(box)
    clearTimeout(held?.back)
    const same = held?.item === item && held.back === undefined
    state.set(box, { item })
    if (same && lensOf(box, kindOf(item))) return
    holdBox(box, 'box')
    placeLens(box, kindOf(item), item, currentOf(box))
  }
  const leave = (box: HTMLElement) => {
    const held = state.get(box)
    if (!held || held.back !== undefined) return
    const home = currentOf(box)
    placeLens(box, kindOf(held.item), home, null)
    held.back = setTimeout(() => drop(box), BACK_MS)
  }
  const find = (target: EventTarget | null) => {
    const item = (target as Element | null)?.closest?.<HTMLElement>('[data-glide]') ?? null
    const box = item?.closest<HTMLElement>('[data-glide-box]') ?? null
    return item && box ? { item, box } : null
  }
  const over = (e: Event) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return
    const hit = find(e.target)
    if (hit) aim(hit.box, hit.item)
    for (const box of state.keys()) if (!box.isConnected) drop(box)
  }
  const out = (e: Event) => {
    const to = (e as PointerEvent).relatedTarget as Node | null
    for (const box of [...state.keys()]) if (!to || !box.contains(to)) leave(box)
  }
  const focus = (e: Event) => {
    const hit = find(e.target)
    if (hit && hit.item.matches(':focus-visible')) aim(hit.box, hit.item)
  }
  const on: [string, (e: Event) => void][] = [['pointerover', over], ['pointerout', out], ['focusin', focus], ['focusout', out]]
  on.forEach(([type, fn]) => root.addEventListener(type, fn))
  return () => {
    on.forEach(([type, fn]) => root.removeEventListener(type, fn))
    for (const box of [...state.keys()]) drop(box)
  }
}

/** Once, in the shell: every marked menu in the document, popovers included, gets the gliding mark. */
export function useGlide() {
  React.useEffect(() => installGlide(document), [])
}
