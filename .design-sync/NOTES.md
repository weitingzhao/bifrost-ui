# design-sync notes — @bifrost/ui

Repo-specific facts a future sync should not have to rediscover.
Project: **Bifrost Dense UI** → https://claude.ai/design/p/72619b7a-f08a-4b68-9229-c1d9658ff36f

## The CSS problem (the single most important thing here)

- **`dist/` ships no usable CSS.** `src/styles/bifrost-ui.css` is tokens +
  `@theme inline` + shell chrome only. Every component is styled with **Tailwind v4
  utility classes that the consuming app compiles** — nothing in the published
  package emits them. Point `cssEntry` at `src/styles/bifrost-ui.css` and all 89
  components render unstyled, and so does every design the claude.ai/design agent
  ever builds (designs receive only `styles.css`'s `@import` closure).
- The fix lives in this repo: **`.design-sync/tailwind-entry.css`** (committed) is a
  DS-owned Tailwind entry reproducing the half `bifrost-trade-frontend/src/index.css`
  provides *around* the library. It is compiled to
  `.design-sync/.cache/bifrost-ui-tailwind.css` (gitignored) and that is `cfg.cssEntry`.
- **`cfg.buildCmd` runs both steps** — `npm run build` then the Tailwind compile.
  Re-run it before the converter on every re-sync; the compiled CSS is not committed.
- Load-bearing pieces of that entry, in case someone trims it:
  - `* { border-color: var(--border) }` — Tailwind v4 dropped v3's default border
    colour and every shadcn primitive here writes bare `border`. Without it borders
    paint `currentColor`, i.e. near-white.
  - `body { background/color }` — the core palette is dark-only (same values on `:root`
    and `.dark`), so an unpainted body renders `#e4e9ef` text on white. Since 0.4.13 the
    semantic accent / identity / direction tokens also carry a light set under
    `[data-theme='light']`; the cards never set that attribute, so they show dark only.
  - `@custom-variant dark` is **not** the apps' `&:is(.dark *)`. Both consoles ship
    `<html class="dark">` and drop it only for the light theme; cards and designs have
    no `.dark` ancestor, so the app's selector left every `dark:` class off and
    rendered light-theme inks on the dark ground (DenseTag's 700 tones — invisible
    under the 0.5.0 15% capsule). The entry keys `dark:` on "not inside
    `[data-theme='light']`", the same condition the apps reach, same specificity.
  - `@theme inline` must **re-export** `--color-lamp-*`, `--color-surface-elevated`,
    `--color-border-strong`, and (0.5.0) `--color-profit/-loss/-unrealized`:
    `bifrost-ui.css` / `semantic.css` declare them as plain properties, which is not
    enough for Tailwind to emit `bg-lamp-green` / `text-profit` utilities.
  - `@import "tw-animate-css"` + `@import "shadcn/tailwind.css"` supply the
    `data-open` / `data-closed` variants `src/ui/*` is written against.
  - `@source inline(...)` safelist — the layout utilities a *design* needs that the
    library itself never uses. Widen it rather than telling people to use
    arbitrary-value classes, which do not exist in a compiled sheet.
- Those two stylesheets plus the Tailwind CLI are installed into `.ds-sync/` and
  reached from `.design-sync/` through the `node_modules` symlink
  (`ln -sfn ../.ds-sync/node_modules .design-sync/node_modules`) — **recreate it on a
  fresh clone**, it is gitignored.

## Build / environment

- `--entry ./dist/index.js`, `--node-modules ./node_modules` (repo-local; `npm ci` first).
- Playwright: chromium build **1169** is in `~/Library/Caches/ms-playwright`, which pins
  **playwright 1.52.0**. Installing any other release fails with
  `browserType.launch: Executable doesn't exist`.
- Fonts (DM Sans, JetBrains Mono) are served from Google Fonts at runtime, exactly as
  `bifrost-trade-frontend/index.html` does it — hence `[FONT_REMOTE]`, not
  `[FONT_MISSING]`. Nothing to ship in `fonts/`.

## Discovery / grouping

- 111 PascalCase exports at 0.5.0 (89 at 0.4.14), not 23: every shadcn sub-export
  (`Dialog*`, `Sheet*`, `ContextMenu*`, `Sidebar*`, `Popover*`, `Tooltip*`,
  `Collapsible*`) is its own component. They are all
  real public API and are kept — the design agent needs their `.d.ts`.
- `componentSrcMap` pins **every** export to its real source file. That is what puts
  the compound families in `data-display` instead of `general`; the fuzzy finder only
  matched the 21 exports whose file is named after them. **Add an entry whenever a new
  export lands**, or it falls into `general`.
- `src/ui/*` still lands in `general` — the converter treats `ui` as a generic dir name
  and skips it. Left alone deliberately: the alternative (`docsMap` stubs) would replace
  59 per-component synthesized prompts with one shared doc, which is a worse trade than a
  weak group label. Revisit only with real per-family docs.

## Providers

- `cfg.provider = TooltipProvider` (renders no DOM, so it is safe on every card).
- `SidebarProvider` is **not** global — its wrapper div is `flex min-h-svh w-full` and
  would distort every other card. The two sidebar previews compose it themselves. A
  child inside it needs `self-start` or the flex stretch makes the card box full-height.

## Previews

- 34 authored (`.design-sync/previews/`, committed), 86 on the floor card (120 total at 0.10.0). 0.5.0 added
  FilterBar, Input, KpiCard, KpiStrip, NumberField, PageHead, ToolbarClear, ViewState;
  the 0.9.0 sync (2026-10-01) added InspectorPanel, InspectorField, TokenSearchField,
  UndoToast, ScrollEdge, SectionBand.
  Owner scoped authoring to the Dense UI tier; the shadcn tier is the standing offer for
  incremental authoring on any later re-sync.
- **0.10.0 sync (2026-10-04)** added `DenseList` (its preview covers `DenseListHead` /
  `DenseListRow`, which stay on the floor card like the other sub-exports), a
  `ListVariant` cell on `DenseDataTable` and a `Close` cell on `IconActionButton`.
  The list grammar gives the material, **not the row padding**: a `DenseListRow`
  without `px-2 py-1` renders 13px-tight. The columns go in an inline
  `gridTemplateColumns` style, not `grid-cols-[…]` (arbitrary values do not exist in a
  design's compiled sheet). Library-only changes (DenseTable / FilterBar /
  IconActionButton source, patterns.css) do not move source keys — they ride the bundle
  and styles; add a preview cell when a new prop changes the look, or Design never sees it.
- **0.11.0 previews (authored 2026-10-04, not yet synced — the upload is the Owner's
  `/design-sync`)**: new `FilterChip` (Layers · JoinedScope · Draggable; covers
  `FilterTray`), `FilterGroup` (CalendarLayers with the presets · HeadStates),
  `CalendarGrid` (Month · WeekendToday · Week; covers `CalendarNav`), `MiniMonth`
  (Inline · InPopover), `TimeStrip` (Lanes · Ladder · Marks), `PanelHead` (Inline ·
  Stacked), `DialogContent` (ViewSheet `size="sm"` glass · EditSheet `size="md"`
  opaque), and a `SelectedOnGlass` cell on `SegmentControl` (the ink 15% + lens
  selected segment). All new exports are pinned in `componentSrcMap`. The kit's
  date helpers (`stripDates`, `formatDayLabel` …) are lower-case functions and have
  no card. Default changes this release (round built-in close, `--glass-drop` on
  every sheet, the segment) move the hashes of `Dialog*` / `Sheet*` / `ConfirmDialog`
  / `SegmentControl` / `IncludeExcludeToggle` / `InspectorPanel` cards — expected.
- **0.12.0 / 0.13.0 sync (2026-10-06)**: `FilterChip` gained a `MethodRail` cell
  (`size="sm"`, `dashed`, `missing`) and `DenseDataTable` a `ListWithDetail` cell
  (a list row expanded with `DenseTableDetailRow indent={32}` and a nested legs table).
  0.13.0 only removed the `--sk-instance` alias — no card used it. The 0.11.0 note
  above says those previews were "not yet synced"; they were (the remote anchor held
  them at this run's start).
- **0.15.0 sync (2026-10-17, the layout layer)**: five new exports pinned in
  `componentSrcMap` (`BottomSheet`, `DetailPane`, `LayoutProvider`, `SheetGrip` →
  `src/adaptive/`, `TabBar` → `src/shell/`; group `adaptive` / `shell`). Authored:
  `BottomSheet` (PhoneView · PhoneEdit · DeskForm), `DetailPane` (Docked · Overlay),
  `TabBar` (Portfolio · NothingCurrent), `LayoutProvider` (Phone · Laptop, reading
  `useLayout()`); `SheetGrip` stays on the floor card (a part of BottomSheet). The
  constants (`DEFAULT_LAYOUT`, `LAYOUT_EVENT`, `SHEET_DRAG_*`, `LONG_PRESS_*`) are not
  picked up as components — nothing to null.
  - **`styles/layout.css` is outside the `bifrost-ui.css` aggregate**, so
    `tailwind-entry.css` imports it explicitly. Without that line BottomSheet,
    DetailPane, TabBar and the row-detail sheet render as bare boxes in cards and in
    designs. Its `html[data-w|data-h|data-input]` hooks stay inert until a
    `LayoutProvider` writes the attributes.
  - **One `LayoutProvider` per document** (it writes `<html>`). Each adaptive cell pins
    its class with `override={{ w, h, input }}`; the adaptive cards are `cardMode
    single` (BottomSheet 430x860, DetailPane 1500x620, TabBar 430x420) so the
    overview card never mounts two providers that fight over `<html>`.
    `LayoutProvider`'s own two cells do share a page (column card); they only read
    context, so the clash is harmless there.
  - **Fixed / portaled parts need care.** `TabBar` is `position: fixed` to the
    viewport: its cells sit in a 393x380 frame with `transform: translateZ(0)` (an
    inline style, card-only, commented) so the capture shows the whole bar.
    `BottomSheet` portals to `body`, so a compact sheet always spans the card's
    viewport — that is why `DetailPane` has no compact cell (at 1500 it read as a
    stretched desktop sheet) and points at the BottomSheet card instead.
  - `dock` is measured on `main`: the Docked cell wraps the page in a real `<main>`
    and the card viewport is 1500 so `main` clears 1200.
  - This run's anchor diff was first taken against the local `ds-bundle/_ds_sync.json`
    of the 10-06 upload (kept at `.cache/remote-sync.local-2026-10-06.json`) because
    DesignSync needed a fresh `/design-login`; re-fetch the remote anchor before
    `finalize_plan` and re-run the driver if it differs.
- **0.15.1 sync (2026-10-18)**: no new exports to map (`useDocksAt` · `docksAt` ·
  `PAGE_FLOOR` · `ensureKeepRule` · `keepRule` are functions / a constant). Source
  keys did not move although `DetailPane`, `rowDetail`, `SectionBand` and
  `LayoutProvider` changed — 0 changed / 0 new, 133 re-uploaded on bundle + styling.
  The Docked cell now docks by `useDocksAt(440)` (main ≥ 440 + 760 = 1200), which
  the 1500 viewport still clears; checked by eye, as were SectionBand, DenseDataTable,
  LayoutProvider, BottomSheet and TabBar.
  - **Conventions drift found and fixed (Owner OK, same day).** §1's token table
    listed `--color-up` / `--color-down`, removed in 0.4.15 and absent from the
    compiled sheet — the row is gone. §9 said DetailPane docks at "content area ≥
    1200", true only for the default 440 column — it now says `width` + 760 and
    names `useDocksAt`. §9 also gained the row-detail title rule and
    `data-sr-hide="touch"`. The name check has no unverified names left besides
    `App` (sample), `bifrost-ui.css` (file), `prefers-reduced-transparency` (media
    query) and `w-[37px]` (the counter-example). The header-only re-upload was a
    second driver run (rebuild rule): upload `aux` only, render check sampled 10.
  - **`list_projects`' `updatedAt` does not move on file writes** — it stayed at
    05:12Z through two full uploads. It cannot tell you whether another sync ran;
    re-fetch `_ds_sync.json` and compare `auxSha` / `bundleSha12` instead.
- Every authored cell paints its own dark surface (`rounded-lg bg-background p-4
  text-foreground`, or `bg-sidebar` for sidebar pieces). The card chrome the converter
  emits is hard-coded light (`body{background:#fff}` in `lib/emit.mjs`, not forkable),
  so a dark-only DS must bring its own ground per cell.
- Content is real Bifrost domain data — option contracts, Greeks, accounts, stream
  health. Keep it that way; `foo`/`bar` cards get imitated by the design agent.
- `DenseDataTable` is `table-fixed` with `max-w-0` cells: **width classes on `<th>` do
  not work** (tailwind-merge keeps `max-w-0` and the column collapses). Shorten the cell
  content instead — that is why contracts read `NOV21 190C`, not `2026-11-21 190 C`.
- **Previews teach the material (0.5.0).** No hand-drawn neutral frames
  (`border border-border rounded-*`) and no hand-styled `<button>`: a group is
  `.panel-elevated`, a button is the package `Button`. The design agent copies what the
  cards do, so a card drawing the retired frame contradicts `conventions.md` §2.
- No arbitrary-value classes in previews (`w-[36rem]`). Previews are scanned by the
  Tailwind compile, so such a class works in the card — and then silently does nothing
  in a design, which is not scanned.
- `ShellNavSidebar`'s ground is `h-svh`: the sidebar is `fixed h-svh` and, since 0.5.0,
  glass. A shorter fixed-height ground left its foot over the white card chrome.
- Grades live in `.cache/review/<Name>.grade.json` as
  `{"cells": {"<story>": {"verdict": "good", "note": "…"}}}` — the package shape.
- `CollapsibleGroup`'s card variant took the 1a material in 0.5.1 (no hairline); the
  0.5.4 re-sync (2026-09-26) carried it, 0.5.2's toolbar / hero rules, 0.5.3's last
  neutral borders and 0.5.4's band-less subhead rows. Source keys did not move for any
  of them — the look travels in `_ds_bundle.css` / `_ds_bundle.js`, so the driver
  re-uploads every card without re-capturing. Eyeball the changed cards in
  `_screenshots/` before uploading, since no grading step will stop a bad one.
- **Recompile the Tailwind sheet after writing or editing a preview.** Previews are a
  Tailwind `@source`, so a class used only by a new preview (`h-84`, `pr-88`, `w-96`)
  is absent until the compile runs again — the card renders with the class silently
  missing. Order on a re-sync that authors previews: write previews → Tailwind compile
  → driver. (0.9.0 sync: the first capture had every new layout class missing.)
- **Glass cards need a page behind them (0.9.0).** Floats, sheets, the inspector, the
  search field and the toast are translucent; over the card chrome's white they read as
  grey slabs. Their previews draw a dark page of real rows behind them (ConfirmDialog
  included — it is a sheet by default). UndoToast is `fixed`: `cardMode single`, viewport
  900x360. TokenSearchField's `Suggesting` cell types "n" on mount via the native value
  setter so the list shows in a still capture.
- The render check's `errs` flag fires on 31 (0.15.1) unauthored shadcn sub-exports
  (`DialogContent`, `SheetTitle`, `TooltipTrigger`, …): each throws "must be used
  within" on its floor card. Expected, and the driver counts them clean.

## Known render warns (triaged, expected — a warn NOT listed here is new)

- `[FONT_REMOTE]` for DM Sans / JetBrains Mono / the CJK fallback families — by design,
  see Fonts above.
- `tokens: N defined, M referenced (1 missing, below threshold)` — one unresolved
  custom property in the compiled sheet, below the converter's own threshold.
- `[GRID_OVERFLOW] MiniMonth … escape` — the `InPopover` cell's flyout is a fixed-position
  portal. Under `cardMode: column` it sits inside its own dark cell and both cells show
  (checked 2026-10-06); `single` would drop the `Inline` cell. Keep `column`.

## Re-sync risks

- **The compiled stylesheet is not committed.** A re-sync that skips `cfg.buildCmd`
  builds against a stale or absent `.design-sync/.cache/bifrost-ui-tailwind.css`. If
  cards come back unstyled, that is the cause.
- **`tailwind-entry.css` is a copy of app-side setup and will drift.** It was mirrored
  from `bifrost-trade-frontend/src/index.css` at frontend Tailwind 4.3.0 / shadcn 4.8.0 /
  tw-animate-css 1.4.0. When the frontend changes its theme mappings, fonts, or variants,
  this file must follow or the DS renders differently from production. Diff the two on
  any sync that follows a frontend theme change.
- **New exports default to `general`** until `componentSrcMap` gains an entry (above).
- **`.design-sync/node_modules` is a symlink recreated per clone**, not committed.
- Authored previews import from `'@bifrost/ui'` and use real props — an API change in a
  covered component breaks its preview build (it drops to the floor card and the build
  log says `! preview build failed: <Name>`). Check that line on any version bump.
- Interaction-only states (hover, drag, popover flyouts on the collapsed rail) are not
  captured — they need a click. Not a gap in the cards, just outside static capture.
- **Adaptive cards are pinned, not measured.** The layout-layer previews use
  `LayoutProvider override`; nothing in a card exercises the real width / pointer /
  `main` measurement. Its behaviour is pinned by Trade's
  `src/components/dsLayoutKit.test.tsx`, and DetailPane's dock line and window-drag
  frames (HANDOFF Rev .174 C) were measured on Trade's real pages, not captured here.
- **`tailwind-entry.css` now imports `styles/layout.css`** — if layout.css moves or is
  folded into the aggregate, drop the explicit import or the rules land twice.
