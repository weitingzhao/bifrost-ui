// The plan parts (LANE-UILOOK). Compiled like frame.test.mjs. Every name and number here is made up.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-plan-${process.pid}`)
let React, render, plan

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-plan-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  plan = await import(pathToFileURL(join(out, 'data-display', 'Plan.js')).href)
  React = (await import('react')).default
  render = (await import('react-dom/server')).renderToStaticMarkup
})
after(() => rmSync(out, { recursive: true, force: true }))

const html = (part, props) => render(React.createElement(plan[part], props))
const count = (s, re) => (s.match(re) ?? []).length

// Task m_01M92BZ9BTQVCGEPDABTSWYAY2: a reading nothing measures was drawn the same as a measured zero.
test('not measured is dashed; a measured zero is an empty track', () => {
  assert.match(html('SegmentBar', { segments: null }), /data-sr-seg="none".*aria-label="not measured"/)
  const zero = html('SegmentBar', { segments: [{ state: 'waiting', value: 0 }] })
  assert.match(zero, /data-sr-seg="md".*aria-label="none"/)
  assert.equal(count(zero, /<i /g), 0)
  const tile = html('MetricTile', { label: 'Cost', value: '9', notMeasured: true })
  assert.match(tile, /data-sr-metric="none".*>not measured<.*data-sr-seg="none"/)
  assert.doesNotMatch(tile, />9</)
  assert.match(html('MetricTile', { label: 'Waits', value: 0, segments: [] }), /data-sr-seg="mini"/)
  assert.doesNotMatch(html('MetricTile', { label: 'Waits', value: 0 }), /data-sr-seg/)
})

// Same task: a day the read did not cover must not stand as 0.
test('a day not read shows a dash, a zero day shows 0', () => {
  const s = html('DayBars', { label: 'Commits', days: [{ key: 'a', label: '01', value: null }, { key: 'b', label: '02', value: 0 }, { key: 'c', label: '03', value: 4 }] })
  assert.match(s, /data-v="none".*>–<.*data-v="zero".*>0<.*data-v="some" style="height:100%".*>4</)
  assert.match(s, /aria-label="Commits: 01 not read, 02 0, 03 4"/)
})

// Same task, layout section six: each goal's bar starts where the one before ended, and what no goal holds is shown.
test('goal bars take their share and offset; items under no goal get a row', () => {
  const goals = [3, 5].map((items, i) => ({ id: `G${i + 1}`, name: 'x', items, segments: [], readings: [] }))
  const s = html('GoalRows', { goals, total: 10, selected: 'G2' })
  assert.match(s, /left:0%;width:30%/)
  assert.match(s, /left:30%;width:50%/)
  assert.match(s, /data-sr-goal="loose".*no goal.*>2 of 10</)
  assert.equal(count(s, /aria-pressed="true"/g), 1)
  assert.doesNotMatch(html('GoalRows', { goals, total: 8 }), /loose/)
})

// Same task: the note is an agent's words, folded and signed; a row without detail is not a control that opens.
test('a note is folded, signed and marked stale only when told; a row opens only with detail', () => {
  const note = html('AgentNote', { by: 'agent · today', children: 'words' })
  assert.match(note, /data-sr-note-text="".*Read all.*numbers in it are not readings/)
  assert.doesNotMatch(note, /older than the last change/)
  assert.match(html('AgentNote', { by: 'a', stale: true, children: 'w' }), /older than the last change/)
  const row = html('PlanRow', { state: 'overdue', name: 'n', progress: null, due: 'Jan 2', overdue: true })
  assert.doesNotMatch(row, /aria-expanded|data-sr-seg/)
  assert.match(row, /aria-label="overdue".*data-overdue=""/)
  const half = html('PlanRow', { state: 'done', name: 'n', detail: 'd', progress: { done: 1, total: 2 } })
  assert.match(half, /aria-expanded="false".*aria-label="1 of 2"/)
  // The part not yet there is empty track, not a sixth colour.
  assert.match(half, /data-s="done".*data-s="rest"/)
  assert.match(html('SegmentBar', { segments: [{ state: 'done', value: 1 }, { state: 'rest', value: 3 }] }), /aria-label="1 done"/)
})

// 2026-12-05, review of 0.105.0 (m_01M92DWVPX0KQQVY2CFHC0A214): five labels were 10.5 to 11.5px on a phone, and an
// expanding row in table form was 36px under a finger.
test('no plan part is set under 12px, and a row that opens is 44px under a finger', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'patterns.css'), 'utf8')
  const mine = css.slice(css.indexOf('Plan parts (LANE-UILOOK)'))
  const sizes = [...mine.matchAll(/(?:font-size: |font: italic 600 )([\d.]+)px/g)].map((m) => Number(m[1]))
  assert.ok(sizes.length > 10)
  assert.deepEqual(sizes.filter((n) => n < 12), [])
  // The day label is a <small>, which the browser shrinks unless a size is set on it.
  assert.match(mine, /\[data-sr-daybars\] small \{\s*font-size: 12px/)
  assert.match(mine, /pointer: coarse[^@]*button\[data-sr-plan-row\]\[aria-expanded\][^@]*min-height: 44px/)
})

// 2026-12-05, m_01M92F017M91QZBEQC568FETS8: the plan page draws three counts by day. On one axis the smallest was a
// hairline, and a series the read did not cover must not stand as 0.
test('each day series has its own row and scale; an unread series says so', () => {
  const s = html('DayBars', {
    label: 'By day',
    days: [{ key: 'a', label: '01' }, { key: 'b', label: '02' }],
    series: [
      { key: 'c', label: 'commits', values: [100, 50] },
      { key: 'd', label: 'items', values: [0, 2] },
      { key: 'e', label: 'versions', values: [null] },
    ],
  })
  assert.equal(count(s, /data-sr-day-name/g), 3)
  assert.equal(count(s, /height:100%/g), 2)
  assert.match(s, /commits<small>top 100<.*items<small>top 2<.*versions<small>not measured</)
  assert.equal(count(s, /data-v="none"/g), 2)
  assert.match(s, /aria-label="By day: commits: 01 100, 02 50; items: 01 0, 02 2; versions: 01 not read, 02 not read"/)
})
