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

test('causes: three open, the rest folded', () => {
  const { shown, folded } = splitCauses([1, 2, 3, 4, 5])
  assert.deepEqual(shown, [1, 2, 3])
  assert.deepEqual(folded, [4, 5])
  assert.deepEqual(splitCauses(undefined), { shown: [], folded: [] })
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
    causes: ['a', 'b', 'c', 'd'].map((t) => ({ text: t, status: 'degraded' })),
  })
  assert.match(html, /<p data-sr-answer-reason="">Release window held by stg<\/p>/)
  assert.match(html, /<span>As of 10:42 CST<\/span><span>GET \/api\/v1\/status<\/span>/)
  assert.match(html, /<button[^>]*data-slot="button"[^>]*>Refresh<\/button>/)
  // 2026-12-02, design fix: the primary action was the glass default variant with a glow; every action is now the
  // same outline capsule and only the primary carries the accent marker.
  assert.doesNotMatch(html, /data-variant="default"/)
  assert.doesNotMatch(html, /data-sr-answer-primary=""[^>]*>Refresh</)
  assert.match(html, /<a href="#releases"[^>]*data-variant="outline"[^>]*data-sr-answer-primary=""[^>]*>Open Releases<\/a>/)
  assert.equal((html.match(/data-sr-answer-cause="degraded"/g) ?? []).length, 3)
  assert.match(html, /aria-expanded="false"[^>]*>1 more<\/button>/)
})
