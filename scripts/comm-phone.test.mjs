import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// 2026-12-04, Console re-check of f615932d0 (m_01M8ZMDJRP9R2GXDB08EEDW74C): the studio's 20px padding stacked on the
// pane's and the card's, about 100px of a 393px screen.
// And STG ui 3c23fc23: at 768 the pane was 388px and kept 20px.
test('the communication studio adds side padding by the width it is given', () => {
  const css = readFileSync(new URL('../src/communication/communication.css', import.meta.url), 'utf8')
  assert.match(css, /\n\.comm-studio\{padding-inline:clamp\(0px,calc\(25% - 115px\),20px\)\}/)
  assert.match(css, /@media\(max-width:767px\)\{\.comm-studio\{padding-block:8px\}\}/)
  const at = (w) => Math.min(20, Math.max(0, w / 4 - 115))
  assert.deepEqual([362, 388, 460, 540, 900].map(at), [0, 0, 0, 20, 20])
})
