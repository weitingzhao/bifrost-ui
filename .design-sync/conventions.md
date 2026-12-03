# Designing with @bifrost/ui

`@bifrost/ui` is the shared UI base of **Bifrost** — a US-equity **options trading and
research** platform. Two consoles are built on it: **Trade** (positions, ledger,
option discovery, research) and **Ops** (clusters, pipelines, market-data health).
Both are operator tools: dense, read-heavy screens where the reader is scanning
numbers and states, not browsing.

Design accordingly. The house style is **quiet chrome, loud data**.

## 1. Two themes, one violet accent — lime is a ticker

**Dark is the default, and there is a light theme.** `bifrost-ui.css` declares the
core palette on `:root` **and** `.dark` — near-black ground (`--background: #0a0c0f`),
near-white ink (`--foreground: #e4e9ef`). The consoles switch to light with
`data-theme="light"` on `<html>`; the package ships the light values of the semantic
tokens below, and the light grey-paper ground and surfaces come from the consuming
app's ramp (the core palette in this package has no light set). The semantic tokens
are also shipped alone as `@bifrost/ui/styles/semantic`, which is how the Trade
console takes them.

Consequences when you compose a screen:

- Give the page a ground. `styles.css` paints `body` with `--background`, so a
  full-page design is correct by default; **a panel you draw yourself must set
  its own** — `bg-card` for a raised surface, `bg-background` for the page ground,
  `bg-sidebar` for navigation chrome.
- Never place `text-foreground` on an unpainted container. It is near-white.
- Write colour through the tokens, never a hex: a hex does not flip with the theme.

**The accent is violet, `--sk-accent`.** Spend it on the one active thing per view —
the selected route, the primary action, a focus ring — and nothing else. `--primary`
keeps a lime package default for component compatibility: the Trade console maps it to
`--sk-accent`, the Ops console keeps the default. Do not read `--primary` as the house
accent.

**Lime is `--sk-ticker`: a symbol's identity, never emphasis.** Each financial entity
has one ink, the same everywhere; the three direction tokens colour signed numbers
only (a lamp or a tag never takes them).

