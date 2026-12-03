// The frame parts (LANE-UILOOK). Compiled like segment-drag.test.mjs: the package's own tsc into a private
// dist.tmp-test-* directory; rendered with react-dom/server because the library has no DOM test runner.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-frame-${process.pid}`)
let React, render, frame

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-frame-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  frame = await import(pathToFileURL(join(out, 'frame', 'index.js')).href)
  React = (await import('react')).default
  render = (await import('react-dom/server')).renderToStaticMarkup
})
after(() => rmSync(out, { recursive: true, force: true }))

const start = { dock: ['inbox', 'search', 'ci'], behind: ['health'] }

// 决定 2026-12-03, LANE-UILOOK: the dock holds three; a shortcut taken out of it is moved behind +, not lost.
test('a full dock takes no more, and undocking keeps the shortcut', () => {
  assert.equal(frame.editShortcuts(start, { type: 'dock', key: 'health' }), start)
  assert.deepEqual(frame.editShortcuts(start, { type: 'undock', key: 'search' }), { dock: ['inbox', 'ci'], behind: ['search', 'health'] })
})

// Same decision: one key sits in one place, and the order in the dock is the viewer's.
test('a key is never in both places, and order moves one step', () => {
  assert.equal(frame.editShortcuts(start, { type: 'add', key: 'ci' }), start)
  assert.deepEqual(frame.editShortcuts(start, { type: 'earlier', key: 'ci' }).dock, ['inbox', 'ci', 'search'])
  assert.equal(frame.editShortcuts(start, { type: 'earlier', key: 'inbox' }), start)
  assert.deepEqual(frame.editShortcuts({ dock: ['inbox'], behind: ['health'] }, { type: 'dock', key: 'health' }), { dock: ['inbox', 'health'], behind: [] })
})

// 决定 2026-12-03: every change in the editor is a visible button with a name, so long press is never the only way.
test('the editor names every button and leaves out what is already placed', () => {
  const html = render(React.createElement(frame.ShortcutEditor, {
    value: start, onChange() {}, describe: (k) => ({ label: k }), available: [{ title: 'Pages', keys: ['ci', 'bus'] }],
  }))
  assert.match(html, /aria-label="Add bus"/)
  assert.doesNotMatch(html, /aria-label="Add ci"/)
  assert.match(html, /Behind \+ · dock is full/)
})

// 决定 2026-12-03: the dock shows at most three shortcuts, whatever it is handed.
test('the dock shows three shortcuts and a named + button', () => {
  const items = ['a', 'b', 'c', 'd'].map((key) => ({ key, label: key, icon: null, onSelect() {} }))
  const html = render(React.createElement(frame.PhoneDock, { scope: 'Now', items, onMore() {} }))
  assert.equal(html.match(/data-frame="slot"/g).length, 3)
  assert.match(html, /aria-label="Shortcuts"/)
})

// Same package is shared with Trade (决定 2026-12-02): the sheet reaches only what the frame parts mark, and is
// not part of the aggregate every app imports.
test('every frame rule hangs on a data-frame attribute and the sheet stays opt-in', () => {
  const css = (name) => readFileSync(join(repoRoot, 'src', 'styles', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const flat = css('frame.css').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  const rules = [...flat.matchAll(/([^{};]+)\{/g)].map((m) => m[1].trim()).filter((s) => !s.startsWith('@'))
  assert.ok(rules.length > 50)
  const parts = rules.flatMap((s) => s.split(/,(?![^()]*\))/).map((p) => p.trim()))
  assert.deepEqual(parts.filter((p) => !p.includes('data-frame')), [])
  assert.doesNotMatch(css('bifrost-ui.css'), /frame\.css/)
})

// 事故 2026-12-03, LANE-UILOOK: the reset hung on "any button under any [data-frame]", so it stripped a page's own
// buttons inside a pane and under another element an app had marked data-frame. A bare [data-frame] may only name
// the marked element itself, never reach through a combinator to whatever is inside.
const reaching = /\[data-frame\](?:::?[a-z-]+)?(?:\s+|\s*[>+~]\s*)(?=[^\s,{>+~])/g
test('no frame rule reaches through a bare data-frame to whatever is inside', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  assert.deepEqual(css.match(reaching) ?? [], [])
  // Positive control of the same pattern: both selectors that caused it are found.
  assert.equal(':root [data-frame] button,\n:root [data-frame]::before > a {'.match(reaching).length, 2)
})

// 2026-12-03, LANE-UILOOK: against the prototype, the live frame put RoundButton in each section's menu slot and drew a
// column of glass discs.
test('a round button in a section title loses the glass', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const rule = css.match(/\[data-frame-part='action'\] > button\[data-frame='round'\] \{([^}]*)\}/)
  assert.ok(rule)
  for (const off of ['background: none', 'box-shadow: none', 'backdrop-filter: none']) assert.ok(rule[1].includes(off), off)
  // The prefixed form goes first: written after, the app's minifier keeps only the prefixed one and the blur stays.
  assert.ok(rule[1].includes('-webkit-backdrop-filter: none; backdrop-filter: none'))
})

// 2026-12-03, LANE-UILOOK: on a touch device the live dock drew its extra button at 38px — the finger-size rule for
// round buttons had the same weight as the dock's own size and came later.
test('the touch size of a round button leaves the dock alone', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const sizing = css.match(/^.*data-input='touch'.*button\[data-frame='round'\] \{.*$/gm)
  assert.equal(sizing.length, 1)
  assert.ok(sizing[0].includes(":not(:where([data-frame='dock'])) > button[data-frame='round']"), sizing[0])
})

// 2026-12-03, LANE-UILOOK: a dock shortcut with a count and a tone drew both marks in one corner, and the dot covered
// the number.
test('a shortcut with a count draws no dot over it', () => {
  const icon = React.createElement('svg')
  const draw = (extra) => render(React.createElement(frame.PhoneDock, { scope: 'Now', items: [{ key: 'inbox', label: 'Inbox', icon, onSelect() {}, ...extra }], onMore() {} }))
  const counted = draw({ badge: 5, tone: 'warn' })
  assert.match(counted, /data-frame="count" data-tone="warn">5</)
  assert.doesNotMatch(counted, /data-frame="dot"/)
  // Positive control: without a count the same tone is a dot.
  assert.match(draw({ tone: 'warn' }), /data-frame="dot" data-tone="warn"/)
})

// 2026-12-03, LANE-UILOOK: the live status menu had no per-domain list against the prototype.
test('a status list shows the given word per row, reads without a handler, and says when it was not read', () => {
  const html = render(React.createElement(frame.StatusList, { title: 'Domains', rows: [
    { key: 'a', label: 'Work', word: 'warn', tone: 'warn', onSelect() {} },
    { key: 'b', label: 'Crew', word: 'unknown', tone: 'unknown' },
  ] }))
  assert.match(html, /<button type="button" data-frame="status" data-tone="warn"/)
  assert.match(html, /<div data-frame="status" data-tone="unknown"/)
  assert.match(html, /<small>unknown<\/small>/)
  const none = render(React.createElement(frame.StatusList, { title: 'Domains', rows: [], note: 'Not read: HTTP 502' }))
  assert.match(none, /Not read: HTTP 502/)
  assert.doesNotMatch(none, /<ul>/)
})
