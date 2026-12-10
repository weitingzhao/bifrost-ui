// StatusChip and the status words (0.86.0, Console layout rules v0 §4.8). Compiled like page-answer.test.mjs: the
// package's own tsc into a private dist.tmp-test-* directory, extensionless imports resolved, rendered with
// react-dom/server.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-chip-${process.pid}`)
let React, renderToStaticMarkup, StatusChip, statusOfWord, statusWordOf, STATUS_WORDS, PAGE_ANSWER_LAMP, STATUS_LAMP

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-chip-')) throw err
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
  const mod = (p) => import(pathToFileURL(join(out, p)).href)
  ;({ StatusChip } = await mod('data-display/StatusChip.js'))
  ;({ statusWordOf, STATUS_WORDS, STATUS_LAMP } = await mod('data-display/statusWords.js'))
  ;({ statusOfWord } = await mod('city/world.js'))
  ;({ PAGE_ANSWER_LAMP } = await mod('layout/pageAnswerModel.js'))
})

after(() => rmSync(out, { recursive: true, force: true }))

const render = (props) => renderToStaticMarkup(React.createElement(StatusChip, props))

// 2026-12-02, §4.8: pages migrate their own words through one helper; nothing unrecognised may read as ok.
test('legacy words map to the four, anything else is unknown', () => {
  const cases = {
    warn: 'degraded', Warning: 'degraded', fail: 'failing', FAILED: 'failing', error: 'failing', critical: 'failing',
    blocked: 'failing', pass: 'ok', success: 'ok', ' healthy ': 'ok', ok: 'ok', info: 'info', unknown: 'unknown',
  }
  for (const [word, want] of Object.entries(cases)) assert.equal(statusWordOf(word), want, word)
  for (const word of ['', 'maybe', null, undefined]) assert.equal(statusWordOf(word), 'unknown', String(word))
})

// 2026-12-09 (m_01M9EPTYF2WWSTA2QX73V2XVT4): PROD #services showed a batch Dagster reported FAILURE as "last run
// unknown": the chip's table knew failure, the Ops one did not. One table now; both readings agree on every run state.
test("Dagster's run states read the same in both vocabularies", () => {
  const cases = {
    SUCCESS: ['ok', 'ok'], FAILURE: ['fail', 'failing'], failures: ['fail', 'failing'], CANCELED: ['warn', 'degraded'],
    CANCELING: ['pending', 'unknown'], QUEUED: ['pending', 'unknown'], STARTED: ['pending', 'unknown'], sideways: ['unknown', 'unknown'],
    constructor: ['unknown', 'unknown'],
  }
  for (const [word, want] of Object.entries(cases)) assert.deepEqual([statusOfWord(word), statusWordOf(word)], want, word)
})

// 2026-12-02: the words and lamps are defined once; PageAnswer reads the same table.
test('PageAnswer and StatusChip share one word table', () => {
  assert.deepEqual(STATUS_WORDS, ['ok', 'degraded', 'failing', 'unknown'])
  assert.equal(PAGE_ANSWER_LAMP, STATUS_LAMP)
})

test('a chip says its word, and a custom label still carries the word', () => {
  assert.equal(
    render({ status: 'warning' }),
    '<span data-sr-chip="" data-sr-tone="degraded"><span data-sr-chip-dot="" aria-hidden="true"></span><span data-sr-chip-text="">degraded</span></span>',
  )
  assert.match(render({ status: 'failed', children: 'Blocked' }), /<span class="sr-only">failing: <\/span><span data-sr-chip-text="">Blocked<\/span>/)
  assert.doesNotMatch(render({ status: 'info', children: 'track: core' }), /sr-only/)
  assert.match(render({ status: 'mystery' }), /data-sr-tone="unknown"/)
})

test('a link or button chip is marked for the 40px hit area', () => {
  assert.match(render({ status: 'ok', href: '#services' }), /^<a data-sr-chip="" data-sr-tone="ok" data-sr-chip-hit="" href="#services">/)
  assert.match(render({ status: 'ok', onClick: () => {} }), /^<button data-sr-chip="" data-sr-tone="ok" data-sr-chip-hit="" type="button">/)
  assert.doesNotMatch(render({ status: 'ok' }), /data-sr-chip-hit/)
})

// 2026-12-02, measured in headless Chrome: two rows of link chips 8px apart left the upper chip a 32px hit area,
// because the lower chip's 40px ::after covered its bottom 8px. Each interactive chip now keeps 8px above and below.
test('an interactive chip keeps the margin its 40px hit area needs', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(join(repoRoot, 'src/styles/patterns.css'), 'utf8')
  assert.match(css, /\[data-sr-chip-hit\] \{[^}]*margin-block: 8px;/)
  assert.match(css, /\[data-sr-chip-hit\]::after \{[^}]*height: 40px;/)
})

// 2026-12-02, Trade's dsListKit test (src/components/dsListKit.test.tsx) went red from 7576b47 on: it holds every
// rule that names a --sr-* variable to [data-sr-list] and wants each var(--sr-*) to carry a fallback, and PageAnswer
// and StatusChip named theirs --sr-answer-lamp / --sr-tone. The tone variable is --status-tone; no rule outside the
// list grammar may name a --sr-* variable.
test('only the list grammar names --sr-* variables', async () => {
  const { readFileSync } = await import('node:fs')
  const css = readFileSync(join(repoRoot, 'src/styles/patterns.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const offenders = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .map((m) => ({ sel: m[1].trim(), body: m[2] }))
    .filter((r) => /--sr-/.test(r.body) && !r.sel.split(',').every((s) => s.trim().startsWith('[data-sr-list]')))
    .filter((r) => !/^\[data-sr-(table|hscroll)\]|^(td|th)?\[data-sr-col/.test(r.sel))
    .map((r) => r.sel)
  assert.deepEqual(offenders.filter((s) => /answer|chip|tone|state|action|page-body/.test(s)), [])
  assert.doesNotMatch(css, /var\(--sr-tone\)/)
})
