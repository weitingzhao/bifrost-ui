# Visual language · the Console look

What the shared look is, in dark and light. The source is the code: `src/styles/ops-look.css` (look and controls),
`src/styles/frame.css` (shell parts), `src/ui/switch.tsx` and `src/ui/select-menu.tsx`. Shell measures and shell
behaviour are in [SHELL-PATTERNS.md](SHELL-PATTERNS.md); the City's own structure rules are in [UI-RULES.md](UI-RULES.md).

Opt-in: an app imports `@bifrost/ui/styles/ops-look`, then `@bifrost/ui/styles/frame`. Every rule needs attributes
only the Console writes, so Trade is not touched. Not synced with a claude.ai design system (`/design-sync` not run).

## Layers

| Layer | Material |
|---|---|
| Ground | One near-black (`#07090e`) or pale (`#eef0f5`) ground with a little ambient light (`--ops-canvas`) |
| Content | Flat fill, at most a faint hairline. No glass under dense data |
| Navigation and floating things | Glass: sidebar, dock, toolbars, menus, popovers, dialogs |

## Colour

| Name | Dark | Light | Means |
|---|---|---|---|
| `--primary` | `#4da3ff` | `#0860ca` | Can be tapped, or is selected. Nothing else |
| `--look-solid` | `#1a6fe0` | `#0a6ce0` | The one filled button on a screen |
| `--color-lamp-green` | `#3dd07a` | `#0f6a37` (words), `#188f4d` (dot) | Fine |
| `--color-lamp-yellow` | `#ffb84d` | `#855000` (words), `#c27400` (dot) | Stalled: nobody moving (waiting on others is pink, see Widgets) |
| `--color-lamp-red` | `#ff6b61` | `#b3221a` (words), `#d92e24` (dot) | Overdue or failed |
| `--color-lamp-gray` | `#8f96a6` | `#555c6d` | Not read, or not connected |
| `--chart-1` / `2` / `3` | `#338ced` `#e24d8b` `#00a888` | `#1f6fd1` `#c93a76` `#00866d` | Series. Never a lamp colour |

- State words and state colours keep their meaning on every page. Identity and category are neutral.
- Six states, one set for every page: the `--state-*` names under Widgets. The lamps are the health of a service; a
  ledger, a list or a widget uses the six.
- A new colour is given in both themes; the library's `--sk-*` names have a light value each.
- Chart order: two lines use 1 and 2; neighbouring segments use 2, 1, 3. That order passes the colour-vision check on
  `#14171e` and on `#ffffff`; 1, 2, 3 side by side does not.
- A grey accent style (`data-ops-style='grayscale'`) exists in both themes.

## Shape

Three shapes only:

| Shape | Where |
|---|---|
| Capsule (half the height) | What presses on its own: buttons, segmented choice, dock, one-line sidebar rows, the search field |
| Fixed radius | Containers: sidebar slab and split pane 22, cards 18, menus and popovers 22, select menu 20, bottom sheet 20 on top, dialog 18 (14 from 1280px) |
| Concentric (outer minus the gap) | What sits inside a container: sidebar and menu rows 14 inside 22 with a gap of 8 |

The current item has a flat pale fill with a lit top edge and a hairline, and no drop shadow. Rows carry no lines
between them from 768px; spacing and one left edge group them. Colour in a list belongs to state, numbers and faces.
Continuous (superellipse) corners are not used: Safari does not draw them.

## Type

Apple devices use the system face (`-apple-system`, SF, PingFang); elsewhere the app's. Monospace is for ids and
values. Fields are 16px below 768px so a phone does not zoom. A touch screen reads from further away: on a tablet
the sidebar's fine desktop sizes are replaced by 15 / 12.5 / 12.

## Buttons

| Level | Look | Use |
|---|---|---|
| Solid | `--look-solid`, white words | The main action, one on a screen |
| Quiet | Grey fill | Another choice, a tool |
| Destructive | Red words on a faint red | Removing or refusing |
| Bare | No fill | Going elsewhere, closing |

