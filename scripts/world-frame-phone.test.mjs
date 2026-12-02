// WorldFrame on a phone (2026-12-02: at 390×844 the City frame took four rows, 125px — trail, chips, places, looks —
// with 22px chips and 17px looks). It is two rows now: the chips, the context and the notice fold behind one Status
// button; the places and the looks share the second row; every control there is at least 40px. Like the other
// tests here, it compiles src with the package's tsc into a private dist.tmp-* and renders with react-dom/server.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-frame-${process.pid}`)
let React, renderToStaticMarkup, WorldFrame

registerHooks({
  resolve(specifier, context, next) {
    // The frame's stylesheet is for the bundler; here it is an empty module.
    if (specifier.endsWith('.css')) return { url: 'data:text/javascript,', shortCircuit: true }
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-')) throw err
      try { return next(`${specifier}.js`, context) } catch { return next(`${specifier}/index.js`, context) }
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  React = await import('react')
  ;({ renderToStaticMarkup } = await import('react-dom/server'))
  ;({ WorldFrame } = await import(pathToFileURL(join(out, 'city/WorldFrame.js')).href))
})
after(() => rmSync(out, { recursive: true, force: true }))

const frame = (props = {}) => renderToStaticMarkup(React.createElement(WorldFrame, {
  here: 'city', crumbs: [{ label: 'City' }], hrefs: { signals: '#observation' }, env: 'PROD',
  time: { mode: 'live' }, alerts: { count: 23, worst: 'warn' }, waiting: { laws: null, actions: null, href: '#command' },
  looks: [{ id: 'map', label: 'Map', href: '#city', on: true }, { id: 'table', label: 'Table', href: '#city?look=ledger', on: false }],
  context: React.createElement('span', null, 'Pinned in Signals'),
  notice: { word: 'info', text: 'New version', action: { label: 'Reload', onActivate() {} } },
  ...props,
}))

test('one Status button names every chip, and the panel it opens holds them, the context and the notice', () => {
  const html = frame()
  const button = html.match(/<button[^>]*class="wf-status"[^>]*>(.*?)<\/button>/)
  assert.ok(button, 'a Status button')
  assert.match(button[0], /aria-label="Status: PROD · 23 alerts · \? laws, \? actions · New version"/)
  assert.match(button[0], /aria-expanded="false"/)
  assert.match(button[1], /PROD · 23 ▾/)
  const panel = html.slice(html.indexOf('id="wf-status-panel"'))
  for (const text of ['PROD', 'Live', 'Alerts 23', '? laws', 'Pinned in Signals', 'New version', 'Reload']) assert.ok(panel.includes(text), text)
})

test('the looks are drawn once more in the first row, for the phone', () => {
  const row = frame().split('<div class="wf-row2">')[0]
  assert.match(row, /class="wf-looks wf-looks-row"[^>]*>.*Map.*Table/)
})

test('a frame with nothing read says so on the button, never a made-up count', () => {
  const html = frame({ env: undefined, alerts: { count: null }, waiting: undefined, notice: undefined })
  assert.match(html, /aria-label="Status: alerts not read"/)
  assert.match(html, /class="wf-dot wf-unknown"/)
})

test('on a phone every control in the two rows reaches 40px, and the chips leave the row', () => {
  const css = readFileSync(join(repoRoot, 'src/city/worldFrame.css'), 'utf8')
  const phone = css.slice(css.lastIndexOf('@media (max-width: 560px)'))
  for (const sel of ['.wf-status {', '.wf-places > * {', '.wf-looks-row > * {']) {
    const rule = phone.slice(phone.indexOf(sel), phone.indexOf('}', phone.indexOf(sel)))
    assert.match(rule, /min-height: 40px/, sel)
  }
  assert.match(phone, /\.wf-chips \{ display: none; \}/)
  assert.match(phone, /\.wf-row2 \{ display: none; \}/)
})
