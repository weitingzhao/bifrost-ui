/**
 * PageBody (Console layout rules v0 §4.2): the page's content container. The content is at most 1280px wide and
 * centred; the side padding follows the width the page actually has — 16px under 768, 20px under 1280, 24px from
 * there (a container query on the body itself, so a sidebar's width counts). Below the cap nothing about the content
 * changes: no gaps, no fonts, no backgrounds. A child wider than the body (a table, a chart) is held to the body's
 * width (`min-width: 0`), and scrolls inside its own box when it sets `overflow-x: auto` or uses `data-sr-scroll-x`.
 *
 * It is a `div` by default, because the shell owns `<main>`; pass `as="main"` only where nothing else is the main
 * landmark. The look lives on `data-sr-page-body` in `styles/patterns`.
 */
import type { HTMLAttributes, ReactNode } from 'react'

export interface PageBodyProps extends HTMLAttributes<HTMLElement> {
  children?: ReactNode
  /** `div` (default) inside a shell that has its `<main>`; `main` when the page owns the landmark. */
  as?: 'div' | 'main'
}

export function PageBody({ as = 'div', children, ...rest }: PageBodyProps) {
  const Tag = as
  return (
    <Tag data-sr-page-body="" {...rest}>
      <div data-sr-page-body-inner="">{children}</div>
    </Tag>
  )
}
