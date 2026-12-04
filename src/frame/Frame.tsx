/**
 * Parts of an app frame that gives the room to the content (LANE-UILOOK): a floating glass sidebar of live
 * things, panes whose actions sit in a floating toolbar, and a phone dock with the viewer's own shortcuts.
 * They draw and report; which things are listed, how panes are split and where choices are kept belong to the
 * app. Styles: `@bifrost/ui/styles/frame`. Buttons passed as pane actions are the shared `Button`.
 */
import * as React from 'react'
import { ChevronDown, Plus, Search } from 'lucide-react'
import { DOCK_MAX, editShortcuts, type Shortcuts } from './shortcuts'

/** A lamp, or `run` for something in motion. The meaning of the lamp colours is the system's. */
export type FrameTone = 'ok' | 'warn' | 'fail' | 'unknown' | 'run'
export type FaceHue = 'blue' | 'violet' | 'teal' | 'neutral'

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>

function Dot({ tone }: { tone: FrameTone }) {
  return <span aria-hidden data-frame="dot" data-tone={tone} />
}

function Count({ value, tone }: { value: React.ReactNode; tone?: FrameTone }) {
  return (
    <span data-frame="count" data-tone={tone ?? 'warn'}>
      {value}
    </span>
  )
}

export interface RoundButtonProps extends Omit<ButtonProps, 'aria-label'> {
  /** Required: what pressing it does. Also the hover text. */
  label: string
  badge?: React.ReactNode
  badgeTone?: FrameTone
  /** A lamp without a number. */
  tone?: FrameTone
}

export const RoundButton = React.forwardRef<HTMLButtonElement, RoundButtonProps>(
  ({ label, badge, badgeTone, tone, children, ...props }, ref) => (
    <button ref={ref} type="button" data-frame="round" aria-label={label} title={label} {...props}>
      {children}
      {badge != null ? <Count value={badge} tone={badgeTone ?? 'fail'} /> : null}
      {tone ? <Dot tone={tone} /> : null}
    </button>
  ),
)
RoundButton.displayName = 'RoundButton'

export interface StatusRow {
  key: string
  label: React.ReactNode
  /** The system's own status word, shown as given. */
  word: React.ReactNode
  tone: FrameTone
  /** The sentence behind the word; shown on hover. */
  title?: string
  /** Without it the row only reads. */
  onSelect?: () => void
}

export interface StatusListProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title: string
  rows: readonly StatusRow[]
  /** What the reader must know about the read itself: still reading, not read and why, or older than it should be. */
  note?: React.ReactNode
}

/** Named things and how each one is, as small menu rows. */
export function StatusList({ title, rows, note, ...props }: StatusListProps) {
  return (
    <section data-frame="status-list" data-glide-box="" aria-label={title} {...props}>
      <h4>{title}</h4>
      {note != null ? <p data-frame-part="note">{note}</p> : null}
      {rows.length ? (
        <ul>
          {rows.map(({ key, label, word, tone, title: why, onSelect }) => {
            const inner = <><Dot tone={tone} /><span data-frame-part="text">{label}</span><small>{word}</small></>
            return (
              <li key={key}>
                {onSelect
                  ? <button type="button" data-frame="status" data-tone={tone} data-glide="" title={why} onClick={onSelect}>{inner}</button>
                  : <div data-frame="status" data-tone={tone} title={why}>{inner}</div>}
              </li>
            )
          })}
        </ul>
      ) : null}
    </section>
  )
}

/** Several small controls in one capsule of glass. */
export function ButtonCluster({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-frame="cluster" role="group" {...props}>
      {children}
    </div>
  )
}

export interface ScopeButtonProps extends ButtonProps {
  label: React.ReactNode
  count?: React.ReactNode
  countTone?: FrameTone
}

/** Where you are; pressing it asks for the menu. Large in a sidebar head, a capsule in a dock or toolbar. */
export const ScopeButton = React.forwardRef<HTMLButtonElement, ScopeButtonProps>(
  ({ label, count, countTone, ...props }, ref) => (
    <button ref={ref} type="button" data-frame="scope" aria-haspopup="true" {...props}>
      <span data-frame-part="label">{label}</span>
      {count != null ? <Count value={count} tone={countTone} /> : null}
      <ChevronDown aria-hidden />
    </button>
  ),
)
ScopeButton.displayName = 'ScopeButton'

export interface FrameSidebarProps extends React.HTMLAttributes<HTMLElement> {
  side?: 'left' | 'right'
  width?: number
  header: React.ReactNode
  /** Leave out for a sidebar without a search capsule. */
  onSearch?: () => void
  searchLabel?: string
  searchHint?: string
  footer?: React.ReactNode
}

