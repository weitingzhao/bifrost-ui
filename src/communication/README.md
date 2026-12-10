# Communication contract v1

Public entry: `@bifrost/ui/communication` (package 0.24.0).
This is the first-generation in-process engine API. It adds no server, mailbox, or authority.

Adapters submit `CommunicationFact[]` and `Member[]`; `exchangesOf` and `membersOf`
produce the shared projection. Renderers consume `CommunicationSnapshot` version 1.
`WorkingStudio` receives the snapshot and an ornamental station image URL. It makes
no requests and performs no ACK, acceptance, reply, approval, or completion action.

## Evidence

Every fact has a source-unique `id`, a `communication` correlation ID, a `channel`
(message or event), a `stage`, and evidence (`id`, `source`, ISO timestamp `at`,
optional actor). Producers namespace fact IDs. Event and message correlation IDs
are separate namespaces. Repeated fact IDs are ignored; arrival order does not
imply workflow order. Producers must use the same correlation ID only when the
source explicitly links the records. Labels are descriptions, not state.

Stages are independent: sent, delivered, acknowledged, accepted, replied,
completed, audited. No stage creates another stage. A missing stage means not
observed in the supplied evidence, never rejection, failure, or inactivity.
A reply-like message type alone does not link a reply to an earlier message.

Membership is many-to-many: actor ID plus memberships containing organization,
nullable domain, seat, owner/temporary/human/outside role and optional inviter.
An unresolved actor remains visible with no invented membership. Activity is an
independent source-attributed observation; waiting for a message does not stop
an actor or establish its activity state.

`evidenceThrough` filters retained stage evidence only. Current membership and
activity are not historical reconstructions. Coverage carries loading/error,
last successful read, provenance and truncation. Consumers must retain those
qualifications. Themes and layouts do not modify these semantics.

## Boundaries and reuse

Platform vocabulary and transport remain in Platform adapters. The engine imports
no Platform code. Studio and Ledger render the same snapshot. City consumes the
shared Platform `busFacts` projection for its existing trips; its geometry and
animation remain City-owned. Other systems can supply the same contract without
modifying this package. Trade/Finance/Research adapters are not implemented.

## Spatial view (0.25.0)

Studio now uses an independently mounted Phaser scene, not City geometry. One
physical actor is placed under its first supplied membership; additional seats stay
in the model and are indicated on the actor. Placement expresses organization,
not a physical location measurement. Ledger remains the equivalent record view.

An exchange may carry an optional source-reported `issue` (label + evidence).
No elapsed-time threshold or missing ACK creates an issue. Time filtering removes
issues newer than the cutoff. Platform currently supplies no issue feed; the demo
is explicitly illustrative and must not be treated as that missing integration.

Initial/historical records do not animate. A newly observed delivery on the focused
exchange moves one parcel; other new evidence produces a finite endpoint marker.
No ambient loop claims activity. Reduced-motion preference suppresses movement.
Camera pan, zoom and fit are local viewing actions. UI does not move real members.

## Peer observation modes (0.26.0)

`AgentWorld` occupies its own viewport. Members, relationships, a bounded issue
index and local camera controls are primary; member and exchange evidence open
only on selection. Host-provided `cityHref`, `consoleHref`, `selectedId` and
`onSelected` keep navigation and system identities outside the renderer. Optional
`controls`/`notice` host an explicitly labelled development scenario.

