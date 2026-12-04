import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// 2026-12-04, Console re-check of f615932d0 (m_01M8ZMDJRP9R2GXDB08EEDW74C): the studio's 20px padding stacked on the
// pane's and the card's, about 100px of a 393px screen.
test('on a phone the communication studio adds no side padding', () => {
  const css = readFileSync(new URL('../src/communication/communication.css', import.meta.url), 'utf8')
  assert.match(css, /@media\(max-width:767px\)\{\.comm-studio\{padding:8px 0\}\}/)
  assert.ok(css.lastIndexOf('.comm-studio{padding:8px 0}') > css.lastIndexOf('.comm-studio{color:'))
})
