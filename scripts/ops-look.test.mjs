// styles/ops-look is the Console's look, dark and light, and the package is shared with Trade.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import { repoRoot } from './public-exports.mjs'

const css = (name) => readFileSync(join(repoRoot, 'src', 'styles', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const SCOPES = ['dark', 'light'].map((t) => `:root[data-ops-theme='${t}'][data-ops-style`).concat(':root[data-ops-theme][data-ops-style')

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
test('every rule is scoped to the Console theme attributes', () => {
  const all = selectorsOf(css('ops-look.css')).flatMap(split)
  assert.ok(all.length > 20)
  assert.deepEqual(all.filter((s) => !SCOPES.some((scope) => s.startsWith(scope))), [])
})

// Positive control for the case above: the reader does see an unscoped selector.
test('the selector reader sees an unscoped rule', () => {
  assert.deepEqual(selectorsOf('@media (x) { .a, :is(.b, .c) { top: 0 } }').flatMap(split), ['.a', ':is(.b, .c)'])
})

// Same decision: opt-in, so the aggregate every app imports must not pull it in.
test('the aggregate stylesheet does not import the look', () => {
  assert.doesNotMatch(css('bifrost-ui.css'), /ops-look/)
})

// 决定 2026-12-03, LANE-UILOOK: light shares the rules with dark and differs only in the names. A name given for one
// theme and forgotten for the other would leave that theme with no colour at all, and nothing else would say so.
const names = (body) => new Set([...body.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
const block = (source, selector) => {
  const at = source.indexOf(`${selector} {`)
  assert.ok(at >= 0, selector)
  return names(source.slice(at, source.indexOf('\n}', at)))
}
test('dark and light name the same things, in the look and in the frame parts', () => {
  for (const [file, dark, light] of [
    ['ops-look.css', ":root[data-ops-theme='dark'][data-ops-style]", ":root[data-ops-theme='light'][data-ops-style]"],
    ['frame.css', ':root [data-frame]', ":root[data-ops-theme='light'] [data-frame]"],
  ]) {
    const d = block(css(file), dark)
    const l = block(css(file), light)
    // Names that do not differ by theme (motion, blur) stay in the first block only.
    const same = new Set(['--frame-blur', '--frame-spring'])
    assert.deepEqual([...d].filter((n) => !l.has(n) && !same.has(n)), [], file)
    assert.deepEqual([...l].filter((n) => !d.has(n)), [], file)
  }
})

// 2026-12-03, LANE-UILOOK: the Console walk found a section summary at 2.27:1 in light. The library part fell back to
// a dark literal for a --sk-* name that nothing gave a value there.
test('light gives a value to every --sk- name the library reads', () => {
  const src = join(repoRoot, 'src')
  const read = readdirSync(src, { recursive: true })
    .filter((f) => /\.(tsx?|css)$/.test(f))
    .flatMap((f) => [...readFileSync(join(src, f), 'utf8').matchAll(/var\((--sk-[a-z0-9-]+)/g)].map((m) => m[1]))
  assert.ok(read.includes('--sk-mute2'))
  const look = css('ops-look.css')
  const light = [...look.matchAll(/:root\[data-ops-theme='light'\]\[data-ops-style\] \{([^}]*)\}/g)].map((m) => m[1]).join('')
  assert.deepEqual([...new Set(read)].filter((n) => !light.includes(`${n}:`)), [])
})

// Widget standard (ui-chief m_01M97H0RM4, 12-06): one set of six state colours for every Console page, in both themes.
test('both themes give every state a mark, and the toned ones an ink', () => {
  const block = (t) => css('ops-look.css').split(`:root[data-ops-theme='${t}'][data-ops-style] {`)[1].split('\n}')[0]
  const names = ['you', 'idle', 'waiting', 'doing', 'todo', 'done'].map((s) => `--state-${s}:`)
    .concat(['you', 'idle', 'waiting', 'done'].map((s) => `--state-${s}-ink:`))
  for (const t of ['dark', 'light']) assert.deepEqual(names.filter((n) => !block(t).includes(n)), [], t)
})

// Widget standard, final 12-07: the frame's grid cell is a token in both themes, so every widget moves with it.
test('the widget grid cell is one set of tokens for both themes', () => {
  const block = css('ops-look.css').split(':root[data-ops-theme][data-ops-style] {').slice(1).map((b) => b.split('\n}')[0]).join('\n')
  assert.deepEqual(['--widget-row:', '--widget-gap:', '--widget-pad:', '--widget-group-gap:'].filter((n) => !block.includes(n)), [])
})
