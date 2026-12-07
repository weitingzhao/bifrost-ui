/**
 * Cards as data (ISSUE-55: the boundary is set from the start; nothing but the engine draws the
 * UI). A content hands the engine what a card says — tables, facts, notes, or a read that brings them —
 * and the engine draws it. The content writes no markup, so the card keeps the engine's look and rules,
 * and the same data can one day come from a back end (the second generation: systems talk to the engine
 * backend to backend).
 *
 * The parts are few on purpose, like a city game's standard instruments: a table (columns and rows), facts
 * (a label and its value), a note. A cell is a word or a number, with a tone and a hover; a cell may hold a
 * short list with "+N more". A row may open a place inside (by the child's id), as tapping its block does.
 */

/** How a value stands: good, needs a look, or not known. Never a colour the content picks. */
/**
 * A word's status: the Ops vocabulary (world.ts: ok, warn, fail, boundary, unknown, pending, info); `good` is the
 * old contents' word for ok and still accepted.
 */
export type Tone = 'good' | 'ok' | 'warn' | 'fail' | 'boundary' | 'unknown' | 'pending' | 'info'

/**
 * `sort`: what a Ledger column orders this word by when the written text would order it wrong, e.g. the ISO time
 * behind "Dec 2, 13:12 CST" (2026-12-02, Ledger line). Absent, a column orders by the text (numbers as numbers).
 */
/**
 * `meter`: a thin bar under the word, `done` of `of`, for a share the system computed (2026-12-04, Ledgers: an item's
 * commits on PROD). Never a number a content made up; absent, no bar.
 */
export type Meter = { done: number; of: number; tone?: Tone }
/**
 * `fold`: a long text shows its first few lines and opens in place on a tap (2026-12-04, Ledgers: an item's full text
 * made one phone card several screens long). Nothing is cut away; the whole text is in the page either way.
 */
export type Word = string | number | { text: string | number; tone?: Tone; title?: string; mark?: { text: string; tone?: Tone }; sort?: string | number; meter?: Meter; fold?: boolean }
/** A cell: one word, or a short list of them ("+N more" when the list is longer than shown). */
export type Cell = Word | { lines: Word[]; more?: number; empty?: string }

export type Block =
  | {
    kind: 'table'
    head?: { label: string; num?: boolean }[]
    /**
     * A row may lead somewhere: `open` goes into a child place (the engine navigates), `href` goes to another view
     * of this app by its address (the World line, 2026-11-23: City's Lines card leads back to the same line in
     * Console). Only in-app addresses starting with `#` are drawn as links; anything else is shown as plain text.
     * With both (2026-12-07, Ledgers as the plan's landing page, 10-cockpit/I38): the first cell is the link to `href`
     * and a small button after it (`openLabel`) opens the row here; neither is lost.
     */
    rows: { key: string; cells: Cell[]; tone?: Tone; title?: string; open?: string; href?: string; ghost?: boolean }[]
    /**
     * The row that is selected (its key), when the table has a selection (the Ledger line, 2026-11-23: a page's one
     * selection must be readable by a screen reader). The row is marked selected and every row's open button says
     * whether it is pressed. Absent: no selection semantics at all (City's cards as before).
     */
    selected?: string
    /** Said when there are no rows (never an empty table that looks like all is well). */
    empty?: string
    /** The button that opens a row here when the row also links elsewhere (`open` and `href`); 'Open here' when absent. */
    openLabel?: string
  }
  | { kind: 'facts'; rows: { label: string; value: Cell; note?: Cell; tone?: Tone }[] }
  | { kind: 'note'; text: string; tone?: Tone; title?: string }
  /**
   * A titled group of blocks that folds (2026-12-04, Ledgers: a line's items under each of its goals). `meter` is the
   * group's computed share, drawn as a bar beside the title; `sub` is one line under the title. Open unless `folded`.
   */
  | { kind: 'group'; title: string; sub?: Word; meter?: Meter; tone?: Tone; folded?: boolean; blocks: Block[] }

/**
 * What a card says: its blocks, or a read that brings them (the engine says "reading" while it runs and
 * "not known: why" when it fails). A function gets the size the card is drawn at, for a compact form.
 */
export type CardBody = Block[] | { read: () => Promise<Block[]>; key: string }
export type CardSize = 'card' | 'middle' | 'drawer'
export type CardContent = CardBody | ((at: { size: CardSize }) => CardBody)

export const isRead = (b: CardBody): b is { read: () => Promise<Block[]>; key: string } => !Array.isArray(b)
