// The lines' ledgers by goal (2026-12-04, task m_01M8ZQEBCEFD9T59M2H5N616BR from the foundation line): on PROD a line's
// item text sat only in a hover title (no hover on a phone), items were not under their goals, and the platform's
// headline and review age were not on the page. Compiled like page-body.test.mjs and rendered with react-dom/server.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-goals-${process.pid}`)
let React, renderToStaticMarkup, LinesLedger, byGoal

registerHooks({
  resolve(specifier, context, next) {
    // Ledger.tsx imports its stylesheet for the bundler; here it is nothing.
    if (specifier.endsWith('.css')) return { url: 'data:text/javascript,', shortCircuit: true }
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-goals-')) throw err
      try {
        return next(`${specifier}.js`, context)
      } catch {
        return next(`${specifier}/index.js`, context)
      }
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  React = await import('react')
  ;({ renderToStaticMarkup } = await import('react-dom/server'))
  ;({ LinesLedger } = await import(pathToFileURL(join(out, 'linesledger/LinesLedger.js')).href))
  ;({ byGoal } = await import(pathToFileURL(join(out, 'linesledger/model.js')).href))
})
after(() => rmSync(out, { recursive: true, force: true }))

const T = '2026-12-03T20:00:00Z'
const item = (id, parent, extra = {}) => ({ id: `L/${id}`, kind: 'item', title: `title ${id}`, text: `text of ${id}`, parent, standards: [], work: [], version: 1, since: T, status: 'pending', status_reason: 'reason', evidence: [], ...extra })
const detail = (items, goals = [item('G1', undefined, { kind: 'goal' }), item('G2', undefined, { kind: 'goal' })]) =>
  ({ id: 'L', goal: 'g', goals, standards: [], items, refs: [], computed_at: T })
const line = extra => ({ id: 'L', goal: 'g', counts: { pending: 1 }, unmeasured: 0, last_evidence_at: T, ...extra })
const render = (d, lines = [line()]) => renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines }, selected: 'L', onSelect() {}, detail: d }))

test('items stand under their goals, in the goals\' order; the rest under "Not under a goal"', () => {
  const g = byGoal([item('G1'), item('G2')], [item('I1', 'L/G2'), item('I2', 'L/G1'), item('I3'), item('I4', 'L/G9')])
  assert.deepEqual(g.map(x => [x.goal?.id ?? null, x.items.map(i => i.id)]), [['L/G1', ['L/I2']], ['L/G2', ['L/I1']], [null, ['L/I3', 'L/I4']]])
  const html = render(detail([item('I1', 'L/G2'), item('I2', 'L/G1'), item('I3')]))
  const at = s => html.indexOf(s)
  assert.ok(at('G1 title G1') < at('title I2') && at('title I2') < at('G2 title G2') && at('G2 title G2') < at('title I1') && at('title I1') < at('Not under a goal') && at('Not under a goal') < at('title I3'))
  assert.equal((html.match(/<details class="g2-group" open="">/g) ?? []).length, 3)
})

// Control for the case above: a line with no goals keeps one table of its items, with no group around it.
test('control: a line with no goals draws its items without a goal title', () => {
  const html = render(detail([item('I1')], []))
  assert.match(html, /Not under a goal/)
  assert.doesNotMatch(html, /G1 title/)
})

test('an item\'s text is in the cell, not only a hover title', () => {
  const html = render(detail([item('I1', 'L/G1')]))
  assert.match(html, />text of I1</)
  assert.doesNotMatch(html, /title="text of I1"/)
})

// Platform 671b373e: progress is null for every item with no commits to count (waits, notes, unmeasured), so a null adds
// no word of its own; the item's state word (boundary, info, unmeasured) already says it.
test('an item\'s progress is the platform\'s x/y with a bar; null or absent adds nothing beside its state', () => {
  const html = render(detail([item('I1', 'L/G1', { progress: { done: 7, total: 12, unit: 'commits_on_prod' } }), item('I2', 'L/G1', { progress: null, status: 'boundary' }), item('I3', 'L/G1')]))
  assert.match(html, /7\/12 commits on PROD/)
  assert.match(html, /role="meter" aria-valuemin="0" aria-valuemax="12" aria-valuenow="7"/)
  assert.doesNotMatch(html, />unmeasured</)
  assert.equal((html.match(/role="meter"/g) ?? []).length, 1)
})

// 2026-12-06, I94 review of 0.115.0: the bar was drawn from commits (2214/2520, ~90%) beside words saying 52.4% done,
// two numbers in one row. The bar is the platform's share; commits are said in words only. Same day, I94 again:
// delivery and verification read apart, so the share and bar are items delivered of all (percent_delivered), not
// percent_done, which mixes in verification.
test('a goal\'s rollup is its bar and words; without one the group counts its open items', () => {
  const goals = [item('G1', undefined, { kind: 'goal', rollup: { items_done: 3, items_open: 8, items_unknown: 2, commits_done: 22, commits_total: 40, percent_done: 60, items_total: 13, items_delivered: 4, percent_delivered: 30.8 } }), item('G2', undefined, { kind: 'goal' })]
  const html = render(detail([item('I1', 'L/G1'), item('I2', 'L/G2')], goals))
  assert.match(html, /4 of 13 delivered · 30\.8% · 22\/40 commits on PROD · items 3 done · 8 open · 2 unmeasured/)
  assert.match(html, /aria-valuemax="100" aria-valuenow="30.8"/)
  assert.doesNotMatch(html, /aria-valuenow="60"|60% done/)
  assert.doesNotMatch(html, /aria-valuemax="40"/)
  assert.match(html, /1 open item</)
})

