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

The Console is a set of widgets (ui-chief m_01M97H0RM4, 12-06). A widget is one block of the registry; a summary is
a preset: its default widgets, and a head that sums them. A reader reads the summary and the widgets' faces, and
opens a widget's detail when they need it.

**Sizes.** s: one number, one sentence. m: the number, the sentence, up to 3 exceptions. wide (half a row): the
exceptions beside the number. hero (a full row): number, key, grouped table. clear: a 0 with nothing to say folds into
the All-clear row.

**Every card, the same parts in the same places.**

1. Head: name, what it counts, when it was read, and `detail ›` top right. Only one link opens the detail.
2. The card's own controls under the head. A control that changes one widget sits in that widget, never in the page
   head.
3. The big number and its unit. The number takes its state's ink only for you, idle, waiting and done; doing and
   todo stay text ink, because blue words read as "tap me" (`--primary`).
4. The key beside the number: dot, word, count for each state present, before any row.
5. The body: a grouped table, exceptions, or one small chart.
6. Foot: what the words mean, folded.

**Six states.** A business maps its own states onto these; no other hue carries a state.

| State | Name | Dark | Light (mark / ink) | Means |
|---|---|---|---|---|
| you | `--state-you` | `#ff6b61` | `#d92e24` / `#b3221a` | Wants someone: on you, short, overdue |
| idle | `--state-idle` | `#e5b13a` | `#b88a00` / `#855000` | Nobody moving, stalled |
| waiting | `--state-waiting` | `#e26fd0` | `#b23fc0` / `#8a2a96` | Waiting on others |
| doing | `--state-doing` | `#4da3ff` | `#2f80ed` | Being done, due now |
| todo | `--state-todo` | `#6b7280` | `#6b7280` | Not started, in the queue |
| done | `--state-done` | `#3dd07a` | `#188f4d` / `#0f6a37` | Done, passed, on PROD |

- A state is never colour alone: green and yellow sit at the colour-vision floor (protan ΔE 6.7 dark, 5.8 light),
  so the key and every group head carry the word.
- Not read is a dashed gray with its reason, never the todo dot.
- Waiting pink sits 10.5 from `--chart-2`: a chart next to state dots starts its series at 1 and 3.

**Lists.** Rows sit in groups by state: you first, then doing, waiting, idle, todo; done last and folded. A group
head is its dot, word and count; at most 3 rows a group, the rest under `+N more`. A list sorted by something else
still draws each row's dot.

**Summary head.** What kind of page and whose; then the strip: each default widget's name and its number in its
state's ink, a click scrolls to the card. On a phone the strip takes two rows at most; past that it ends in `+N`.
A widget in the line's own words (a note) is neutral in the strip and drawn as `AgentNote`.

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
