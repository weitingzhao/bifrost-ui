import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// 2026-12-04, letter m_01M8ZQPQ90SJ9XYZ9D6M7TT4W2: the shell's measures lived only in the Console's own styles; named
// here, and the pattern page must not drift from the stylesheet.
test('every shell token on the pattern page is the stylesheet\'s', () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  const css = read('src/styles/frame.css')
  const rows = [...read('docs/SHELL-PATTERNS.md').matchAll(/^\| `(--frame-[a-z-]+)` \| `([^`]+)` \|/gm)]
  assert.equal(rows.length, 8)
  for (const [, name, value] of rows) assert.match(css, new RegExp(`\\n  ${name}: ${value};`), name)
  assert.match(css, /\[data-frame-part='head'\] \{ height: var\(--frame-head\);/)
})