test('the line list says the platform\'s headline and how long since the line reviewed itself', () => {
  const lines = [
    line({ id: 'A', headline: { id: 'A/I12', title: 'walls not tied to a law', status: 'warn', status_reason: 'waited past 2026-12-03T18:52:00Z' }, last_review_at: null, review_age_days: null }),
    line({ id: 'B', headline: null, last_review_at: T, review_age_days: 1 }),
    line({ id: 'C', review_age_days: 9, last_review_at: T, rollup: { items_done: 1, items_open: 2, items_unknown: 0, commits_done: 5, commits_total: 8, percent_done: 90, items_total: 3, items_delivered: 1, percent_delivered: 33.3 } }),
  ]
  const html = renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines }, selected: '', onSelect() {}, detail: null }))
  assert.match(html, /walls not tied to a law/)
  assert.match(html, /warn · waited past Dec 3, 12:52 CST/)
  assert.match(html, /never reviewed itself/)
  assert.match(html, /nothing waiting/)
  assert.match(html, /<span class="g2-warn"[^>]*>reviewed 9 d ago/)
  assert.match(html, /<span class="g2-pending"[^>]*>reviewed 1 d ago/)
  assert.match(html, /1 of 3 delivered · 33\.3%/)
  assert.match(html, /5\/8 commits on PROD/)
  assert.match(html, /aria-valuemax="100" aria-valuenow="33.3"/)
  assert.doesNotMatch(html, /aria-valuemax="8"/)
})

// Control for the two cases above: with no percent_delivered (items not read yet) no bar is drawn, not one from
// commits nor from percent_done; the counts and commits are still said.
test('control: a rollup without percent_delivered draws no bar', () => {
  const goals = [item('G1', undefined, { kind: 'goal', rollup: { items_done: 3, items_open: 8, commits_done: 22, commits_total: 40, items_unread: 1, percent_done: 50, items_total: 12, items_delivered: 4, percent_delivered: null } })]
  const html = render(detail([item('I1', 'L/G1')], goals))
  assert.match(html, /4 of 12 delivered · 22\/40 commits on PROD/)
  assert.doesNotMatch(html, /role="meter"/)
})

// 2026-12-04, review of 0.100.0: a phone card with an item's whole text (up to ~700 characters on PROD) ran several
// screens. A long text folds to its first lines and opens in place; a short one stays plain.
test('a long item text folds and opens in place; a short one stays plain', () => {
  const long = 'x'.repeat(300)
  const html = render(detail([item('I1', 'L/G1', { text: long }), item('I2', 'L/G1', { text: 'short text' })]))
  assert.match(html, new RegExp(`<details class="g2-fold g2-pending"><summary>${long}</summary></details>`))
  assert.match(html, /<span class="g2-pending">short text<\/span>/)
})

// 2026-12-04, ask m_01M8ZS9EJP7QAW02WZJNT1J7RT from the Console line: the reason said what a wait is for and until
// when, but not since when nor who is told past it, so a reader could not tell whose wait it is.
test('a wait with a deadline says since when and who is told past it', () => {
  const html = render(detail([item('I1', 'L/G1', { status: 'boundary', wait: { what: 'x', since: '2026-12-02T15:50:00Z', max_minutes: 60, escalate_to: 'company-coordinator' } })]))
  assert.match(html, /since [^<]*· past it: company-coordinator/)
})

// Control for the case above: a wait without a deadline (waiting_on only) adds nothing beyond the reason.
test('control: waiting_on alone adds no since line', () => {
  const html = render(detail([item('I1', 'L/G1', { status: 'boundary', waiting_on: 'Owner' })]))
  assert.doesNotMatch(html, /past it:/)
  assert.doesNotMatch(html, />since /)
})

// ISSUE-126 (2026-12-04): the north star and its ladder had no view; the read gives each rung a computed state and
// names the next one. The next rung is open and marked; the rest fold; no overall percentage is drawn.
const rung = (id, extra = {}) => ({ id, title: `title ${id}`, accumulates: 'a', breakthrough: 'b', items: [], state: { status: 'unknown', status_reason: 'unmeasured: no audit conclusion and no ledger item linked', evidence: [] }, rollup: { items_done: 0, items_open: 0 }, linked: [], ...extra })
const star = (next = 'R2') => ({ statement: 'the goal', ideal: 'i', next, computed_at: T, rungs: [
  rung('R1', { state: { status: 'ok', status_reason: 'the audit concluded 达到', evidence: [] } }),
  rung('R2', { state: { status: 'pending', status_reason: 'not yet audited', evidence: [] }, linked: [item('I1', undefined, { progress: { done: 1, total: 4, unit: 'commits_on_prod' } })], rollup: { items_done: 0, items_open: 1, commits_done: 1, commits_total: 4 } }),
  rung('R3'),
] })
const renderStar = (extra) => renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines: [line()] }, selected: '', onSelect() {}, detail: null, ...extra }))

