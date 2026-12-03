// styles/ops-look is the Console's dark look and the package is shared with Trade.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { repoRoot } from './public-exports.mjs'

const css = (name) => readFileSync(join(repoRoot, 'src', 'styles', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const SCOPE = ":root[data-ops-theme='dark'][data-ops-style"

/** The selector list of every style rule; at-rules are entered, keyframes are skipped whole. */
function selectorsOf(source) {
  const flat = source.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  return [...flat.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@'))
}

/** Splits a selector list at its own commas, not those inside :is() / :not(). */
function split(list) {
  const out = []
  let depth = 0
  let part = ''
  for (const ch of list) {
    if (ch === '(') depth += 1
    if (ch === ')') depth -= 1
    if (ch === ',' && depth === 0) {
      out.push(part.trim())
      part = ''
    } else part += ch
  }
  return [...out, part.trim()]
}

// 决定 2026-12-02, LANE-UILOOK: the look must not reach an app that did not ask for it. A rule without the
// Console's two html attributes would restyle Trade the day Trade imported or bundled this sheet.
test('every rule is scoped to the Console dark attributes', () => {
  const all = selectorsOf(css('ops-look.css')).flatMap(split)
  assert.ok(all.length > 20)
  assert.deepEqual(all.filter((s) => !s.startsWith(SCOPE)), [])
})

// Positive control for the case above: the reader does see an unscoped selector.
test('the selector reader sees an unscoped rule', () => {
  assert.deepEqual(selectorsOf('@media (x) { .a, :is(.b, .c) { top: 0 } }').flatMap(split), ['.a', ':is(.b, .c)'])
})

// Same decision: opt-in, so the aggregate every app imports must not pull it in.
test('the aggregate stylesheet does not import the look', () => {
  assert.doesNotMatch(css('bifrost-ui.css'), /ops-look/)
})