Content buttons are flat capsules; glass buttons belong to the shell. Pressed: scale 0.96, a little brighter.
Heights: pane actions 32 (44 below 768px); dialog footer 34, 28 from 1280px; bottom sheet foot 46. Under a finger the
press area is at least 44px.

## Controls

- Selection looks one way: a drop of glass in a segmented choice; it slides, and can be dragged.
- Checkbox and radio are the device's elements redrawn: 16px, 22px round under a finger. Range: a capsule knob that
  swells into a clear drop while held. The elements and their keyboard stay.
- `SearchField` is the search capsule; `NumberField` steps a number and its grip scrubs.
- `Switch` acts at once (42×25, 51×31 under a finger). A choice that is sent later is a checkbox.
- `SelectMenu` for a value among alternatives; two to five choices that should stay visible are a segmented choice.
- A switch that is on uses the accent, not green: green is a state.

## Menus, dialogs, sheets

- Menu rows 30 (select menu 32), 44 under a finger; the current one has a check; groups are split by one hairline;
  a destructive item is last and red; one level of submenu.
- Dialog: a small centred card (440 wide from 640px, 400 from 1280px), closing from the leading corner. Actions at
  the trailing end, with no second fill under them.
- Below 768px a view is a bottom sheet as tall as its content, up to the full detent.
- Prefer undo to a confirmation where the action can be taken back (SHELL-PATTERNS.md).

## Motion

| Thing | Motion |
|---|---|
| Gliding hover (`useGlide`) | 220ms `cubic-bezier(.3,.75,.2,1)`, fades out in 140ms. Mouse and key focus only |
| Segmented drop | 320ms, slight overshoot |
| Shell press | Spring `cubic-bezier(.3,1.5,.45,1)`, 280ms |
| Loading | A shimmering bar, never a number |

A menu a mouse moves over uses the gliding hover: the current item keeps its own mark while the capsule moves. Do not
change an item's weight or width on hover. Only a switcher that goes somewhere on hover moves the current mark.

## Plan and progress

`SegmentBar`, `MetricTile` in a `MetricGrid`, `InfoDot`, `DayBars`, `GoalRows`, `PlanRows` / `PlanRow` /
`PlanChip`, `AgentNote`. Styles come with `@bifrost/ui/styles`; each part lays itself out by the width of its own
box (600px: table rows; 760px: the Changed column; metrics 2 / 4 / 8 across at under 600 / 600 / 1100).

- States take the six colours under Widgets: done green, doing blue, idle yellow, waiting pink, you red, todo gray.
- Not measured is dashed and says so. A measured zero is a plain empty track, and 0 on a day sits on the baseline.
- How a number is counted goes in its `InfoDot`, not on the page.
- `DayBars` with `series` draws one row per count, each on its own scale, over one line of dates.
- A goal's bar is as wide as its share of the plan. Items under no goal get their own row.
- An agent's words sit in `AgentNote`: dashed, signed, three lines until asked for more.

## Widgets

The Console is a set of widgets, after Apple's WidgetKit (Owner 12-06 and 12-07; ui-chief m_01M97H0RM4; final by
ui-design 12-07 from the 8-5 draft and the MCP line's review m_01M99J160F). A widget is one block of the registry. A
summary is a preset: its default widgets and a head that sums them. A reader reads the summary and the widgets' faces,
and opens a widget alone when they need it. One change to the frame, the families, the breakpoints or the colours
changes every widget, because a widget only fills slots.

### Families

A widget is drawn in a **family**: a fixed number of grid cells. One cell is one column by one row of the frame's grid
(rows `--widget-row` 158 px, gap `--widget-gap` 8 px). A card never grows to its content: what does not fit goes under
`+N more`, or to the widget alone. A row that does not fit is dropped whole, never faded or cut through, and the link
reads `+N more` with its count.

| Family | Cells at 6 columns | Holds |
|---|---|---|
| S | 1×1 | name, the big number, one line or a small bar |
| M | 2×1 | the number, with up to 3 exceptions or a small chart beside it |
| L | 3×2 | the number, the key, up to 3 groups of rows |
| XL | 6×2 | a whole table or a whole chart |

