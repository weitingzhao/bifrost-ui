# What reaches the Owner (administration tickets)

Public entry: `@bifrost/ui/city/administration`. 0.84.9 (Ledger line, 2026-12-02).

`AdministrationTickets({readings, cards, errors?, cardHref?, now?})` draws what the platform's approval records say reached
the Owner today: three counters (law tickets, the six classes, daily cards whose target is 0; the daily counter is fail
while it is not 0), then each daily card, the six by class (merged, and said so, where the platform does not split them
yet), the law tickets (today's and any still waiting), and the cards still open: whose turn and since when. Data only;
how to read it sits behind "?".

- `readings` is `GET /api/v1/readings/approvals` (through the engine: `/engine/v1/agents?read=approval-readings`);
  only `as_of`, `zone`, `six_classes`, `days[0].to_owner` and `open[]` are read. Null draws "Reading…".
- `cards` is `GET /api/v1/approvals?status=all` (through the engine: `read=approvals&status=all`); a card's channel is its
  `track` (`law` or `daily`), its class its maker's `owner_class`. Null leaves the numbers without their cards ("card not
  read"); the page never makes up a card.
- A card made before 2026-11-24 04:28Z carries no class and counts as daily; its row says "classes not declared yet".
- The host keeps the reads, the errors (said above, never as an empty list) and where a card opens (`cardHref`).
