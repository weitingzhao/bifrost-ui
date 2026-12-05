// The reading parts for the CI progress page (LANE-FACE1-CIPAGE). Compiled like plan-parts.test.mjs. Every name and
// number here is made up.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-ci-${process.pid}`)
let React, render, parts

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-ci-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  const dir = join(out, 'data-display')
  parts = {
    ...(await import(pathToFileURL(join(dir, 'Plan.js')).href)),
    ...(await import(pathToFileURL(join(dir, 'Spark.js')).href)),
    ...(await import(pathToFileURL(join(dir, 'Readings.js')).href)),
    ...(await import(pathToFileURL(join(dir, 'Delivery.js')).href)),
    ...(await import(pathToFileURL(join(dir, 'Rounds.js')).href)),
  }
  React = (await import('react')).default
  render = (await import('react-dom/server')).renderToStaticMarkup
})
after(() => rmSync(out, { recursive: true, force: true }))

const el = (part, props, ...kids) => React.createElement(parts[part], props, ...kids)
const html = (part, props, ...kids) => render(el(part, props, ...kids))
const count = (s, re) => (s.match(re) ?? []).length

// Task m_01M92KYYHV9VRTW511DYQC1XMM, CI page draft: the queue readout had days with too few runs and days with no
// record; both were at risk of being drawn as a 0 on the line.
test('a day too few to judge is a ring on the floor, a day not read breaks the line; neither is 0', () => {
  const s = html('Spark', { now: [4, 'few', null, 29, 25], label: 'Queue' })
  assert.equal(count(s, /data-k="few"/g), 1)
  // Two runs of numbers: the pen lifts over 'few' and null, so the line has two moves.
  const line = s.match(/data-k="now" d="([^"]+)"/)[1]
  assert.equal(count(line, /M/g), 2)
  assert.equal(count(line, /L/g), 1)
  assert.match(s, /aria-label="Queue: 4, too few, no record, 29, 25"/)
  const week = html('WeekLines', {
    label: 'Queue',
    ticks: ['a', 'b'],
    series: [{ key: 'p', name: 'p', values: [1, 1, 1, 1, 1, 1, 1, 2, 'few', null, 2, 2, 2, 2] }],
  })
  assert.match(week, /this week 2, too few, no record, 2, 2, 2, 2/)
  assert.equal(count(week, /data-k="few"/g), 1)
  assert.equal(count(week, /data-k="dot"/g), 5)
})

// Same task, verdict m_01M92NSGZ0 item a: a tile shows only a readout's number; not measured stays apart from zero,
// and a tile that is not measured draws no change and no line.
test('a tile not measured draws no change and no week line; a zero tile does', () => {
  const props = { label: 'Queue', value: 0, delta: { text: '+4s', tone: 'worse' }, spark: { now: [0, 0] } }
  const zero = html('MetricTile', props)
  assert.match(zero, />0<.*data-sr-metric-d="" data-tone="worse".*data-sr-spark/)
  const none = html('MetricTile', { ...props, notMeasured: true })
  assert.match(none, />not measured</)
  assert.doesNotMatch(none, /data-sr-metric-d|data-sr-spark=/)
  assert.doesNotMatch(none, /computed/)
})

// CI page draft at 1440: four tiles in the eight-column grid left half a row empty.
test('MetricGrid with four tiles or fewer is marked to fill one row', () => {
  assert.match(html('MetricGrid', { count: 4 }, 'x'), /data-sr-metrics="" data-n="4"/)
  assert.doesNotMatch(html('MetricGrid', { count: 6 }, 'x'), /data-n/)
  assert.doesNotMatch(html('MetricGrid', {}, 'x'), /data-n/)
})

// CI page draft, rule three of whole page and single section: shown alone, the section's own name and its "only
// this" link are not drawn twice.
test('a section names itself and links to itself alone; a section page heads it instead', () => {
  const sec = el('Section', { id: 'worse', title: 'Got worse', topic: 'CI', meta: 'week', aloneHref: '?only=worse' }, 'body')
  const whole = render(sec)
  assert.match(whole, /id="sec-worse".*<small>CI ·<\/small>Got worse.*data-sr-alone="" href="\?only=worse".*data-sr-sec-meta="">week</)
  const alone = render(el('SectionPage', { topic: 'CI', title: 'Got worse', read: '02:25', wholeHref: '#' }, sec))
  assert.match(alone, /^<div data-sr-sec-alone="">.*CI ›.*<b>Got worse<\/b>.*read 02:25.*data-sr-pill="" href="#">Whole page/)
  // LANE-FACE2-LIVE (4), 2026-12-05: a section shown alone heads itself with the one sentence of what it answers.
  const goal = render(el('SectionPage', { topic: 'Plan', title: 'Recent', goal: 'What happened in the last 24 hours', wholeHref: '#' }, sec))
  assert.match(goal, /<\/header><p data-sr-sec-goal="">What happened in the last 24 hours<\/p>/)
})