`WorkingStudio` supports `ledgerOnly` for the Console record view (0.125.0: a list of letters and the picked one's evidence
beside it, on the Console's layout v0; it adds no padding of its own). Both consume the
same snapshot and selected exchange ID. The spatial view adds no transport or
mailbox state. City accepts optional `otherLooks` navigation links; no City
geometry, animation, buildings or technology-tree behavior changes.

## Scope and projection (0.40.0)

`CommunicationScope = {channel: 'message'|'event', member: string}` is the scope vocabulary v1, shared with the engine backend's `/engine/v1/communication?channel=&member=&through=` (step 5). `through` and the selected exchange are not scope. `domain` is reserved until a live seat roster read exists. Default, Owner may veto.

`projectCommunication(exchanges, through, scope, requested)` is the one evaluation (time → channel → member → request resolution); both renderers use it and the engine backend imports the same pure function. AgentWorld and WorkingStudio accept optional `scope`/`onScopeChange` (controlled: a user filter is a request to the host) and `onProjection` (read-only notice of the evaluated window, once per change by `projectionKey`). Omitting them keeps the renderers' own filters.

## Domain glyphs (0.56.0)

`AgentWorld` accepts optional `glyphOf(domain) → glyph name` (brand layer item 6). The host passes its one domain → glyph table (the Console's `DOMAIN_GLYPH`); the renderer draws the engine's `Glyph` before each department heading and each membership in the member panel. A department with no domain, or a domain the table has no glyph for, is marked `unknown` (dashed), never given a guessed picture. Omitting `glyphOf` draws nothing (as before). The renderer still knows no domain names.

## Who is talking to whom (0.69.0)

From a first-look review on a phone (箭10 2026-11-24): the view must say who is talking to whom before anything else.
- **A requested letter not in view** is never the headline as an internal id. The caption says why in plain words, with one action:
  - sent after the time looked at → "Jump to this letter's time";
  - hidden by the current filter → "Show all communications";
  - older than the loaded history → "Load earlier history".
- **The scene always draws both parties of a letter**: the selected one, else the requested one, drawn faint with "Not at this time yet". A party the ledger does not name is a dashed "Unknown sender" / "Unknown recipient" seat.
- **Timeline cards lead with the letter**: who → whom and its kind. The delivery stage (Sent, Inbox delivery, ACK) is the small print. The letter's own words are not in the ledger events; showing them needs a platform read of the message summary.
- **Unknown says why**:
  - a seat with no domain in the roster reads "no domain";
  - a domain with no glyph yet reads "no glyph";
  - a member missing from the roster copy reads "Not in the seat roster".

## Letter summaries (0.73.0)

`CommunicationFact.summary` and `Exchange.summary` are optional fields: the sender's own one-line summary of a letter. The platform adds it to `message_posted` events (agentrt events, `body.summary`, at most 140 characters, typed letters only, never backfilled). Where a letter has one, the views say what the letter says:
- the timeline card, under who → whom;
- the caption, quoted;
- the scene's label;
- the panel's heading.
Where it has none, the letter's kind stays (note, ask…). The letter's body is never in the events.

## Tool and mailbox (0.75.0; 0.75.1)

`Member.tool` (the session's tool as the seat roster's `harness` says: `claude`, `codex`…) and `Member.mailbox` (`registered` / `not registered`, the roster's `mailbox`) are optional; the host fills them from the roster. AgentWorld shows the tool beside the role in the directory ("owner · Claude Code") and a "Tool & mailbox" block in the member panel:
- the tool;
- whether the mailbox is registered;
- when the member last read a letter: the latest ACK it gave in the loaded letters;
- "Doorbell listening now: Not recorded by the platform". The doorbell's presence record is the same for every start of one thread, so no time of the last listen exists. Nothing is made up.
A member the roster does not know says "Not known: not in the seat roster"; a roster seat that leaves the field out says "Not known: the seat roster does not say". A person (`human`) shows "None (a person)" as the tool.

## A requested letter out of reach (0.84.3)

When the letter a link asks for is not loaded at all (older than the history loaded, or outside the kept history), the request stands: `data-selection-state` stays `missing`, nothing is resolved in its place and `onSelected` is not called. The world is not left an empty grid: it draws the latest letter in scope, and the caption line says "Showing the latest meanwhile: A → B". A letter that is loaded but after the time looked at, or hidden by the filter, keeps drawing itself as before.

## Short names for sessions nobody named (0.84.4)

A member whose label is its raw id (a session not in the seat roster) shows a short name everywhere Agents names it: `thread:local_ff908947-…` and `thread:ff908947-…` become "Session ff908947", `seat:x` becomes "x"; any other id stays as it is. `shortName` (exported from `@bifrost/ui/communication`) is the one rule; the Console's crumbs use it too. The full id stays on the member and shows under its name in the member panel. A party the member list leaves out still gets a panel (short name, no memberships) instead of an empty one.

## One timeline card per letter (0.84.5)

The timeline shows each letter once: one card with its parties, its line, and the stages seen by the time looked at, in stage order (`Sent · Inbox delivery · ACK · Completed`), the latest in ink and the earlier ones muted (`.agent-time-stages`, `b.is-latest`). The card sits at the time of its latest stage seen; choosing it moves there. The 40 cards are the latest 40 letters, not the latest 40 stage events.

## The member panel as a drawer (0.84.6)

Wider than 1000px, the open panel (member, letter, list, coverage) is a full-height drawer on the right edge, from the scope row to the bottom, 380px wide; the timeline, caption and scene make room for it. At 1000px and below it stays as before (on a phone it is already a full-width sheet). A station's work line is at most two lines, and on desktop the stations end above the scene's legend line instead of running into it.

## People on a phone (0.84.7)

At 650px and below the directory is not drawn as a strip. One button in the scope row, "Find a person or department…" (it names the person in focus once one is picked), opens the directory as a full-screen sheet with a close button; picking a person closes it and opens their panel. The caption and the scene move up by the height the strip took. Wider screens keep the directory column as before.

## Stations differ by what is recorded of each member (0.84.8)

Each station card says, from what the sources record and nothing else: the member's domain with its City glyph (`glyphOf`), its role and tool, and how recently the member itself did something: "Seen 12 min ago", or "Quiet · last seen 5 h ago", or "Nothing of its own recorded". Recency counts only the member's own records up to the time looked at: its activity and work reports, letters it sent, ACKs it gave; never letters sent to it. A station with nothing of its own in the last 3 hours (`QUIET_AFTER_MS`) is drawn dim and its dot is hollow; the legend says so. Colour still identifies the member, never status. "Unresolved role" and "Current work not reported" are no longer printed: a line with nothing to say is left out.

## Times on the operator's clock (0.84.11)

Every time Agents shows (timeline cards and range, last read, the member panel's evidence and dossier, a letter's stage times, replies, issues, coverage) reads in America/Chicago in one format, `chicagoTime` in `names.ts`, on a 24-hour clock: "Nov 22, 16:42 CST", with seconds where two stages of one letter can share a minute. An unreadable time is shown as it came. The scene's legend is one short line ("Solid: delivered · Dashed: not observed · Color = member · Dim = quiet 3 h"); its full wording is in its title.

## A room shows its domain's City landmark

`AgentWorld` takes `landmarkOf(domain)`, which returns a `TOWN_LANDMARKS` key. A member's room then shows that City landmark, small on its back corner, so a domain wears the same picture in City and in Agents. Nothing new is drawn. The host decides which landmark each domain gets; the Console reads it from the ownership table's `facilities` plus a short sharing table, which keeps it to eight styles. measuring-office and payload-hangar are drawn larger (`is-large`) because their detail is lost at the usual size. A member with no domain keeps the plain room. A quiet room dims its landmark too. Colours are unchanged: the landmark is the engine's own sprite.
