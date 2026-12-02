import type { Cell, Word } from '../city/cards'

type Row = { key: string; cells: Cell[] }

const wordText = (value: Word): string => typeof value === 'object' ? `${value.text}${value.mark ? ` ${value.mark.text}` : ''}` : String(value)
/** A cell as the filter reads it: its written text, every line joined. */
export const cellText = (cell: Cell): string => typeof cell === 'object' && 'lines' in cell ? cell.lines.map(wordText).join(' ') : wordText(cell)

/**
 * What a column orders a cell by: the word's own `sort` when it gives one (an ISO time behind a written time), a
 * number as a number, otherwise the written text.
 */
export function sortKey(cell: Cell | undefined): string | number {
  if (cell === undefined) return ''
  if (typeof cell === 'number') return cell
  if (typeof cell === 'object' && !('lines' in cell) && cell.sort !== undefined) return cell.sort
  return cellText(cell)
}

/** Two keys in order: numbers as numbers, text with its numbers read as numbers (row-9 before row-10). */
export function compareKeys(a: string | number, b: string | number): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), undefined, { numeric: true })
}

/**
 * The supplied rows a Ledger shows: those whose key or text holds the filter, ordered by a column (-1: as supplied),
 * ties by key. Only the supplied rows; nothing is fetched or aggregated.
 */
export function ledgerRows<R extends Row>(rows: readonly R[], filter: string, column: number, descending: boolean): R[] {
  const query = filter.trim().toLocaleLowerCase()
  const matching = rows.filter(row => !query || `${row.key} ${row.cells.map(cellText).join(' ')}`.toLocaleLowerCase().includes(query))
  if (column < 0) return matching
  return [...matching].sort((a, b) => {
    const result = compareKeys(sortKey(a.cells[column]), sortKey(b.cells[column]))
    return (descending ? -result : result) || a.key.localeCompare(b.key)
  })
}
