import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** Keep complete bodies that fit after reserving every title and the folded tabs. */
export function PanelDock({ side, style, children }: {
  side: 'left' | 'right'
  style: CSSProperties
  children: (collapsed: ReadonlySet<string>) => ReactNode
}) {
  const root = useRef<HTMLElement>(null)
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set())
  useLayoutEffect(() => {
    const dock = root.current
    if (!dock) return
    const cards = Array.from(dock.querySelectorAll<HTMLElement>(':scope > [data-panel-id]'))
    const tabs = dock.querySelector<HTMLElement>(':scope > .g2-tabs')
    const measure = () => {
      const gap = parseFloat(getComputedStyle(dock).rowGap) || 0
      let room = dock.clientHeight - (tabs?.offsetHeight ?? 0) - Math.max(0, cards.length + (tabs ? 1 : 0) - 1) * gap
      const measured = cards.map(card => {
        const css = getComputedStyle(card)
        const header = card.querySelector<HTMLElement>(':scope > header')!
        const body = card.querySelector<HTMLElement>(':scope > .g2-panelbody')!
        room -= header.getBoundingClientRect().height + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)
          + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth)
        return { id: card.dataset.panelId!, extra: body.getBoundingClientRect().height + (parseFloat(css.rowGap) || 0) }
      })
      // Small bodies stay readable even when a neighbouring table is too tall.
      const next = new Set<string>()
      for (const card of measured.sort((a, b) => a.extra - b.extra)) {
        if (card.extra <= room) room -= card.extra
        else next.add(card.id)
      }
      setCollapsed(previous => previous.size === next.size && [...next].every(id => previous.has(id)) ? previous : next)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(dock)
    for (const card of cards) {
      observer.observe(card.querySelector(':scope > header')!)
      observer.observe(card.querySelector(':scope > .g2-panelbody')!)
    }
    if (tabs) observer.observe(tabs)
    return () => observer.disconnect()
  })
  return <aside ref={root} className={`g2-dock ${side}`} aria-label={side === 'left' ? 'Charts' : 'Tables'} style={style}>
    {children(collapsed)}
  </aside>
}
