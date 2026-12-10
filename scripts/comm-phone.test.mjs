import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

// 2026-12-04, Console re-check of f615932d0 (m_01M8ZMDJRP9R2GXDB08EEDW74C): the studio's 20px padding stacked on the
// pane's and the card's, about 100px of a 393px screen.
// And STG ui 3c23fc23: at 768 the pane was 388px and kept 20px.
test('the communication studio adds no side padding of its own: its pane gives it', () => {
  const css = readFileSync(new URL('../src/communication/communication.css', import.meta.url), 'utf8')
  const rules = [...css.matchAll(/\.comm-studio\{([^}]*)\}/g)].map(m => m[1])
  assert.equal(rules.length, 1)
  assert.match(rules[0], /(^|;)padding:0(;|$)/)
  assert.doesNotMatch(rules[0], /padding-inline/)
})