// CI page draft, Got worse: a step failing for the first time had no bar before; it was drawn as a zero-width bar
// with no word for it.
test('compare bars share one scale and mark what is new', () => {
  const s = html('CompareBars', {
    items: [
      { key: 'a', name: 'check', now: 80, before: 10 },
      { key: 'b', name: 'TestX', now: 40, before: null },
    ],
    more: { count: 3, href: '#f' },
  })
  assert.match(s, /width:100%.*width:12\.5%/)
  assert.match(s, /title="TestX">TestX<\/b><span data-sr-plan-chip="warn">new<\/span>/)
  assert.match(s, /data-zero=""/)
  assert.match(s, /\+700%/)
  assert.match(s, />3 more got worse</)
})

// CI page draft at 390: test names like TestNoNewNameIsExported wrapped letter by letter; they break only at words.
test('a failed test name breaks only where a word starts', () => {
  const s = html('StepGroup', {
    name: 'platform',
    scale: 10,
    steps: [{ key: 's', name: 'test-api', now: 5, before: null, tests: [{ name: 'TestNoNewName', now: 2, before: 1 }], defaultOpen: true }],
  })
  assert.match(s, /Test<wbr\/>No<wbr\/>New<wbr\/>Name/)
  assert.match(s, /aria-expanded="true"/)
  assert.match(s, />new</)
  assert.match(s, /5 failed steps · was 0/)
})

// CI page draft, Pipelines: a row with nothing under it was a button that did nothing.
test('a reading row opens only when it has detail', () => {
  const cells = [{ key: 'ok', value: '93%', delta: '-2.5', deltaTone: 'worse', share: 0.5 }]
  const plain = html('ReadingRow', { name: 'p', cells })
  assert.match(plain, /<div data-sr-reading-row=""/)
  assert.doesNotMatch(plain, /aria-expanded/)
  assert.match(plain, /data-d="worse">-2\.5</)
  assert.match(html('ReadingRow', { name: 'p', cells, detail: 'd' }), /<button data-sr-reading-row="" type="button" aria-expanded="false"/)
  const rows = html('ReadingRows', { columns: [{ key: 'ok', label: 'Success', width: '118px' }] }, 'x')
  assert.match(rows, /--sr-rows:9px minmax\(170px, 1\.5fr\) 118px/)
})

// CI page draft, Merge flow: the stops with no readout yet said nothing rather than "not measured".
test('a stop not measured says so and its link is dashed', () => {
  const s = html('FlowRiver', {
    stops: [
      { key: 'r', name: 'ready', value: null, note: 'no readout', arrived: { label: 'in', value: null } },
      { key: 'm', name: 'main', value: 17, note: 'behind' },
    ],
  })
  assert.match(s, /data-w="none".*data-none="">not measured<.*in: <span>not measured<\/span>/)
  assert.match(s, /<b>17<\/b>/)
})

// Task m_01M92R02MSKK8X2G1NRDYJPX1R (LANE-FACE2-LIVE): a row nobody's record ties to anyone must not read as moving,
// and the plan row carries the line under it only when given one.
test('activity says not measured when no record names a doer; a plan row draws it under the row', async () => {
  const { Activity } = await import(pathToFileURL(join(out, 'data-display', 'Activity.js')).href)
  const none = render(React.createElement(Activity, { state: 'none', what: 'no commit names LANE-X' }))
  assert.match(none, /data-sr-activity="none".*aria-label="not measured".*no commit names LANE-X/)
  assert.doesNotMatch(none, /moving|<b>/)
  const moving = render(React.createElement(Activity, { state: 'moving', who: 'ui-design', what: 'commit', ago: '2m' }))
  assert.match(moving, /data-sr-activity="moving".*<b>ui-design<\/b>.*>moving<.*>commit<.*>2m ago</)
  const row = html('PlanRow', { state: 'progress', name: 'n', activity: 'A' })
  assert.match(row, /<\/button><div data-sr-plan-activity="">A<\/div>/)
  assert.doesNotMatch(html('PlanRow', { state: 'progress', name: 'n' }), /data-sr-plan-activity/)
})

