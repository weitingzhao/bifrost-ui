# Observation model and views

Opt-in entry: `@bifrost/ui/city/observation`. The caller owns acquisition and passes immutable `ObservationSnapshot` values. `content` is the existing CityContent object, not a second object model. `evidence` uses encoded full Place paths; root is the empty string. Evidence distinguishes response receipt from Prometheus evaluation time. Expiry is supplied by the adapter and describes display freshness, never hardware health. Missing time or source stays unknown.

`readingView`, `statusView` and `anomalyLayer` are pure `present(snapshot, context)` projections into the CardView block grammar; they never acquire data or act. Optional `layerPanels` carries data already projected by another contract owner (such as CommunicationSnapshot v1), captured with the snapshot so a pinned view cannot drift. `RuntimeWorld` is the one renderer of these; 0.78.0 removed the separate ObservationSurface, which kept its own pin, selection and clock.

## Signals village

`RuntimeWorld` is the opt-in, single-page presentation of the same snapshot.
It composes `domains`, `ci`, `data` panels from the existing CardView grammar
and hardware from CityContent. No public schema or acquisition interface changes.
Every region is visible without changing tabs; a narrow screen scrolls the same page.
Core facts stay visible. Long explanations are compact signs; evidence opens the
complete source text and timestamps. Selection and pinning share one snapshot.

The buildings reuse City's `districtHall`, `workshop`, drawing kit and palette.
The SVG textures are static: no Phaser instance, canvas, animation frame loop or
GPU context is needed for this overview. A 15-second display clock only updates
freshness labels; caller-owned reads continue independently. No implied people,
activity, geographical positions or network edges are drawn.

Rollback this UI commit with its consumer commit; backend state is unchanged.

## Controlled Signals (0.34.0)

RuntimeWorld accepts either `snapshot` (existing standalone mode) or
`observation` (the exact return value of the public
`useObservationContext` hook), never both. Controlled mode owns no pin,
selection, measurement state or clock. Pin/resume/select/setMetrics buttons
call the host operations. Standalone mode mounts that same public hook once.
A fixed context stops its clock; acquisition is not stopped.

Keep the host hook above route changes and supply the complete composite
ObservationSnapshot, including layerPanels and evidence. Do not give Signals
a hardware-only snapshot and expect its domain/CI/data panels to survive pinning.
A reload or host unmount loses the pin; a timestamp cannot reconstruct it.
Missing selected Paths stay selected and display an explicit notice.

Alert visibility, evidence drawer open state and source-panel ID remain local
presentation state; this API does not promise to restore them across navigation.
Source-panel IDs are not hardware Paths. World navigation must not invent that
mapping. Inputs are immutable snapshots; no backend write is performed.

## Workload yard (0.38.0)

Optional fifth region, rendered only when the host supplies `layerPanels.workloads`
(one panel per namespace, CardView blocks). Hosts that do not supply it keep four
regions; no prop or schema change. The panels are the host's projection of other
lines' public reads (bus states, the evaluation readout); this module draws them
and judges nothing. Rollback: revert this commit; older hosts are unaffected.

## World frame (0.41.0)

`RuntimeWorld` takes an optional `frame` (`RuntimeWorldFrame`: the other places'
`hrefs`, `env`, `identity`). Given, the scene wears the engine's `WorldFrame` in place
of its own BIFROST / SIGNALS kicker and place links: crumbs `Signals › <selected>`,
time chip live or pinned at the shown snapshot's `capturedAt`, the alerts corner from
the snapshot's own alert read (City's rule: firing, severity none left out; not read is
not 0) opening the alert evidence, and row 2 the observation line. Without `frame`
nothing changes. Rollback: drop the prop on the host.

0.46.0: the frame's time chip takes the shared context's `time` (WorldTime, 0.45.0):
live shows the newest time a source gave for its reading, not the snapshot's capture
or render time; pinned shows the snapshot's capture time.

0.48.0: `ObservationPanel.glyph` (optional) names a world glyph the content chose for
the panel's subject; the village draws it on the panel's name plate (brand layer
item 6: the same domain wears the same glyph on every view). The engine still knows
no domains: the host's table says which glyph stands for which domain.

0.52.0: status words (brand layer item 5). A reading's quality on the evidence buttons
and a device's place state are shown as the Ops seven words through the engine's one
table (statusOfQuality, statusOfState); the original words stay in the tooltip, the
small text beside the word and the evidence drawer. ok carries no colour, as in CardView.

