// The design scan's readers (ZONE-1, 决定 2026-12-02): a count that silently reads nothing would look like a clean repo.
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { inventory, normalise } from './design-inventory.mjs'
import { scanTree } from './design-scan.mjs'

test('the inventory reads colours and status words from their sources', () => {
  const inv = inventory()
  assert.ok(inv.colours.some((c) => c.name === '--color-lamp-green'))
  assert.deepEqual([...inv.status.words].sort(), ['degraded', 'failing', 'info', 'ok', 'unknown'])
  assert.equal(normalise('#FFF'), normalise('rgb(255 255 255)'))
})

test('the scan counts literals and unknown status words, not token definitions or comments', () => {
  const dir = mkdtempSync(join(tmpdir(), 'design-scan-'))
  writeFileSync(join(dir, 'a.css'), ':root {\n  --x: #123456;\n}\n/* #abcdef */\n.a { color: #123457; }\n')
  writeFileSync(join(dir, 'b.tsx'), 'const a = <StatusChip status="sideways" />\nconst b = "text-red-500"\n')
  const r = scanTree(dir, { colours: [], status: { words: ['ok'], accepted: {} } })
  assert.deepEqual([r.outside, r.matching, r.palette, r.statusOutside], [1, 0, 1, ['b.tsx: sideways']])
})
