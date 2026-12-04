import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// 2026-12-04, design walk-through of STG 92cf15c83: the toast's Undo measured 82 × 28 and the sheet's grab strip
// covered the top of its ✕ (44 × 33 left to a finger).
test("the toast's action takes the 44px hit area and the sheet's close sits above the grab strip", () => {
  const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
  assert.match(read('src/data-display/UndoToast.tsx'), /<button\s+type="button"\s+data-hit=""/)
  const css = read('src/styles/layout.css')
  const z = sel => Number(css.match(new RegExp(`\\n\\[data-slot='${sel}'\\] \\{[^}]*z-index: (\\d+)`))?.[1])
  assert.ok(z('bottom-sheet-close') > z('sheet-grip'))
})
