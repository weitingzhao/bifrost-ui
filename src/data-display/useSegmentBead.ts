import { useEffect, useRef } from 'react'

/**
 * Tells a stylesheet where the selected segment is, so it can draw one bead that slides (LANE-UILOOK,
 * `styles/ops-look`). Does nothing unless the group's computed `--segment-slide` is 1: it then writes
 * `data-bead` and `--bead-x|y|w|h` on the group, and follows size changes. Nothing selected = no bead.
 */
export function useSegmentBead() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const group = ref.current
    if (!group) return
    const clear = () => delete group.dataset.bead
    if (getComputedStyle(group).getPropertyValue('--segment-slide').trim() !== '1') {
      clear()
      return
    }
    const place = () => {
      const on = group.querySelector<HTMLElement>(':scope > button[aria-pressed="true"]')
      if (!on || on.offsetWidth === 0) {
        clear()
        return
      }
      group.style.setProperty('--bead-x', `${on.offsetLeft}px`)
      group.style.setProperty('--bead-y', `${on.offsetTop}px`)
      group.style.setProperty('--bead-w', `${on.offsetWidth}px`)
      group.style.setProperty('--bead-h', `${on.offsetHeight}px`)
      group.dataset.bead = ''
    }
    place()
    if (typeof ResizeObserver === 'undefined') return
    const seen = new ResizeObserver(place)
    seen.observe(group)
    for (const child of group.children) seen.observe(child)
    return () => seen.disconnect()
  })
  return ref
}