| Token | Means | Dark | Light |
|---|---|---|---|
| `--sk-accent` | emphasis — the one active thing | `#a78bfa` | `#6d28d9` |
| `--sk-ticker` | a symbol / stock | `#a3e635` | `#3f6212` |
| `--sk-contract` | an option contract, whole | `#7dd3fc` | `#075985` |
| `--sk-trade` | a trade (the #NNN token) | `#c084fc` | `#6b21a8` |
| `--color-profit` | gain / up, signed | `#4ade80` | `#15803d` |
| `--color-loss` | loss / down, signed | `#f87171` | `#b91c1c` |
| `--color-unrealized` | unrealized — the whole column, either sign | `#fb923c` | `#9a3412` |

## 2. Surfaces are materials, not boxes

Since 0.5.0 the package draws surfaces the way macOS does: **fills, not frames.**
The tokens live in `@bifrost/ui/styles/materials` (included in `bifrost-ui.css`).

| Role | Looks like | Use |
|---|---|---|
| Group | no border, ink 4% fill, radius 12, no shadow | `.panel-elevated`, or `background: var(--card-fill); border-radius: var(--card-radius)` |
| Tag | no border, 15% of its own ink, full capsule | `DenseTag` (automatic) |
| Secondary control | no border, ink 8% fill (13% hover), radius 8 | `Button variant="outline" \| "secondary"` (automatic) |
| Field | no border, ink 7% fill, 3px accent glow on focus | `Input`, `NumberField` (automatic) |
| Floating layer | glass (0.9.0): tinted base at 46–62%, blur + saturate, gradient rim, inner lens highlight | popovers, tooltips, menus, sheets, the floating sidebar, `InspectorPanel`, `TokenSearchField`, `UndoToast` (automatic) |
| Primary action | tinted glass: accent at 84% with an inner highlight and a drop | `Button` default variant (automatic) |

- **Do not draw a neutral solid frame** (`border border-border rounded-*`) around a
  group. A border in a state colour (warning, destructive) is a reading and stays.
- **A table brings its own frame.** `DenseDataTable` sits in the group material.
  It has two looks:
  - **Default**: rules are `--table-rule` (ink 6%), the uppercase header row is sticky
    glass. `stickyHeader={false}` lets the header scroll away.
  - **The list grammar (0.10.0)** — `DenseDataTable variant="list"`, or any table under
    an ancestor carrying the `data-sr-list` attribute: the head has no fill, sentence
    case, one ink 8% hairline, and turns glass only while it is stuck over rows; rows
    have no rules and a 3% ink zebra; hover (ink 7%) and selection (accent 18%) are
    6px-inset capsules. Mark the open row with `DenseTableRow selected`, and paint a
    row's own state (a breach, a total) with `DenseTableRow rowTint="<colour>"` —
    e.g. `color-mix(in srgb, var(--color-loss) 14%, transparent)`. A heat cell keeps
    its own background under the capsule.
- **Which look to draw.** The **Trade** console opens the list grammar on its whole
  page body, so every Trade table and list is drawn in it. The **Ops** console does
  not: Ops tables keep the default look. Never put `data-sr-list` on an Ops screen.
- **Dialogs are sheets.** `DialogContent presentation="sheet"` drops from under the
  top bar and **Enter runs the footer's rightmost button**; `ConfirmDialog` is a
  sheet by default. `presentation="centered"` is for a command palette, not a
  confirmation.
- **A sheet's material follows what it is for (0.11.0).** `DialogContent size="sm"`
  (480) is for viewing: float glass. `size="md"` (600, an edit form) and `size="lg"`
  (920, a new object with a preview) are **opaque** — dense fields never sit on blur.
  Every built-in close is the round one, and every sheet wears `--glass-drop`.
- **Glass needs something behind it.** A glass layer over an empty ground reads as
  a flat grey slab; over the page's rows it reads as a material. Float it over the
  content it belongs to — never set it on a white or unpainted container.
- **Motion is short and paired**: `--mo-fast` 150ms, `--mo-pop` 160ms, `--mo-in`
  240ms, `--mo-out` 180ms, curves `--mo-ease-out` / `-in` / `-spring`; the sidebar
  and the inspector open on `--mo-spring-open` (380ms). Buttons press by
  brightening (`filter: var(--press)`), not by shrinking. Everything stops under
  `prefers-reduced-motion`.
- **Floats can grow out of what opened them.** `PopoverContent`, `ContextMenuContent`
  and `DialogContent` take `morphFrom`: the trigger's ref (grow out of the control),
  `"arrow"` on a Popover with `arrow` (out of the arrow's tip), `"pointer"` on a
  ContextMenu (out of the cursor). Closing goes back in over 200ms. Without
  `morphFrom` they fade, as before.
- **Display hooks**: on `<html>`, `data-contrast="more"` brings group frames back and
  turns glass rims into a solid ink-18% line; `data-glass="solid"` (or
  `prefers-reduced-transparency`) makes every glass layer opaque with no blur, rim or
  lens. `data-glass-thickness="clear"` thins the glass and may sit on **any**
  ancestor — use it on the one float that sits over a chart.

## 3. Mount two providers at the root

```jsx
<TooltipProvider>
  <SidebarProvider>{yourApp}</SidebarProvider>
</TooltipProvider>
```

- **`TooltipProvider`** is required by anything that shows a tooltip. Notably
  `ShellNavSidebar` in its collapsed icon rail: without it that state **throws**
  (`Tooltip must be used within TooltipProvider`) and renders nothing.
- **`SidebarProvider`** holds the open/collapsed state every `Sidebar*` piece
  reads. Only needed when the design has a sidebar — but then it must wrap the
  page content too, since the content pane sits beside the sidebar inside it.

## 4. Two tiers of component — reach for the Dense UI tier first

| Group | What it is | When |
|---|---|---|
| `data-display` | **Dense UI** — the house primitives (tables, tags, lamps, segments, collapsible groups, view states, KPI boxes, filter bar, number field) | Anything showing data |
| `layout` / `shell` / `branding` | Page frame, section bands, scroll edge, navigation, product mark | Page and app chrome |
| `general` | Stock **shadcn/ui v4** primitives (Button, Input, Dialog, Sheet, Popover, Tooltip, ContextMenu, Collapsible, Sidebar, Separator, Skeleton) | Everything else; compose them the standard shadcn way |

If a Dense UI component covers the job, use it instead of hand-rolling one out of
`general` primitives. `DenseDataTable` over a bare `<table>`; `DenseTag` over a
styled `<span>`; `SegmentControl` over custom pills; `FilterChip` over a hand-styled
toggle; `CalendarGrid` over a hand-built month; `IconActionButton` over a
`Button` with an icon in it; `ViewState` over centred prose; `KpiCard` /
`KpiStrip` over a grid of number boxes; `FilterBar` over a row of controls in a
border; `NumberField` over an `Input` holding a price or a quantity.

The Apple-pattern pieces (0.8.0–0.9.0) each replace a hand-built habit:

- **Select to edit → `InspectorPanel`** (+ `InspectorField` per field). A floating
  glass panel, 320 wide, 8px off the edge. `selection` is `none` / `single` /
  `multi`; `multi` takes a `batchNote` saying which part of the selection the batch
  fields apply to. A live object gets `readOnly={{ reason, exits }}`. There is **no
  Save button** — fields write back as they change and ⌘Z undoes.
- **Search as tokens → `TokenSearchField`.** Typing suggests (`suggest(q)`), ↩ makes
  a token, ⌫ on an empty query drops the last one. The caller decides what tokens
  mean (usually union within a kind, intersection across kinds).
- **Delete without asking → `UndoToast`.** A bottom-centre capsule with Undo (or
  Show, for a new object the filter hides) that closes after 5s and binds ⌘Z while
  up. Prefer it to a `ConfirmDialog` for anything undoable.
- **Toolbar over a scroller → `ScrollEdge`.** No fill and no hairline under the
  toolbar; a 60px fade band appears once the content scrolls under it.
- **Page sections → `SectionBand`.** A band is a header row only: its body is the
  siblings after it up to the next band. Every band folds, open by default, and
  the fold is remembered per page.

The list-grammar pieces (0.10.0):

- **A list of div rows → `DenseList`** + `DenseListHead` + `DenseListRow`. The list
  gives the material (zebra, capsules, hairline under the head); **the page gives the
  columns and the row padding** — put the same grid on the head and every row
  (`style={{ display: 'grid', gridTemplateColumns: '…' }}`) and `px-2 py-1` on each.
  A row takes hover, Tab and Enter/Space only when it has `onClick`; `selected` marks
  the open row, `tint` paints its state.
- **Every close is `IconActionButton variant="close"`** — round 22px, ink 7% fill;
  `size="sm"` (16px) is the remove inside a chip. The ✕ and the label "Close" are the
  defaults; pass `title` to say what closes. Never hand-draw an ✕ button.
- **A sticky bar you build yourself** (a toolbar with `data-sr-toolbar data-sticky`, or
  an edge with `data-sr-edge="fade" | "solid"`) learns whether it is stuck from
  `useStuckMarks(scrollerRef)`, called once on the scrolling element: the bar gets
  `data-stuck="1"` only while content passes under it, and only then draws its band.
  `FilterBar sticky` and list-grammar table heads do this on their own.

The 0.11.0 pieces:

- **A sheet, drawer or inspector head → `PanelHead`**: title · meta · actions · the
  round close in one transparent row over an ink 8% hairline. `layout="stacked"` puts
  the meta on a second line (an inspector, a drawer with a caption via `kicker`).
- **Pick several → `FilterChip`** (on = ink 15% + ink, off = ink 4% + mute, an optional
  mono `count`, `aria-pressed`). Never the accent. A short set that belongs together
  sits in `FilterTray variant="joined"` (flush in one capsule — accounts in scope,
  holding types). **Pick one** stays `SegmentControl`, whose selected segment is ink
  15% with the lens.
- **Pick several, in business groups → `FilterGroup`**: one tray per group, its head a
  tri-state checkbox (all ✓ · some – · none). Clicking the head turns an all-on group
  off and anything else all on. Give it every id that is on; it hands back the next set.
- **Dates → the calendar kit** (§17.9: Monday first, weekdays only, a weekend column
  only when something is on it or it is today; today = accent outline, selected = ink
  9%): `CalendarGrid` (a month or a week; the page draws each day through
  `renderCell` / `renderCorner`; closures come in as `holidays`), `CalendarNav`
  (`‹ title › Today`), `MiniMonth` (pick one day; a status dot per day; weekends faint
  and not selectable), `TimeStrip` (dates along one axis: `marks`, `lanes`, or `bars`).
  The kit holds no data: what a day shows is the page's. `stripDates`,
  `formatDayLabel` (`Fri 11 Sep`), `formatMonthLabel`, `formatWeekLabel` and
  `formatRelativeDays` (`in 7d`) are the shared date words.

The 0.12.0 additions:

- **A narrow rail of conditions → `FilterChip size="sm"`** (20 high, 11px). A
  condition the model does not compute — a narrative one — is `dashed` (ink 30%
  dashed outline, on and off). A condition with no value over the current range is
  `missing`: ink 4% and faint, not clickable; say why in `title`. Never hide it.
- **A row's expansion in a list → `DenseTableDetailRow`** right after its row. In a
  list scope it has no fill, zebra, capsule or hover of its own, does not light with
  its selected parent, and ends on an ink 8% hairline. Pass `indent` (px) so its first
  cell starts at the parent's first text column, past the disclosure. A table nested
  in it (the legs of a trade) never sticks its head and has no zebra.

## 5. Rules the data screens follow

**Numbers line up.** Every numeric column gets `denseTableNumCell`
(right-aligned, monospace, `tabular-nums`). A dense table whose digits do not
line up down the column defeats the point of the table.

**Not knowing is its own state.** An empty result is a fact about the query; a
failed fetch is a fact about the system; they must not render the same.
`ViewState` names seven non-ready kinds — `loading`, `failed`, `stale`, `empty`,
`filtered`, `signedout`, `notwired` — and only `failed` (red) and `stale` (amber)
take a colour. `stale` is a strip over data still shown, never a replacement for
it. Pick the kind that is true and give the reader the action that ends it.

**A KPI's state is its edge, not its ink.** `KpiCard state="warn" | "danger"`
colours the box's border; the reading keeps its own ink (a P&L colour, a lamp).
Labels are sentence case, readings are mono.

**A grey lamp is not a red lamp.** `HealthLamp` normalises every unrecognised
reading (including `none` and `""`) to grey. Never map unknown onto the failure
colour — an unprobed service is not a down service.

**The variant carries the meaning, not the position.** A `DenseTag`'s colour says
what the row's state is; its place in the row says nothing. Same for lamps.

**Labels on icon-only controls.** `IconActionButton` takes both `title` and
`ariaLabel` and neither is optional. An icon on its own names nothing.

## 6. Density is the type scale

The body size is **13px** (`text-dense-body`), not 16. The five-step dense scale —
`text-dense-body` / `-label` / `-meta` / `-caption` / `-micro` — is what page copy,
table cells, column heads and captions use. Reach for `text-sm` / `text-base` only
for page titles and headings. Table cell padding comes from
`--table-cell-py` / `--table-cell-px`; do not hand-tune it per table.

Body copy is **DM Sans**; anything a reader compares digit-by-digit — prices,
Greeks, quantities, contract symbols — is **JetBrains Mono** with `tabular-nums`.
Both load from Google Fonts at runtime.

## 7. The utility vocabulary that ships

Components are styled with Tailwind v4 utilities, and `styles.css` carries a
**compiled** stylesheet, not a Tailwind runtime. It contains every class the
library itself uses, plus a deliberate safelist of ordinary layout utilities
(flex/grid, `gap-*`, `p-*`/`m-*`, `w-*`/`h-*`, `max-w-*`, `rounded-*`, `border*`,
`text-{xs..4xl}`, `font-*`, the semantic colour utilities, `space-{x,y}-*`,
positioning and overflow).

Stay inside that vocabulary, or use inline `style` for anything exotic. An
arbitrary-value class like `w-[37px]` or a rarely-used utility **will not exist**
in the stylesheet and silently does nothing. Semantic colours
(`bg-card`, `text-muted-foreground`, `border-border`, `text-lamp-red`, …) are
always available and are how you should be colouring things anyway. The material
tokens are custom properties, so reach them through inline `style`
(`style={{ background: 'var(--card-fill)' }}`).

## 8. Page frame

`PageShell` gives the route its ground, minimum height and padding
(`default` = `p-4`, `compact` = `px-3 py-2`, `none`). `PageHead` gives it a title,
the page's description behind an ⓘ (`info`), a freshness `stamp`, mono `meta`
counts, `actions` (as `PageHeadAction`) and underlined `tabs`. Filters go in a
`FilterBar` directly under the head, not inside it. Start a screen with those,
then fill the body. (`PageHeader`, with the description on screen, is the older
head and is still used by the Ops console.)

## 9. Phones and tablets — the layout layer (0.15.1)

A screen that must work on a phone or an iPad mounts `LayoutProvider` once, at
the root, inside `TooltipProvider`. It writes `data-w` (compact < 600 · medium <
1024 · expanded < 1440 · wide), `data-h` (short < 900 · tall), `data-input`
(touch · pointer), `data-keys` and `data-dock` on `<html>`; read them in code with
`useLayout()`. Without the provider every component keeps its desktop behaviour.

```tsx
<TooltipProvider>
  <LayoutProvider>
    <App />
  </LayoutProvider>
</TooltipProvider>
```

- **Floats on a phone are bottom sheets.** Under the provider, `DialogContent`,
  `SheetContent`, `PopoverContent` and `ContextMenuContent` land as a sheet on
  compact by themselves. For a sheet of your own use `BottomSheet` (`material="view"`
  glass at half height, `"edit"` opaque at full; `actions`, the rightmost primary).
- **A picked row's detail is a `DetailPane`**: a resident column when it fits
  beside the page (wide, and the content area ≥ its `width` + 760 — 1200 for the
  default 440; a page that lays out around it asks `useDocksAt(width)`), an opaque
  overlay otherwise, a bottom sheet on compact. Its parent is `position: relative`; the pane is the scroller's sibling.
- **Compact navigation is a `TabBar`** (five cells) instead of `ShellNavSidebar`,
  which is not drawn on compact and is an icon rail on medium / expanded.
- **Tables on a phone keep 2–3 columns**: `DenseDataTable compactKeep={[1, 3, 5]}`
  (1-based); a row tap opens its full detail. Matrices keep their sideways scroll.
  An empty first cell (a lamp, a checkbox) joins the first cell with text as the
  sheet's title.
- **Page hooks** (attributes, no classes): `data-sr-hide="compact"` ·
  `data-sr-hide="touch"` (a drag handle or a "drag to reorder" hint, hidden on
  touch) · `data-sr-only="compact"` · `data-sr-stack` (one column on compact; `="medium"` from
  medium down) · `data-sr-grid2` · `data-sr-scroll` (one line that scrolls sideways) ·
  `data-sr-hint="keys"` (a shortcut hint hidden on touch until a key is pressed).
  `SectionBand foldAt={['compact', 'short']}` starts a reference section folded there.
- Hedge, order and other write controls stay off compact unless the page says so.