A widget declares the families it can be drawn in (`families` in the registry), and gives a view for each. **S is
required**: the lobby and the summary strip read from it. The page picks a family from that list; the engine draws
that one.

### Breakpoints

Set once, in the frame. A widget never writes a breakpoint.

| Width | Columns | S | M | L | XL |
|---|---|---|---|---|---|
| 1100 px and up | 6 | 1×1 | 2×1 | 3×2 | 6×2 |
| 761 to 1099 px | 4 | 1×1 | 2×1 | 4×2 | 4×3 |
| 760 px and down | 2 | 1×1 | 2×1 | 2×3 | 2×4 |

Cards are packed whole. When a row is not full, the cards left in it share the empty columns equally.

At 2 columns the cards stack one under another, so nothing needs to line up. There a card is as tall as its content,
up to its family's height in the table, and never taller (fixture review 12-07: a fixed 2x3 or 2x4 left half of a
phone screen empty).

### Scenes

Every widget answers in five scenes, and all five come from the same assembly (see the contract below).

| Scene | What is drawn |
|---|---|
| Lobby | the page preview: the widget's S |
| Summary strip | one tile kind for every widget: name, number in its state's ink, small bar; a click scrolls to the card |
| Summary card | one of the widget's declared families, as the preset says |
| Alone | `#brief?b=<id>`: XL, or the widget's full page |
| Text | `as=text` and `get_brief`: the same numbers in words |

### The frame

One frame, owned by the cards framework, never by a widget:

- Shape: radius, padding, background, border (shape tokens above).
- Head: name, `?` (what the words mean), what it counts, when it was read, and `detail ›` top right. Only one link opens
  the detail.
- Foot: where the numbers come from.
- States: loading, empty (all clear: a 0 with nothing to say folds into the All-clear row), not read (dashed grey with
  its reason, never the todo dot), error. A card that is not read or in error keeps its columns but takes one row,
  whatever its family: there is nothing to show under the reason.

A widget fills four slots: the big number and its unit, one sentence, a chart, rows. A control that changes one widget
sits under its head, never in the page head.

The big number takes its state's ink only for you, idle, waiting and done; doing and todo stay text ink, because blue
words read as "tap me" (`--primary`). The key sits beside the number: dot, word and count for each state present, before
any row.

### Six states

A business maps its own states onto these; no other hue carries a state.

| State | Name | Dark | Light (mark / ink) | Means |
|---|---|---|---|---|
| you | `--state-you` | `#ff6b61` | `#d92e24` / `#b3221a` | Wants someone: on you, short, overdue |
| idle | `--state-idle` | `#e5b13a` | `#b88a00` / `#855000` | Nobody moving, stalled |
| waiting | `--state-waiting` | `#e26fd0` | `#b23fc0` / `#8a2a96` | Waiting on others |
| doing | `--state-doing` | `#4da3ff` | `#2f80ed` | Being done, due now |
| todo | `--state-todo` | `#6b7280` | `#6b7280` | Not started, in the queue |
| done | `--state-done` | `#3dd07a` | `#188f4d` / `#0f6a37` | Done, passed, on PROD |

- A state is never colour alone: green and yellow sit at the colour-vision floor (protan ΔE 6.7 dark, 5.8 light), so
  the key and every group head carry the word.
- Waiting pink sits 10.5 from `--chart-2`: a chart next to state dots starts its series at 1 and 3.
- A chart or graph that does not show states draws in chart series (`--chart-1`, then 3), never in a state colour: blue
  bars read as "doing", pink commits as "waiting".
- Scope and time sit in the head only. A card does not repeat them in its body or foot.
- Text in a chart is 10 px at the least. At S, a chart that has no room for its labels drops them; the key carries
  the words.

**Lists.** Rows sit in groups by state: you first, then doing, waiting, idle, todo; done last and folded. A group head
is its dot, word and count; at most 3 rows a group, the rest under `+N more`. A list sorted by something else still
draws each row's dot.

