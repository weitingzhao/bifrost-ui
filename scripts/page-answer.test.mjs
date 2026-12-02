// PageAnswer (0.85.0, Console layout rules v0 §4.1 · §4.8 · §4.9). The library has no DOM test runner; this compiles
// src with the package's own tsc into a private dist.tmp-* directory, resolves its extensionless imports, and renders
// with react-dom/server.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-${process.pid}`)
let React, renderToStaticMarkup, PageAnswer, pageAnswerState, splitCauses

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-')) throw err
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
  ;({ PageAnswer } = await import(pathToFileURL(join(out, 'layout/PageAnswer.js')).href))
  ;({ pageAnswerState, splitCauses } = await import(pathToFileURL(join(out, 'layout/pageAnswerModel.js')).href))
})

after(() => rmSync(out, { recursive: true, force: true }))

const render = (props) => renderToStaticMarkup(React.createElement(PageAnswer, props))

// 2026-12-02, Console layout rules v0 §4.9: a page whose answer is not read must never show ok. Each non-ready view is
// unknown with the grey lamp, whatever status the host passed.
test('a non-ready page is unknown, never ok', () => {
  for (const view of ['loading', 'failed', 'signedout', 'notwired']) {
    const s = pageAnswerState({ status: 'ok', answer: 'All good', view })
    assert.equal(s.status, 'unknown', view)
    assert.equal(s.lamp, 'unknown', view)
    assert.equal(s.alert, false, view)
  }
  assert.equal(pageAnswerState({ view: 'failed' }).sentence, 'Couldn’t load')
  assert.equal(pageAnswerState({ view: 'notwired' }).sentence, 'Not wired yet')
  assert.equal(pageAnswerState({ view: 'loading' }).sentence, null)
  // No sentence at all is unknown too, not the status that came with it.
  assert.equal(pageAnswerState({ status: 'ok' }).status, 'unknown')
})

// 2026-12-02, §4.8: four words, the bar only on degraded and failing; stale keeps the answer and notes the refresh.
test('status words, the alert bar and stale', () => {
  assert.equal(pageAnswerState({ status: 'failing', answer: 'x' }).lamp, 'fail')
  assert.equal(pageAnswerState({ status: 'failing', answer: 'x' }).alert, true)
  assert.equal(pageAnswerState({ status: 'degraded', answer: 'x' }).alert, true)
  assert.equal(pageAnswerState({ status: 'ok', answer: 'x' }).alert, false)
  const stale = pageAnswerState({ status: 'degraded', answer: '2 lines stopped', view: 'stale' })
  assert.equal(stale.status, 'degraded')
  assert.equal(stale.sentence, '2 lines stopped')
  assert.equal(stale.staleNote, 'Couldn’t refresh')
})

// 2026-12-02, UI department folding rule: a failing or degraded cause is never folded; only unknown, info and plain
// causes beyond the open slots fold.
test('causes: failing and degraded always open, the lighter ones fill three slots and fold', () => {
  const c = (status, i) => ({ status, text: `${status} ${i}` })
  const five = [0, 1, 2, 3, 4].map((i) => c('degraded', i))
  assert.deepEqual(splitCauses(five), { shown: five, folded: [] })
  const mixed = [c('unknown', 0), c('failing', 1), c('unknown', 2), c('failing', 3), c('unknown', 4), c('unknown', 5)]
  const { shown, folded } = splitCauses(mixed)
  assert.deepEqual(shown.map((x) => x.text), ['unknown 0', 'failing 1', 'failing 3'])
  assert.deepEqual(folded.map((x) => x.text), ['unknown 2', 'unknown 4', 'unknown 5'])
  const plain = [1, 2, 3, 4, 5].map((i) => ({ text: String(i) }))
  assert.deepEqual(splitCauses(plain).shown.length, 3)
  assert.deepEqual(splitCauses(undefined), { shown: [], folded: [] })
})

