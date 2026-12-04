// LedgerGrid detailBeside (2026-12-03, the Ledgers page: a picked line's detail sat 1045 px under the table and its
// Decided table was 4551 px wide in a 1393 px view). The list and the detail are each a container, so the beside and
// narrow rules must ask the grid's own width by name: an unnamed query from inside .ledger-detail measures the detail
// itself (600-odd px beside the list) and showed the back button on a wide screen (caught in the preview, 2026-12-03).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { repoRoot } from './public-exports.mjs'

const css = readFileSync(join(repoRoot, 'src/ledger/ledger.css'), 'utf8')
const blocks = [...css.matchAll(/@container\s+([^{]*)\{((?:[^{}]|\{[^{}]*\})*)\}/g)].map(m => ({ query: m[1].trim(), body: m[2] }))

test('the beside and narrow rules ask the grid (container "ledger"), never the nearest container', () => {
  assert.match(css, /\.ledger-grid\s*\{\s*container:\s*ledger\s*\/\s*inline-size/)
  const beside = blocks.filter(b => b.body.includes('[data-beside]'))
  assert.ok(beside.length >= 2, 'a wide and a narrow rule for detailBeside')
  for (const b of beside) assert.match(b.query, /^ledger\s*\(/, `query "${b.query}" must name the ledger container`)
})

test('control: the card rule stays unnamed, so the list and the detail each turn into cards by their own width', () => {
  const cards = blocks.find(b => b.body.includes('td[data-label]::before'))
  assert.ok(cards, 'the card rule exists')
  assert.match(cards.query, /^\(max-width:\s*560px\)$/)
  assert.match(css, /:is\(\.ledger-list,\s*\.ledger-detail\)\s*\{\s*container-type:\s*inline-size/)
})

test('the opened row\'s tables wrap in every column', () => {
  assert.match(css, /\.ledger-detail \.g2-table td\s*\{\s*white-space:\s*normal/)
})

// 2026-12-03, PROD Work → CI at 390: a run with no Why left an empty card cell 2 px high, and its label lay over Node's.
test('a card cell keeps one line even when it is empty', () => {
  const cards = blocks.find(b => b.body.includes('td[data-label]::before'))
  assert.match(cards.body, /td\[data-label\]\s*\{[^}]*min-height:\s*calc\(1lh/)
})

// PROD 0.102.1 at 1280 (2026-12-04): the list ran 905 px in 900 (Items' "x/y commits on PROD" with its bar on one
// line) and 969 in 911 with a 17-character thread title (design walk-through). Both wrap in the wide list.
test('the wide list wraps Items and a long thread title', () => {
  const wide = css.slice(css.indexOf('@container ledger (min-width: 600px)', css.indexOf('Now column wraps')))
  assert.match(wide, /td\[data-label="Items"\] \{ white-space: normal;/)
  assert.match(wide, /td:first-child \.g2-link > div \+ div \{ white-space: normal; max-width: 11rem; \}/)
})

// Walk-through of STG a3e882d16 (2026-12-04): at 390 with a line open the north star stood above its detail.
test('where the open line replaces the list, the north star steps aside', () => {
  assert.match(css, /@media \(max-width: 959\.98px\) \{\s*\.ledger-northstar:has\(~ \.ledger-grid\[data-open\]\) \{ display: none; \}/)
})