0.56.0: brand layer, three items. The body under the frame fades in (150 ms, none when
motion is reduced), as City and Agents. `RuntimeWorldFrame` also takes `back` (the
journey's previous stop) and passes it to WorldFrame's Return slot. The scene's
interface parts (page ground, text, buttons, section numbers, evidence drawer) take
the host's tokens (--background, --foreground, --muted, --border, --card, --ring) and
the engine's mono font; the pixel cards and their ground stay (genre layer).

0.59.1: 390-wide sweep (箭10 2026-11-24, as cockpit/ui-console/sweep-390.md). A device
row's label keeps its word whole and the value wraps beside it, right-aligned: at two
cards a row the label "Memory" was broken into "Memor / y". No page or drawer
overflowed at 390.

0.69.0: the control room, Signals' first screen (ISSUE-9: like a power plant's big screen, not a wall
of cards; 箭10 approved the prototype in cockpit/ui-signals/control-room). `ObservationSnapshot.controlRoom` (optional)
holds `ControlRoomModel`: stages, one `SignalItem` per signal (the source's word as one of the seven, one plain
sentence, the source's own text, evidence), and `SignalTrend`s of real history. `ControlRoom` counts what needs
attention (fail, warn) in the title and what can't be read (unknown) apart; boundary stays quiet; lamps worst first;
the flow shows each stage's lit lamps and how many are quiet; a trend's unread point is a gap, all unread says unknown.
Every lamp opens its evidence. `RuntimeWorld` shows it first when the snapshot has one; "All signals" opens the card
wall (nothing removed), "Overview" comes back. One screen at 1280×800 and 390×844.

0.70.0: the lamp board (ISSUE-9, on the phone screenshot: every module's state should be a red/yellow/green
lamp, one lamp group per module, all groups packed together so the red one is seen at once and names its module).
`SignalItem.lamps` (optional): one lamp per state the module has (a domain's four lights, a CI pipeline's latest run
and reach, a database's ready/backup/archiving, a device's state and alerts). The control room's flow is now the board:
stages as sections, groups in a dense grid, a lit group bordered by its worst word; tapping a group lists its lamps
and evidence. On a phone the board is the list (the annunciator list shows from 700px up). One screen at 1280×800
and 390×844.

0.74.0: the shared context (箭10 2026-11-25; design cockpit/ui-console/shared-context-design.md). `RuntimeWorld`
and `ControlRoom` take `focus` (the opened item's id, null for none) and `onFocus` (every open and close), so the
host keeps the opened lamp group in its address and other places can land on it; without them the room keeps its
own. `RuntimeWorldFrame.note` adds the host's words to the frame's second row (e.g. what the address came with).

0.74.1: on a wide screen a lamp group is one row (name left, lamps right), so the board stays one screen with
STG's live alerts (2026-11-25: 1280×800 overflowed by 120 px). A stage's legend names its lamps only when every
group there has the same lamps (an alert group's lamps are its instances).

0.74.3: the card wall ("All signals") at 390 (World's PROD sweep 2026-11-25): a device reading's value takes its
own line under its label, so "28% 6.8 GB of 24 GB" is never cut at a 168 px card; the evidence footer says
"read <word>" (it is the read's quality, not the thing's state, which the card's first line gives); the layer
checkboxes' labels are 44 px tap targets.

0.74.4: the lamp board on a phone (箭10 2026-11-30, PROD at 390). A stage's `fail` groups come first; the others
keep their order. A CamelCase group name (an alert rule) drops its first word when another group of its stage starts
with it (the vendor's word, e.g. Bifrost, Kube) and at least two words stay, and breaks between words onto a second
line on a phone: `BifrostIBGatewayDisconnected` reads `IBGateway / Disconnected`. Names with separators
(devices, pipelines) keep every word. The full name stays in the title, the aria-label, the drawer and the list.

0.77.0: a signal item may carry `links` (label and address the source names, such as its dashboards); the evidence panel lists them, each opening in a new tab.

0.79.0 (additive): `ObservationSnapshot.flows` is an optional second board (the same `ControlRoomModel`); when the host projects it, RuntimeWorld shows a Readings | Flows switch and draws one board at a time. A stage may be `folded`: drawn closed, its group count on the summary.

0.83.1 (look only): a stage whose groups all share a prefix up to `-` or `/` (bifrost-ci-) drops it from the labels; the capture time reads in America/Chicago (the ISO time stays in its title); the control room's actions never wrap their labels and move under the heading on a phone; the Readings | Flows switch uses the Signals tab's selected tokens (--w-accent) at the height of the buttons beside it; a stage with nothing read says so; on a phone the trend labels take two lines of the same height; a trend's label and value keep a gap.

0.83.2 (look only): a path-like group name (monitoring/node-reboot-required) shows its last segment, the full name in its title and evidence; on a phone a label longer than 11 characters may take two lines instead of one cut short.

0.83.3 (look only): the evidence panel groups reads by source (the path once, then each read's outcome, HTTP status when given, and its times on the operator's clock, ISO in the title).

0.83.4 (look only): in the evidence panel each lamp's name sits on its own line with its word and detail under it; the source's own words are folded when lamps already say them; on a phone every group label is 8px.

0.84.2 (look only): on screens 1100px and wider the control room leaves room on its right while evidence is open, so the panel sits beside the board and trends instead of over them.

A long group label (more than 11 characters, or a CamelCase name of several words) takes two lines at every width, not only on a phone.

0.112.1 (additive; 0.112.0 was also given to StageBars, so this change takes the next number): RuntimeWorld takes `layer` (the layer it opens on when Flows is projected, so an address can land on Flows) and `flowsTools` (the host's own node drawn under the Flows board, e.g. a lookup by event id that lamps cannot hold).

The Readings | Flows switch is the shared SegmentControl and the control room's Pin snapshot / All signals are the shared Button (secondary, ghost); on a phone they are at least 40px tall. The page's own button rule no longer touches shared parts.

0.115.0 (additive): the health overview is Signals' first screen (ISSUE-9: is the system healthy now, how it has been, what is wrong). `HealthOverview` draws, from the same `controlRoom` and `flows` models: a verdict from the items' own words (impaired when any is fail, degraded when any is warn, healthy otherwise; "not read" is counted apart and never changes the verdict), the names of what is down, the alert trend as bars (a point not read is a hatched gap), the items that need attention worst first (tap: the same evidence panel), one card per readings stage plus Flows (tap: that board, scrolled to the stage), and the other trends as cards. The lamp boards and the card wall are unchanged and one tap away; a board's "‹ Health" comes back. `SignalEvidence` is the evidence panel both screens open. An address naming Flows (`layer`) still lands on the Flows board. The look is the Console's (its face, card and border tokens, state colours).

0.115.1 (look only): the health overview's headline uses proportional digits; with the page's tabular digits "11 need a look" read "1 1" at its 32px size.