test('the north star: rungs in order, only the next one open, its rollup as a bar, the reason said once', () => {
  const html = renderStar({ northStar: star() })
  assert.ok(html.indexOf('R1 title R1') < html.indexOf('Next · R2 title R2') && html.indexOf('Next · R2') < html.indexOf('R3 title R3'))
  assert.equal((html.match(/<details class="g2-group" open="">/g) ?? []).length, 1)
  assert.match(html, /aria-valuenow="1"[^>]*aria-label="1 of 4"|aria-label="1 of 4"/)
  assert.doesNotMatch(html, /unmeasured · unmeasured/)
  assert.doesNotMatch(html, />[^<]*\d+\s?%[^<]*</)
})

// Control for the case above: a host that passes no north star (an older platform) draws none; a failed read says why.
test('control: no northStar prop draws no north star; an error is said in its place', () => {
  assert.doesNotMatch(renderStar({}), /North star/)
  assert.match(renderStar({ northStarError: 'HTTP 404' }), /The north star could not be read: HTTP 404/)
})

// The platform's share (5-approvals 8ed865fe: a share on every rollup, all lines' rollup on the list read; the old
// Ledgers page drew bars only and no overall share, while the plan page said one, 2026-12-05). I94, 2026-12-06: the
// share is items delivered of all (percent_delivered); percent_done is neither said nor drawn.
const rollup = extra => ({ items_done: 9, items_open: 12, items_unknown: 4, items_not_started: 2, commits_done: 367, commits_total: 374, percent_done: 39.1, rule: 'items-v3: done of done, open and not started', items_total: 27, items_delivered: 11, percent_delivered: 40.7, ...extra })

test('all lines\' rollup stands above the table with items delivered of all and the share', () => {
  const html = renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines: [line()], rollup: rollup() }, selected: '', onSelect() {}, detail: null }))
  assert.match(html, /aria-label="All lines"/)
  assert.match(html, /11 of 27 delivered · 40\.7% · 367\/374 commits on PROD · items 9 done · 12 open · 2 not started · 4 unmeasured/)
  assert.match(html, /aria-valuemax="100" aria-valuenow="40.7"/)
  assert.doesNotMatch(html, /39\.1|% done/)
  assert.ok(html.indexOf('All lines') < html.indexOf('<table'))
})

test('a line\'s row and its goals say items delivered of all', () => {
  const g = item('G1', undefined, { kind: 'goal', rollup: rollup({ items_total: 4, items_delivered: 2, percent_delivered: 50, commits_total: 0 }) })
  const html = render({ ...detail([item('I1', 'L/G1')], [g]), rollup: rollup() }, [line({ rollup: rollup({ items_total: 8, items_delivered: 1, percent_delivered: 12.5 }) })])
  assert.match(html, /1 of 8 delivered · 12\.5%/)
  assert.match(html, /2 of 4 delivered · 50% · items 9 done/)
  assert.match(html, /11 of 27 delivered · 40\.7% · 367\/374/)
})

// Control: with no items_total (an older platform) nothing about delivery is said and no bar drawn; with no
// lines.rollup no total.
test('control: no items_total, no delivered words and no bar; no lines.rollup, no total', () => {
  const html = render({ ...detail([item('I1', 'L/G1')]), rollup: rollup({ items_total: undefined, items_unread: 3 }) }, [line({ rollup: rollup({ items_total: undefined }) })])
  assert.doesNotMatch(html, /delivered|% done|role="meter"/)
  assert.doesNotMatch(html, /aria-label="All lines"/)
  assert.match(html, /3 not read yet/)
})

// Ledgers as the plan's landing page (10-cockpit/I38, task m_01M973K3KZB1C4SJ9X08VK8YW8): a line's name leads to the
// host's page of that line, and the line still opens here (its items under goals were the page's before; never lost).
test('with lineHref a line\'s name links to its page and "Items here" still opens it on this page', () => {
  const html = renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines: [line()] }, selected: '', onSelect() {}, detail: null, lineHref: id => `#brief?preset=plan&line=${id}` }))
  assert.match(html, /<a class="g2-link" href="#brief\?preset=plan&amp;line=L">/)
  assert.match(html, /<button type="button" class="g2-open-here" aria-pressed="false" aria-label="Items here: L">Items here<\/button>/)
})

// Control: without lineHref (City, an older host) the name is the opener, as before, and no link is drawn.
test('control: without lineHref the line\'s name opens it here and nothing links away', () => {
  const html = renderToStaticMarkup(React.createElement(LinesLedger, { lines: { lines: [line()] }, selected: '', onSelect() {}, detail: null }))
  assert.doesNotMatch(html, /href="#brief/)
  assert.doesNotMatch(html, /g2-open-here/)
  assert.match(html, /<button class="g2-link"/)
})
