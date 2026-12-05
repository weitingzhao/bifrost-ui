import { useEffect, useRef } from 'react'
import { attachBeadDrag } from './segmentDrag'

/** Writes the selected button's box on the group; no selection = no bead and nothing to drag. */
export function placeBead(group: HTMLElement) {
  // A held bead follows the finger; a re-render or a resize must not pull it back.
  if (group.hasAttribute('data-held')) return
  const on = group.querySelector<HTMLElement>(':scope > button[aria-pressed="true"]')
  if (!on || on.offsetWidth === 0) {
    clearBead(group)
    return
  }
  // `data-bead` makes the group the buttons' offsetParent (styles/ops-look), so it goes on before the offsets are
  // read: read on a group without it, they are from an outer box, and nothing re-measures while the size holds.
  group.dataset.bead = ''
  group.style.setProperty('--bead-x', `${on.offsetLeft}px`)
  group.style.setProperty('--bead-y', `${on.offsetTop}px`)
  group.style.setProperty('--bead-w', `${on.offsetWidth}px`)
  group.style.setProperty('--bead-h', `${on.offsetHeight}px`)
  if (canDrag(group)) group.dataset.drag = ''
  else delete group.dataset.drag
}

function clearBead(group: HTMLElement) {
  delete group.dataset.bead
  delete group.dataset.drag
}

/** Dragging takes the sideways gesture, so not where it already scrolls something, nor across rows. */
function canDrag(group: HTMLElement) {
  const rows = new Set(Array.from(group.children, child => (child as HTMLElement).offsetTop))
  if (rows.size > 1) return false
  for (let el: HTMLElement | null = group; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return false
  }
  return true
}

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/**
 * Tells a stylesheet where the selected segment is, so it can draw one bead that slides (LANE-UILOOK,
 * `styles/ops-look`). Does nothing unless the group's computed `--segment-slide` is 1: it then writes
 * `data-bead` and `--bead-x|y|w|h` on the group, and follows size changes. Nothing selected = no bead.
 * A group on one row that nothing scrolls sideways is also marked `data-drag`: its bead can be dragged
 * (`segmentDrag`).
 */
export function useSegmentBead() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const group = ref.current
    if (!group) return
    return attachBeadDrag(group, { place: () => placeBead(group), still: reducedMotion })
  }, [])
  useEffect(() => {
    const group = ref.current
    if (!group) return
    if (getComputedStyle(group).getPropertyValue('--segment-slide').trim() !== '1') {
      clearBead(group)
      return
    }
    const place = () => placeBead(group)
    place()
    if (typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(place)
    seen.observe(group)
    for (const child of group.children) seen.observe(child)
    return () => seen.disconnect()
  })
  return ref
}
