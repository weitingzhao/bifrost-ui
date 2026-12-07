# The lines' ledgers

Public entry: `@bifrost/ui/city/linesledger`. Ledger line, 2026-12-02.

`LinesLedger({lines, selected, onSelect, detail, errors?, evidenceHref?, lineHref?})` draws every line's ledger on one page: a
LedgerGrid row per line (its goal, its open items counted by the state the platform computed and how many are done,
the thread's lamp and reason (or, from an older platform, the last ledger write), the last evidence, times on the operator's clock); open a line and
its goals, the thread's last commit, mail read and ledger write, standards (with version and the reading now, when the
platform computes one), open items (state, the reason with any wait, the evidence), items handed out and in, items
decided not to do (with when to look again), the latest done items and changed references stand under the table. Shares are only the platform's own counts (an item's x/y commits on PROD, a goal's, a line's and all lines' rollup), an item's drawn as a bar. A rollup's main number is `items_delivered` of `items_total` with `percent_delivered` ("N of M delivered · X%"), and that share is its bar: delivery only, apart from verification; its commits on PROD are said in words only, so a row's words and bar give one number, and `percent_done` (which mixes in verification) is neither said nor drawn. All lines' rollup (`lines.rollup`) stands above the table as the page's one overall share. The view computes no share of its own; with no `items_total` (an older platform) nothing about delivery is said, and with no `percent_delivered` (items not read yet) the counts are said and no bar is drawn. An item the platform could
not measure (`unknown`) is said as "unmeasured", with the platform's reason. On a phone the rows are cards.

- `lineHref(line)` (0.119.0, 10-cockpit/I38: Ledgers is the plan's landing page): an in-app address of the line's own
  page in the host (Console: its delivery page). Given, the line's name links there and a small "Items here" button
  under it still opens the line's ledger on this page, so nothing it showed before is lost. Absent: the name opens here.
- `lines` is `GET /api/v1/agentrt/ledger/lines` (engine: `/engine/v1/agents?read=ledger-lines`); `detail` is
  `GET /api/v1/agentrt/ledger/lines/{selected}` (`read=ledger-line&line=`). The host keeps both reads and the
  selection; a failed read goes in `errors`, said above the table, never as an empty ledger.
- `done`, `decided`, `handed_out`, `handed_in`, `liveness` and a standard's `reading` came with the platform's second
  step; each is optional here, so an older platform still draws. The thread's lamp is the platform's word; its name
  takes a colour only when the lamp is not ok.

- `northStar` is `GET /api/v1/agentrt/ledger/north-star` (ISSUE-126), drawn above the lines: the goal, then each rung in
  order with the platform's state and its linked items' rollup as a bar; only `next` is open. A rung is reached only
  by the audit's conclusion. Absent (an older platform): nothing is drawn; `northStarError` is said in its place.