**Lobby.** The page that previews every summary (`#brief` with no preset). Each summary is one tile: its S, drawn by
the frame like any S (name, the big number in its state's ink, one sentence or a small bar). Nothing else is a tile.

- Tiles sit in groups by kind of summary: whole, domain, interface, cross, in that order. Inside a group, tiles go by
  state as Lists do: you first, then doing, waiting, idle, todo, done last. Within one state, by name.
- A group head is one line: the group's name at `--frame-title-size` / `--frame-title-weight` in text ink, then the
  count of tiles and, when any is on you, that count with its dot and word (never colour alone). The head is not a
  card and has no fill.
- Spacing: head to its tiles `--widget-gap`; group to group `--widget-group-gap` (24 px). Tiles keep the frame grid.
- A tile is one column at every width: 6 a row from 1100 px, 4 from 761 px, 2 below. Lobby tiles do not share a row's
  empty columns, so one tile in a group stays one column and every group starts at the same left edge.
- A group with nothing in it keeps its head (count 0) and one plain muted line under it saying no summary is of that
  kind yet. No dashed tile, no placeholder card: it takes one line, not a row.
- The ask field sits above the first group, full width, as the search field (capsule). It is not a tile.

**Summary head.** What kind of page and whose; then the strip. On a phone the strip takes two rows at most, then `+N`.
A widget in the line's own words (a note) is neutral in the strip and drawn as `AgentNote`.

### The widget contract

From the MCP line's review (m_01M99J160F). These hold for every widget, and the checks below enforce the first two.

1. **Families are declared.** Each registry block names its `families`, S among them.
2. **No style for one card.** A stylesheet rule never selects a single widget (by its id, its name or a class only it
   wears). A widget that needs something new asks the frame for it, and every widget gets it.
3. **One assembly.** The page and the text face read a widget's sources through one plan and build it with one
   function; a test opens each block both ways and gets the same numbers.
4. **The registry says what the code does.** `reads`, `shows`, `url` and `ask` are generated from the code or tested
   against it; no path is copied by hand.
5. **A widget draws numbers; it does not make them.** Medians, windows, overdue and "measured by" come from the engine
   or the API (ZONE-2, LAW-8), never from a view.
6. **One view per family.** A widget's view for a family is one small function of its assembled data. A page-sized
   function is split along its families.
7. **Every widget opens alone.** `#brief?b=<id>` and `#brief?b=<id>@<family>` open it, built by one address builder;
   the registry's `ask` is that builder's output.

### Arranged by the reader

Per widget first: the reader picks a family from the declared ones, hides a widget or moves it; kept per reader and
preset, and one click resets it. Saved layouts and the reader's own summaries come only after this is measured in use
(the Ops home's saved layouts were retired unread). A theme may change surfaces and contrast, never what a state colour
means.

The reader picks from the four families, nothing in between. The picker names each by its share of the row at the
current width, so the words stay true: from 1100 px whole row, half, third, sixth (XL, L, M, S); from 761 px whole
row, whole row, half, quarter. There is no quarter at 6 columns and no 12-column grid: a quarter there would be one
and a half cells, and a 12-column grid would move every family and breakpoint for one size the 4-column width already
has (decided 12-08 on the request for "whole row, half, quarter"). A family the widget did not declare is not offered.

## The reader's switches

- `prefers-reduced-motion`: the shimmer, the sliding drop, the gliding hover, press scaling and the entrance of
  dialogs, popovers, menus, tooltips and sheets stop.
- `prefers-reduced-transparency`, or `data-glass='solid'`: glass becomes a solid surface.

## What a page owes (not enforced by the library)

- Loading shows bars and no number. A partial read says so and says why; a count not read is a dash, never 0. Read
  and empty is a plain line, not a dashed box.
- Dense data is flat: a table from 768px with right-aligned monospace numbers; two lines a row on a phone, no
  sideways scrolling.
- One number is a number, not a chart. One chart, one vertical axis. A legend from two series.
- A page does not draw its own buttons, switches, menus, cards or radii: it uses the parts.

## Not built

A date or time picker (`CalendarGrid` and `MiniMonth` show dates), popover arrows, general chart components. They are
built when a page needs one. `ModelMark` draws Qwen and DeepSeek as letters, not vendor glyphs.