test('the fold as drawn: 5 degraded all open; 2 failing + 4 unknown → 3 open, "3 more"', () => {
  const degraded = render({ answer: 'x', status: 'degraded', causes: [0, 1, 2, 3, 4].map((i) => ({ status: 'degraded', text: `d${i}` })) })
  assert.equal((degraded.match(/data-sr-answer-cause="degraded"/g) ?? []).length, 5)
  assert.doesNotMatch(degraded, /data-sr-answer-fold/)
  const mixed = render({
    answer: 'x',
    status: 'failing',
    causes: [
      { status: 'failing', text: 'f0' }, { status: 'failing', text: 'f1' },
      ...[0, 1, 2, 3].map((i) => ({ status: 'unknown', text: `u${i}` })),
    ],
  })
  assert.equal((mixed.match(/data-sr-answer-cause="failing"/g) ?? []).length, 2)
  assert.equal((mixed.match(/data-sr-answer-cause="unknown"/g) ?? []).length, 1)
  assert.match(mixed, /aria-expanded="false"[^>]*>3 more<\/button>/)
})

// 2026-12-02, §4.1: the sentence is the page's h1 (level configurable) and the section is named by it; the lamp's text
// is the visible status word with a hidden "Status:".
test('the answer is the page heading and the lamp has its word', () => {
  const html = render({ id: 'sys', answer: '3 services failing', status: 'failing' })
  assert.match(html, /<section id="sys" aria-labelledby="sys-answer" data-sr-answer="failing" data-sr-tone="failing" data-sr-answer-alert=""/)
  assert.match(html, /<h1 id="sys-answer" data-sr-answer-sentence="">3 services failing<\/h1>/)
  // 0.86.0: the word is a StatusChip (lamp dot + word).
  assert.match(
    html,
    /<span class="sr-only">Status: <\/span><span data-sr-chip="" data-sr-tone="failing"><span data-sr-chip-dot="" aria-hidden="true"><\/span><span data-sr-chip-text="">failing<\/span><\/span>/,
  )
  assert.match(render({ answer: 'x', status: 'ok', level: 2 }), /<h2 id="[^"]+" data-sr-answer-sentence="">x<\/h2>/)
})

test('loading draws a skeleton and keeps a heading for screen readers', () => {
  const html = render({ answer: 'Reading the system', status: 'ok', view: 'loading' })
  assert.match(html, /aria-busy="true"/)
  assert.match(html, /data-sr-answer="unknown"/)
  assert.match(html, /<span class="sr-only">Reading the system<\/span><span data-sr-answer-skeleton="" aria-hidden="true"><\/span>/)
  assert.doesNotMatch(html, /data-sr-chip-text="">ok/)
})

test('as of, source, actions and folded causes', () => {
  const html = render({
    answer: '2 things wait for you',
    status: 'degraded',
    reason: 'Release window held by stg',
    asOf: '10:42 CST',
    source: 'GET /api/v1/status',
    actions: [{ label: 'Refresh', onClick: () => {} }, { label: 'Open Releases', href: '#releases', primary: true }],
    causes: ['a', 'b', 'c', 'd'].map((t) => ({ text: t, status: 'unknown' })),
  })
  assert.match(html, /<p data-sr-answer-reason="">Release window held by stg<\/p>/)
  assert.match(html, /<span>As of 10:42 CST<\/span><span>GET \/api\/v1\/status<\/span>/)
  assert.match(html, /<button[^>]*data-slot="button"[^>]*>Refresh<\/button>/)
  // 2026-12-02, design fix: the primary action was the glass default variant with a glow; every action is now the
  // same outline capsule and only the primary carries the accent marker.
  assert.doesNotMatch(html, /data-variant="default"/)
  assert.doesNotMatch(html, /data-sr-answer-primary=""[^>]*>Refresh</)
  assert.match(html, /<a href="#releases"[^>]*data-variant="outline"[^>]*data-sr-answer-primary=""[^>]*>Open Releases<\/a>/)
  assert.equal((html.match(/data-sr-answer-cause="unknown"/g) ?? []).length, 3)
  assert.match(html, /aria-expanded="false"[^>]*>1 more<\/button>/)
})