/** A slab of glass floating on the same ground as the page; its middle scrolls. */
export const FrameSidebar = React.forwardRef<HTMLElement, FrameSidebarProps>(
  ({ side = 'left', width, header, onSearch, searchLabel = 'Search', searchHint, footer, children, style, ...props }, ref) => (
    <aside ref={ref} data-frame="sidebar" data-side={side} style={{ width, ...style }} {...props}>
      <header data-frame-part="head">{header}</header>
      {onSearch ? (
        <button type="button" data-frame-part="find" onClick={onSearch}>
          <Search aria-hidden />
          <span>{searchLabel}</span>
          {searchHint ? <kbd>{searchHint}</kbd> : null}
        </button>
      ) : null}
      <div data-frame-part="scroll" data-glide-box="">{children}</div>
      {footer ? <footer data-frame-part="foot">{footer}</footer> : null}
    </aside>
  ),
)
FrameSidebar.displayName = 'FrameSidebar'

export interface FrameSectionProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  title: string
  count?: number
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The section's own control, at the end of its title; for example a ⋯ button that opens a menu. */
  action?: React.ReactNode
}

export const FrameSection = React.forwardRef<HTMLElement, FrameSectionProps>(
  ({ title, count, open, onOpenChange, action, children, ...props }, ref) => {
    const id = React.useId()
    return (
      <section ref={ref} data-frame="section" data-open={open} {...props}>
        <div data-frame-part="title">
          <button type="button" aria-expanded={open} aria-controls={id} onClick={() => onOpenChange(!open)}>
            <span data-frame-part="label">{title}</span>
            <ChevronDown aria-hidden />
            {count != null ? <i>{count}</i> : null}
          </button>
          {action ? <span data-frame-part="action">{action}</span> : null}
        </div>
        <div id={id} data-frame-part="rows" hidden={!open}>
          {children}
        </div>
      </section>
    )
  },
)
FrameSection.displayName = 'FrameSection'

export interface LiveRowProps extends Omit<ButtonProps, 'title'> {
  title: React.ReactNode
  sub?: React.ReactNode
  /** A short time or reading at the end. */
  trailing?: React.ReactNode
  trailingTone?: FrameTone
  tone?: FrameTone
  /** Initials: a row for someone gets a face; any other row gets only its state dot. */
  face?: string
  faceHue?: FaceHue
  /** A drawn face in place of initials, e.g. AgentTile; it carries the row's state itself, so no dot is added. */
  avatar?: React.ReactNode
  /** A small gauge at the row's end, e.g. SignalBars. Inside `data-frame="row-box"` it gives way to the box's own control. */
  meter?: React.ReactNode
  selected?: boolean
}

/** One live thing, or one page. No symbol per kind: the section title and the second line say what it is. */
export const LiveRow = React.forwardRef<HTMLButtonElement, LiveRowProps>(
  ({ title, sub, trailing, trailingTone, tone, face, faceHue = 'neutral', avatar, meter, selected, ...props }, ref) => (
    <button ref={ref} type="button" data-frame="row" data-glide="" data-plain={sub ? undefined : ''} aria-current={selected ? 'true' : undefined} {...props}>
      {avatar != null ? (
        <span data-frame-part="avatar">{avatar}</span>
      ) : face ? (
        <span data-frame="face" data-hue={faceHue}>
          {face}
          {tone ? <Dot tone={tone} /> : null}
        </span>
      ) : (
        <span data-frame-part="lead">{tone ? <Dot tone={tone} /> : null}</span>
      )}
      <span data-frame-part="text">
        <b>{title}</b>
        {sub ? <small>{sub}</small> : null}
      </span>
      {trailing != null ? (
        <span data-frame-part="trailing" data-tone={trailingTone}>
          {trailing}
        </span>
      ) : null}
      {meter != null ? <span data-frame-part="meter">{meter}</span> : null}
    </button>
  ),
)
LiveRow.displayName = 'LiveRow'

export interface FramePaneProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** Shown in the toolbar once the page's own heading has scrolled away. */
  title: string
  leading?: React.ReactNode
  /** The page's actions. Two or more float at the foot of a narrow pane. */
  actions?: React.ReactNode
  /** The frame's own controls for this pane: open beside, swap, close. */
  controls?: React.ReactNode
  /** One of several panes side by side. */
  split?: boolean
  focused?: boolean
  /** Handlers and attributes of the toolbar, for an app that lets panes be dragged by it. */
  toolbarProps?: React.HTMLAttributes<HTMLElement>
}

export const FramePane = React.forwardRef<HTMLElement, FramePaneProps>(
  ({ title, leading, actions, controls, split, focused, toolbarProps, children, ...props }, ref) => {
    const [scrolled, setScrolled] = React.useState(false)
    return (
      <section
        ref={ref}
        data-frame="pane"
        data-split={split ? '' : undefined}
        data-focused={focused ? '' : undefined}
        data-scrolled={scrolled ? '' : undefined}
        aria-label={title}
        {...props}
      >
        <header {...toolbarProps} data-frame-part="toolbar">
          {leading}
          <span data-frame-part="label" aria-hidden>
            {title}
          </span>
          {actions ? <div data-frame-part="actions">{actions}</div> : null}
          {controls}
        </header>
        <div data-frame-part="body" onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 34)}>
          {children}
        </div>
      </section>
    )
  },
)
FramePane.displayName = 'FramePane'

export interface ShortcutItem {
  key: string
  label: string
  icon: React.ReactNode
  badge?: React.ReactNode
  /** With a badge, the badge's colour (red when absent); without one, a dot on the icon. */
  tone?: FrameTone
  onSelect: () => void
}

