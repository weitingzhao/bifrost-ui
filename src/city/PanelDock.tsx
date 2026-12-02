import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** Keep the first body open and scrollable; fit other bodies around the reserved titles and tabs. */
export function PanelDock({ side, style, collectionKey, children }: {
  side: 'left' | 'right'
  style: CSSProperties
  collectionKey: string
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
        const chrome = header.getBoundingClientRect().height + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)
          + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth)
        const bodyGap = parseFloat(css.rowGap) || 0
        room -= chrome
        return { id: card.dataset.panelId!, chrome, bodyGap,
          extra: body.firstElementChild!.getBoundingClientRect().height + bodyGap }
      })
      const first = measured[0]
      if (first) {
        // Even when the titles alone overflow, retain a readable body and let the dock scroll.
        const height = Math.min(dock.clientHeight, Math.max(first.chrome + first.bodyGap + 32, first.chrome + room))
        dock.style.setProperty('--g2-top-height', `${height}px`)
        room -= Math.min(first.extra, height - first.chrome)
      }
      // The top card never enters the collapsed set. Small remaining bodies still get a chance to fit.
      const next = new Set<string>()
      for (const card of measured.slice(1).sort((a, b) => a.extra - b.extra)) {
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
      observer.observe(card.querySelector(':scope > .g2-panelbody > .g2-panelcontent')!)
    }
    if (tabs) observer.observe(tabs)
    return () => observer.disconnect()
  }, [side, collectionKey])
  return <aside ref={root} className={`g2-dock ${side}`} aria-label={side === 'left' ? 'Charts' : 'Tables'} style={style}>
    {children(collapsed)}
  </aside>
}
