/**
 * Dragging the bead of a segmented choice (LANE-UIDESIGN): press, move past the slop and the bead follows
 * the finger inside the group; letting go picks the option whose centre is nearest and clicks it, so
 * `onChange` runs as for a tap. A cancelled pointer puts the bead back. With reduced motion the bead
 * stays put and the choice still changes on release. Acts only on a group marked `data-drag`.
 */
export const DRAG_SLOP = 8
const INSET = 3

/** The bead's left edge for a pointer at `x` (group coordinates), kept inside the group. */
export function beadLeft(x: number, beadWidth: number, groupWidth: number) {
  return Math.max(INSET, Math.min(groupWidth - beadWidth - INSET, x - beadWidth / 2))
}

/** Index of the option whose centre is nearest to `centre`; -1 with no options. */
export function nearestOption(centre: number, options: { left: number; width: number }[]) {
  let best = -1
  let gap = Infinity
  options.forEach((o, i) => {
    const d = Math.abs(o.left + o.width / 2 - centre)
    if (d < gap) {
      best = i
      gap = d
    }
  })
  return best
}

export function attachBeadDrag(
  group: HTMLElement,
  { place, still, win = window }: { place: () => void; still: () => boolean; win?: Window },
) {
  let drag: { id: number; from: number; on: boolean; x: number } | null = null
  // The browser may still send a click for the press that became a drag; that one is not a choice.
  let swallow = false

  const stop = () => {
    drag = null
    win.removeEventListener('pointermove', move)
    win.removeEventListener('pointerup', up)
    win.removeEventListener('pointercancel', cancel)
    delete group.dataset.held
  }
  const move = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      cancel(e)
      return
    }
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.from) <= DRAG_SLOP) return
      drag.on = true
      group.setPointerCapture?.(drag.id)
      if (!still()) group.dataset.held = ''
    }
    drag.x = e.clientX - group.getBoundingClientRect().left
    if (still()) return
    const width = parseFloat(group.style.getPropertyValue('--bead-w')) || 0
    group.style.setProperty('--bead-x', `${beadLeft(drag.x, width, group.offsetWidth)}px`)
  }
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const was = drag
    stop()
    if (!was.on) return
    swallow = true
    win.setTimeout(() => (swallow = false), 0)
    const options = Array.from(group.querySelectorAll<HTMLButtonElement>(':scope > button')).filter(b => !b.disabled)
    const hit = options[nearestOption(was.x, options.map(b => ({ left: b.offsetLeft, width: b.offsetWidth })))]
    if (hit && hit.getAttribute('aria-pressed') !== 'true') hit.click()
    place()
  }
  const cancel = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    stop()
    place()
  }
  const down = (e: PointerEvent) => {
    if (drag || e.button !== 0 || !group.hasAttribute('data-drag')) return
    drag = { id: e.pointerId, from: e.clientX, on: false, x: 0 }
    win.addEventListener('pointermove', move)
    win.addEventListener('pointerup', up)
    win.addEventListener('pointercancel', cancel)
  }
  const click = (e: Event) => {
    if (!swallow || !e.isTrusted) return
    swallow = false
    e.preventDefault()
    e.stopPropagation()
  }
  group.addEventListener('pointerdown', down)
  group.addEventListener('click', click, true)
  return () => {
    stop()
    group.removeEventListener('pointerdown', down)
    group.removeEventListener('click', click, true)
  }
}
