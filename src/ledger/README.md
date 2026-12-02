# Ledger reading projections

Opt-in shared rendering; no transport, cache, persistence, health calculation or workflow commands.

Public entry: `@bifrost/ui/city/ledger` (existing city wildcard export; implementation lives in `src/ledger`).

- `LedgerGrid({table, selected, onSelect, scope})` accepts an existing static `Block` table. A dimension supplies its own columns, values, identities and evidence semantics. Source functions are not accepted. Local filtering and 50-row paging only cover supplied rows; the UI discloses counts and does not assert upstream completeness. Sorting uses displayed text (numeric for actual numeric cells), without unit conversion or aggregation. `onSelect` is a local navigation callback; hosts must not attach business actions.
- `LedgerEvidence({snapshot, context})` is the ObservationSnapshot v1 adapter. It reuses the public readingView cell values; source outcome and timestamps are displayed verbatim. Other dimensions retain their own detail adapters rather than being coerced into hardware fields.
- The host owns snapshot, context time and selected identity; keep them above carrier switches. Components never reconstruct or persist a historical snapshot. Missing selected objects remain explicit. Filtering/paging does not clear selection.
- CardView remains the renderer. No changes to CityLedger, communication Ledger or Console HardwareEvidence.

The independent consumer is Platform `console/ledger-preview.html`, served only by an isolated bdev session. Its data comes from the existing `useHardwareObservation` public hook, not a new acquisition path. It consumes the public engine useObservationContext for one fixed snapshot/time and selection shared by both carriers. Incoming reads continue while fixed; resume returns to the newest supplied snapshot without clearing selection. Reload cannot reconstruct the old snapshot. No historical report is offered.

Validation lives in Platform `console/src/domains/foundation/ledger/__tests__/ledger.test.tsx`, reusing the existing explicitly simulated quality fixture. The 5000-row case verifies DOM bounds, not unbounded acquisition or long-term performance. All supplied rows are still held and filtered in memory; server pagination/virtualization should be supplied by the host when needed, never silently assumed.

Ledger is additive in 0.33.0. The example also consumes the engine observation-context API introduced in 0.32.0. Release and deployment status are recorded by the host delivery process; a source version alone does not establish a running deployment.

Consumer compatibility (0.35.1): the focusable, named scroll region owns horizontal overflow; no preview stylesheet is needed to make it a scroll container. Hosts retain table spacing, column minimum widths, wrapping and visible focus styling. Keep parent grid/flex tracks shrinkable (`min-width: 0` / `minmax(0, 1fr)`). Do not suppress the native focus outline without a replacement. Tab reaches the region and native controls; browser keyboard scrolling still needs verification in the final host layout.

For hardware, pass the table returned by `readingView.present(snapshot, context)` unchanged and use that same snapshot and context time for details. Missing values stay unknown; numeric zero is not missing. Measurement strings may include different units: sorting is by displayed values, never a cross-unit measurement ranking. `row.key` identifies selection, and `row.open` must contain the same identity for selectable rows (CardView renders that link). Report consumers use this same LedgerGrid through ObservationReportView, not a second sorting/paging implementation.

0.52.0 (Ledger line, 2026-11-23): the Ledger carries its own look (`ledger.css`, imported by `Ledger.tsx`, scoped under `.ledger-grid`): cell spacing, short columns on one line with the last column wrapping, warn/fail/boundary/info in the engine's status inks, and the picked row marked by weight and a thin left rule. Hosts no longer add table classes of their own. `LedgerGrid` passes its `selected` key into the table Block (engine 0.51.0), so the picked row is `aria-selected` and every row's open button says `aria-pressed`.

0.65.0 (Ledger line, 2026-11-24): `LedgerGrid` takes an optional `detail(key) => Block[] | null`. When a row is selected the Ledger draws those blocks under the table (a sub-table, facts or a note, through CardView), titled with the row's first cell; the host builds them from data it already holds and keeps the selection. Number columns need nothing new: `head: [{ label, num: true }]` right-aligns the column, and number cells sort as numbers.

0.84.0 (Ledger line, 2026-12-02): the controls above the table are one toolbar line: a filter box, the sort column, a Descending toggle, the count ("96 rows", or "50 of 100 rows · 1–50" past one page) and "?", which holds the scope and how sorting works. Previous/Next show only past one page. The controls carry the Ledger's own look (thin rule border, 30 px; 40 px on touch screens). When the grid itself is narrower than 560 px (a container query, so it follows the card, not the window) a table with a header becomes one card per row: the first cell is the card's title, every other cell stands under it with its column's name (CardView now writes the column name into each cell's `data-label`), so a phone no longer scrolls sideways or cuts the third column.

(Ledger line, 2026-12-02): a column may order by something other than its written text. A word object's optional
`sort` (string or number) is what the column orders that cell by, e.g. `{ text: 'Dec 2, 13:12 CST', title: iso, sort: iso }`;
without it a column orders by the text as before (numbers as numbers). The filter still reads the written text. The
ordering lives in `src/ledger/sort.ts` (`ledgerRows`, `sortKey`), tested by `scripts/ledger-sort.test.mjs`. The operator's
clock is `@bifrost/ui/city/clock` (`operatorTime(iso, {seconds?})`: America/Chicago with the zone's abbreviation).
