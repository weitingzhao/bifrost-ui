// 2026-12-06, Signals' first screen becomes a health overview (ISSUE-9): it must say whether the system is healthy
// from the items' own words, count "not read" apart from what is wrong, and keep every board one tap away.
// Compiled like segment-drag.test.mjs: the package's own tsc into a private dist.tmp-test-* directory.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-health-${process.pid}`)
let hv

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-health-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  hv = await import(pathToFileURL(join(out, 'observation', 'HealthOverview.js')).href)
})
after(() => rmSync(out, { recursive: true, force: true }))

const item = (id, stage, word) => ({ id, stage, name: id, word, plain: `${id} is ${word}`, evidence: [] })
const readings = {
  stages: [{ id: 'services', label: 'Services' }, { id: 'ci', label: 'CI' }, { id: 'empty', label: 'Empty' }],
  items: [item('trade-bus', 'services', 'fail'), item('gateway', 'services', 'warn'), item('redis', 'services', 'ok'),
    item('infra', 'ci', 'ok'), item('engine', 'ci', 'unknown'), item('plan', 'ci', 'boundary')],
  trends: [{ id: 'alerts', label: 'Warnings firing', values: [3, null, 5], stepMinutes: 360, source: 'q' },
    { id: 'cpu', label: 'CPU busy cores', values: [1, 2, 3], stepMinutes: 360, source: 'q' }],
}

test('the system is impaired when anything is down, and not read is counted apart', () => {
  const h = hv.healthOf(readings.items)
  assert.equal(h.word, 'impaired')
  assert.deepEqual([h.down.length, h.look.length, h.healthy, h.unread, h.total], [1, 1, 3, 1, 6])
})

test('unread alone never makes the system look worse: only unread is "unread", not degraded', () => {
  assert.equal(hv.healthOf([item('a', 's', 'unknown')]).word, 'unread')
  assert.equal(hv.healthOf([item('a', 's', 'unknown'), item('b', 's', 'ok')]).word, 'healthy')
  assert.equal(hv.healthOf([item('a', 's', 'warn'), item('b', 's', 'ok')]).word, 'degraded')
})

test('one system card per stage with items, then Flows as its own board', () => {
  const flows = { stages: [{ id: 'topics', label: 'Topics' }], items: [item('t', 'topics', 'warn')], trends: [] }
  const cards = hv.systemsOf(readings, flows)
  assert.deepEqual(cards.map(c => [c.board, c.stage, c.label, c.word]),
    [['readings', 'services', 'Services', 'impaired'], ['readings', 'ci', 'CI', 'healthy'], ['flows', undefined, 'Flows', 'degraded']])
})

test('the overview names what is down, draws the alert history with its gap, and the other trends as cards', () => {
  const html = renderToStaticMarkup(createElement(hv.HealthOverview, { readings, at: '2026-12-06T06:00:00Z', onBoard: () => {} }))
  assert.match(html, /1 down\./)
  assert.match(html, /Down: trade-bus\./)
  assert.match(html, /class="hv-gap"/, 'a point not read is a gap, never a zero')
  assert.match(html, /CPU busy cores/)
  assert.match(html, /last 12 hours/)
  assert.doesNotMatch(html, /Empty/, 'a stage with nothing read gets no card')
})

test('span words a trend\'s reach', () => {
  assert.equal(hv.span({ values: Array(29).fill(0), stepMinutes: 360 }), 'last 7 days')
  assert.equal(hv.span({ values: Array(13).fill(0), stepMinutes: 30 }), 'last 6 hours')
})

test('an alert rule\'s CamelCase name reads in words, without our Bifrost prefix; other names stay', () => {
  assert.equal(hv.readable('BifrostIBGatewayDisconnected'), 'IB Gateway Disconnected')
  assert.equal(hv.readable('KubeDaemonSetMisScheduled'), 'Kube Daemon Set Mis Scheduled')
  assert.equal(hv.readable('win11-host'), 'win11-host')
  assert.equal(hv.readable('Trade bus'), 'Trade bus')
})