// LANE-FACE2-LIVE, 2026-12-05: at 768 a long stage chip took the whole name cell and the item's name was gone.
test('a chip gives way to the name and keeps its whole text in title', async () => {
  const { readFileSync } = await import('node:fs')
  assert.match(html('PlanChip', { title: 'the whole reason' }, 'short'), /<span data-sr-plan-chip="quiet" title="the whole reason">short<\/span>/)
  const css = readFileSync(new URL('../src/styles/patterns.css', import.meta.url), 'utf8')
  assert.match(css, /\[data-sr-plan-name\] > b \{\s*min-width: min\(50%, 14em\);/)
  assert.match(css, /\[data-sr-plan-name\] > \[data-sr-plan-chip\] \{\s*flex: 0 1 auto;\s*min-width: 0;[^}]*text-overflow: ellipsis;/)
})

// LANE-FACE2-STAGES, task m_01M939YZFT, 2026-12-05: the plan page's share by release stage. An item set that releases
// nothing must not read 0% (it is not measured there), and what the counts leave out is said, not folded in.
test('a stage with nothing to count is not measured, never 0%; what is left out is listed', () => {
  const s = html('StageBars', {
    stages: [
      { key: 'main', label: 'At main', value: 6, of: 7, sub: '46 of 47 commits' },
      { key: 'stg', label: 'At STG', value: 0, of: null },
      { key: 'prod', label: 'At PROD', value: 0, of: 0 },
      { key: 'done', label: 'Done', value: 1, of: 8, apart: true },
    ],
    apart: [{ key: 'nr', count: 2, text: 'release nothing' }],
  })
  assert.match(s, /data-sr-stage="main".*<b>86%<\/b> 6 of 7.*46 of 47 commits/)
  assert.match(s, /data-sr-stage="stg" data-nm="".*aria-label="not measured".*<b>not measured<\/b>/)
  // Measured and empty: 0 of 0 reads 0%, with no bar drawn.
  assert.match(s, /data-sr-stage="prod"><span data-sr-stage-l="">At PROD<\/span><span data-sr-stage-bar="" role="img" aria-label="0%: 0 of 0"><\/span>/)
  assert.match(s, /data-sr-stage="done" data-apart=""/)
  assert.match(s, /data-sr-stages-apart=""><li><b>2<\/b> release nothing<\/li>/)
})

// Its control: a run is drawn from main to its furthest stop on the clock, a stop not reached is left out, and only
// the newest run is solid. A row with no run says why.
test('a commit is a run main → STG → PROD on the clock; a stop not reached is not drawn', () => {
  const h = 3_600_000
  const s = html('DeliveryRhythm', {
    from: 0, to: 10 * h, ticks: [{ at: 5 * h, label: '5' }], end: 'now',
    rows: [
      { key: 'a', name: 'A', id: 'I1', state: 'done', runs: [{ main: 1 * h, stg: 2 * h, prod: 3 * h }, { main: 5 * h, stg: 6 * h }], stops: [{ at: 'main', text: '5:00' }, { at: 'stg', text: '6:00' }] },
      { key: 'b', name: 'B', runs: [], quiet: 'no commit in the window' },
    ],
    phoneFirst: 1,
  })
  assert.match(s, /data-sr-run="prod" style="left:10%;width:20%"><i data-at="main"><\/i><i data-at="stg" style="left:50%"><\/i><i data-at="prod" style="left:100%"><\/i>/)
  assert.match(s, /data-sr-run="stg" data-newest="" style="left:50%;width:10%"><i data-at="main"><\/i><i data-at="stg" style="left:100%"><\/i><\/span>/)
  assert.equal(count(s, /data-newest/g), 1)
  assert.match(s, /data-sr-rhythm-row="progress" data-quiet="" data-later="">.*no commit in the window/)
  assert.match(s, />main 5:00<.*>STG 6:00</)
  assert.match(s, /data-sr-rhythm-more="">1 more</)
})

// LANE-FACE2-STAGES, task m_01M939YZFT review, 2026-12-05: at 768 the tick "Dec 5" ran into the end label
// "now 10:31 AM". A tick close to the end is never drawn, one near it only on a wide track; its control is a tick far
// from the end, drawn as before.
test('a tick close to the end label is hidden, one near it only on narrow tracks, others as they were', () => {
  const s = html('DeliveryRhythm', {
    from: 0, to: 100, ticks: [{ at: 20, label: 'far' }, { at: 80, label: 'near' }, { at: 95, label: 'close' }], end: 'now',
    rows: [],
  })
  assert.match(s, /<i style="left:20%">far<\/i>/)
  assert.match(s, /<i style="left:80%" data-near-end="">near<\/i>/)
  assert.match(s, /<i style="left:95%" data-close-end="">close<\/i>/)
})

// LANE-FACE2-ROUNDS, task m_01M93DQ207, 2026-12-05: 10-cockpit's R1 ended with 6 items carried into R2; the track has
// to say how many went over, mark the round going on, and on a phone open only the round picked.
test('rounds on one track: the link says what went over, now is marked, the picked round is the one open', () => {
  const s = html('RoundTrack', {
    rounds: [
      { key: 'R1', when: 'past', tag: 'R1', name: 'one', href: '#r1', main: { value: '100%', label: 'done' }, bar: [{ state: 'done', n: 5 }, { state: 'carry', n: 6 }], lines: ['5 done · 6 carried to R2'], step: { label: 'R1', sub: '5 done' } },
      { key: 'R2', when: 'now', tag: 'R2 · now', name: 'two', step: { label: 'R2 now', sub: '13%' } },
      { key: 'next', when: 'next', tag: 'Next', name: 'not scheduled', main: { value: 5, label: 'candidates' }, step: { label: 'Next' } },
    ],
    links: ['6 →', null],
    picked: 'R1',
  })
  assert.equal(count(s, /aria-current="page"/g), 2)
  assert.match(s, /data-sr-round="past" aria-current="page"><a href="#r1">/)
  assert.match(s, /data-sr-rounds-link="" aria-hidden="true"><i><\/i><span>6 →<\/span>/)
  assert.match(s, /data-sr-round-bar="" role="img" aria-label="5 done, 6 carry"/)
  assert.match(s, /data-sr-round="next"><div>/)
})
