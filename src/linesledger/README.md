# The lines' ledgers

Public entry: `@bifrost/ui/city/linesledger`. Ledger line, 2026-12-02.

`LinesLedger({lines, selected, onSelect, detail, errors?, evidenceHref?})` draws every line's ledger on one page: a
LedgerGrid row per line (its goal, its items counted by the state the platform computed, the last evidence and the
last write, times on the operator's clock); open a line and its goals, standards (with version), items (state, the
reason, the evidence) and changed references stand under the table. No percentage anywhere; an item the platform could
not measure (`unknown`) is said as "unmeasured", with the platform's reason. On a phone the rows are cards.

- `lines` is `GET /api/v1/agentrt/ledger/lines` (engine: `/engine/v1/agents?read=ledger-lines`); `detail` is
  `GET /api/v1/agentrt/ledger/lines/{selected}` (`read=ledger-line&line=`). The host keeps both reads and the
  selection; a failed read goes in `errors`, said above the table, never as an empty ledger.
- The fields the administration line adds next (liveness, open/done items, readings on standards, waits, hand-overs,
  decided items) are optional here; the view draws them once they come.