// 2026-12-02, measured in headless Chrome on the Console theme: every ViewState strip lamp was transparent (1:1),
// because HealthLamp painted its dot with bg-lamp-* classes that need --color-lamp-* as Tailwind theme variables,
// which the Console does not declare. The dot now paints the lamp token inline (grey 5.91:1 dark, 4.63:1 light).
test('a HealthLamp dot paints its lamp token inline', async () => {
  const { HealthLamp } = await import(pathToFileURL(join(out, 'data-display/HealthLamp.js')).href)
  const dot = (lamp) => renderToStaticMarkup(React.createElement(HealthLamp, { lamp, variant: 'dot', title: lamp }))
  assert.match(dot('gray'), /style="background-color:var\(--color-lamp-gray\)"/)
  assert.match(dot('red'), /style="background-color:var\(--color-lamp-red\)"/)
  assert.match(dot('none'), /style="background-color:var\(--color-lamp-gray\)"/)
})

// 2026-12-02, same measurement: the outline action pill had a transparent border and a fill 1.07-1.25:1 against the
// card, so it had no visible edge. It now has a 1px rule of the page ink at 60% (3.55:1 light, 5.15:1 dark).
test('PageAnswer actions carry a visible 1px edge and no shadow', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(join(repoRoot, 'src/styles/patterns.css'), 'utf8')
  const pill = css.match(/:is\(\[data-sr-answer-actions\] > \[data-slot='button'\], \[data-slot='button'\]\[data-sr-action\]\) \{([^}]*)\}/)[1]
  assert.match(pill, /border: 1px solid color-mix\(in srgb, var\(--foreground\) 60%, transparent\);/)
  const primary = css.match(/\[data-sr-answer-actions\] > \[data-sr-answer-primary\] \{([^}]*)\}/)[1]
  assert.match(primary, /border-color:/)
  assert.match(primary, /box-shadow: none;/)
})

// 2026-12-02, measured in headless Chrome on the Console theme: ViewState's failed Retry drew Button's default variant
// (tinted glass with a glow), 28px tall with a transparent edge (1:1). With actionStyle="outline" its actions render
// the outlined pill PageAnswer's actions use (data-sr-action: 1px --foreground 60%, no shadow, 40px).
test('ViewState actionStyle="outline" renders the outlined action pill, never the default variant', async () => {
  const { ViewState } = await import(pathToFileURL(join(out, 'data-display/ViewState.js')).href)
  for (const kind of ['failed', 'stale']) {
    for (const layout of ['strip', 'block']) {
      const html = renderToStaticMarkup(React.createElement(ViewState, { kind, layout, onAction: () => {}, actionStyle: 'outline' }))
      assert.match(html, /<button[^>]*data-slot="button" data-variant="outline"[^>]*data-sr-action=""[^>]*>Retry<\/button>/, `${kind} ${layout}`)
      assert.doesNotMatch(html, /data-variant="default"/, `${kind} ${layout}`)
    }
  }
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(join(repoRoot, 'src/styles/patterns.css'), 'utf8')
  const pill = css.match(/:is\([^)]*\[data-slot='button'\]\[data-sr-action\]\) \{([^}]*)\}/)[1]
  assert.match(pill, /min-height: 40px;/)
  assert.match(pill, /border: 1px solid color-mix\(in srgb, var\(--foreground\) 60%, transparent\);/)
  assert.match(pill, /box-shadow: none;/)
})

// 2026-12-02: the outline Retry first shipped as ViewState's only look (61b4f952) and was held back, because Trade
// renders ViewState in hundreds of places and its Retry and strip height would have changed unseen. Without
// actionStyle the markup is what it was: the default variant on failed, outline elsewhere, no data-sr-action.
test('ViewState without actionStyle keeps its old button: default on failed, outline elsewhere, no data-sr-action', async () => {
  const { ViewState } = await import(pathToFileURL(join(out, 'data-display/ViewState.js')).href)
  const html = (kind, layout) => renderToStaticMarkup(React.createElement(ViewState, { kind, layout, onAction: () => {} }))
  for (const layout of ['strip', 'block']) {
    assert.match(html('failed', layout), /<button data-slot="button" data-variant="default" data-size="sm" class="[^"]*" type="button" title="Retry">Retry<\/button>/)
    assert.match(html('stale', layout), /<button data-slot="button" data-variant="outline" data-size="sm" class="[^"]*" type="button" title="Retry">Retry<\/button>/)
    for (const kind of ['failed', 'stale', 'filtered', 'signedout']) assert.doesNotMatch(html(kind, layout), /data-sr-action/)
  }
})