function Shortcut({ item, kind }: { item: ShortcutItem; kind: 'slot' | 'tile' }) {
  return (
    <button type="button" data-frame={kind} onClick={item.onSelect}>
      <span data-frame-part="icon">
        {item.icon}
        {item.badge != null ? <Count value={item.badge} tone={item.tone ?? 'fail'} />
          : item.tone ? <Dot tone={item.tone} /> : null}
      </span>
      <small>{item.label}</small>
    </button>
  )
}

export interface PhoneDockProps extends React.HTMLAttributes<HTMLElement> {
  /** Usually a ScopeButton. */
  scope: React.ReactNode
  /** The first `DOCK_MAX` are shown. */
  items: ShortcutItem[]
  onMore: () => void
  moreOpen?: boolean
  moreLabel?: string
  /** While the reader scrolls down: only the scope and + stay. `useDockStepAside` can drive it. */
  collapsed?: boolean
}

/** The phone's only navigation: where you are, a few shortcuts of your own, and + for the rest. */
export const PhoneDock = React.forwardRef<HTMLElement, PhoneDockProps>(
  ({ scope, items, onMore, moreOpen, moreLabel = 'Shortcuts', collapsed, ...props }, ref) => (
    <nav ref={ref} data-frame="dock" data-collapsed={collapsed ? '' : undefined} aria-label="Main" {...props}>
      <span data-frame-part="where">{scope}</span>
      {items.length ? (
        <span data-frame-part="slots">
          {items.slice(0, DOCK_MAX).map((item) => (
            <Shortcut key={item.key} item={item} kind="slot" />
          ))}
        </span>
      ) : null}
      <RoundButton label={moreLabel} aria-haspopup="true" aria-expanded={moreOpen ?? false} onClick={onMore}>
        <Plus aria-hidden />
      </RoundButton>
    </nav>
  ),
)
PhoneDock.displayName = 'PhoneDock'

/** What is behind +, four to a row; put it in a sheet or popover. */
export function ShortcutGrid({ items, footer }: { items: ShortcutItem[]; footer?: React.ReactNode }) {
  return (
    <div data-frame="grid">
      <div data-frame-part="tiles">
        {items.map((item) => (
          <Shortcut key={item.key} item={item} kind="tile" />
        ))}
      </div>
      {footer}
    </div>
  )
}

export interface ShortcutEditorProps {
  value: Shortcuts
  onChange: (next: Shortcuts) => void
  describe: (key: string) => { label: string; from?: string }
  /** What can be added, by group; keys already placed are left out. */
  available: { title: string; keys: string[] }[]
  max?: number
}

/** The one place where shortcuts are added, moved and removed; every change is a button. */
export function ShortcutEditor({ value, onChange, describe, available, max = DOCK_MAX }: ShortcutEditorProps) {
  const placed = new Set([...value.dock, ...value.behind])
  const full = value.dock.length >= max
  const row = (key: string, knob: 'add' | 'remove', onKnob: () => void, knobLabel: string, end?: React.ReactNode) => {
    const { label, from } = describe(key)
    return (
      <li key={key}>
        <button type="button" data-frame-part="knob" data-knob={knob} aria-label={`${knobLabel} ${label}`} onClick={onKnob} />
        <span data-frame-part="text">
          {label}
          {from ? <small>{from}</small> : null}
        </span>
        {end}
      </li>
    )
  }
  const group = (title: string, rows: React.ReactNode[]) => (
    <div key={title}>
      <h3>{title}</h3>
      <ul>{rows.length ? rows : <li data-frame-part="empty">Nothing here</li>}</ul>
    </div>
  )
  return (
    <div data-frame="editor">
      {group(
        `In the dock · ${value.dock.length} of ${max}`,
        value.dock.map((key, i) =>
          row(
            key,
            'remove',
            () => onChange(editShortcuts(value, { type: 'undock', key }, max)),
            'Take out of the dock:',
            <button
              type="button"
              data-frame-part="move"
              disabled={i === 0}
              aria-label={`Move earlier: ${describe(key).label}`}
              onClick={() => onChange(editShortcuts(value, { type: 'earlier', key }, max))}
            >
              ↑
            </button>,
          ),
        ),
      )}
      {group(
        full ? 'Behind + · dock is full' : 'Behind +',
        value.behind.map((key) =>
          row(
            key,
            'remove',
            () => onChange(editShortcuts(value, { type: 'remove', key }, max)),
            'Remove',
            <button
              type="button"
              data-frame-part="move"
              disabled={full}
              onClick={() => onChange(editShortcuts(value, { type: 'dock', key }, max))}
            >
              To dock
            </button>,
          ),
        ),
      )}
      {available.map(({ title, keys }) => {
        const left = keys.filter((key) => !placed.has(key))
        return left.length
          ? group(
              title,
              left.map((key) => row(key, 'add', () => onChange(editShortcuts(value, { type: 'add', key }, max)), 'Add')),
            )
          : null
      })}
    </div>
  )
}
