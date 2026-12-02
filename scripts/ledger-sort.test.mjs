// Ledger columns order by a word's own sort key when it gives one (2026-12-02, Ledger line: Console's Releases →
// History writes times as "Dec 2, 13:12 CST", and ordering that text put Dec 10 before Dec 2 and Nov after Dec).
// Compiled like status-chip.test.mjs: the package's own tsc into a private dist.tmp-test-* directory.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-ledgersort-${process.pid}`)
let ledgerRows, sortKey

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-ledgersort-')) throw err
      try {
        return next(`${specifier}.js`, context)
      } catch {
        return next(`${specifier}/index.js`, context)
      }
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  ;({ ledgerRows, sortKey } = await import(pathToFileURL(join(out, 'ledger', 'sort.js')).href))
})
after(() => rmSync(out, { recursive: true, force: true }))

const row = (key, text, iso) => ({ key, cells: [key, iso ? { text, sort: iso } : text] })

test('a column orders by the sort key behind the written time', () => {
  const rows = [row('a', 'Dec 10, 09:00 CST', '2026-12-10T15:00:00Z'), row('b', 'Nov 30, 09:00 CST', '2026-11-30T15:00:00Z'), row('c', 'Dec 2, 13:12 CST', '2026-12-02T19:12:00Z')]
  assert.deepEqual(ledgerRows(rows, '', 1, false).map(r => r.key), ['b', 'c', 'a'])
  assert.deepEqual(ledgerRows(rows, '', 1, true).map(r => r.key), ['a', 'c', 'b'])
})

// The control: without a sort key the same text orders as text (numbers in it read as numbers), as before.
test('without a sort key a column orders by its written text', () => {
  const rows = [row('a', 'Dec 10, 09:00 CST'), row('b', 'Nov 30, 09:00 CST'), row('c', 'Dec 2, 13:12 CST')]
  assert.deepEqual(ledgerRows(rows, '', 1, false).map(r => r.key), ['c', 'a', 'b'])
  assert.equal(sortKey(7), 7)
  assert.equal(sortKey({ lines: ['x', 'y'] }), 'x y')
})

test('the filter reads the written text, not the sort key', () => {
  const rows = [row('a', 'Dec 2, 13:12 CST', '2026-12-02T19:12:00Z')]
  assert.equal(ledgerRows(rows, 'Dec 2', -1, false).length, 1)
  assert.equal(ledgerRows(rows, '2026-12-02', -1, false).length, 0)
})
