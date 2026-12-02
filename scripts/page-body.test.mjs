// PageBody (0.87.0, Console layout rules v0 §4.2). Compiled like page-answer.test.mjs: the package's own tsc into a
// private dist.tmp-test-* directory, extensionless imports resolved, rendered with react-dom/server.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-body-${process.pid}`)
let React, renderToStaticMarkup, PageBody

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-body-')) throw err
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
  ;({ PageBody } = await import(pathToFileURL(join(out, 'layout/PageBody.js')).href))
})

after(() => rmSync(out, { recursive: true, force: true }))

const render = (props, child = 'x') => renderToStaticMarkup(React.createElement(PageBody, props, child))

// 2026-12-02, §4.2: the Console shell already has <main>; a second main landmark per page would be a duplicate.
test('a div by default, main only when asked', () => {
  assert.equal(render({}), '<div data-sr-page-body=""><div data-sr-page-body-inner="">x</div></div>')
  assert.match(render({ as: 'main', id: 'p', 'aria-label': 'CI' }), /^<main data-sr-page-body="" id="p" aria-label="CI">/)
})

// 2026-12-02, §4.2: content capped at 1280 and centred; side padding 16 / 20 / 24 by the body's own width.
test('the cap, the centring and the three paddings are in patterns', () => {
  const css = readFileSync(join(repoRoot, 'src/styles/patterns.css'), 'utf8')
  const inner = css.match(/\[data-sr-page-body-inner\] \{([^}]*)\}/)[1]
  assert.match(inner, /max-width: 1280px;/)
  assert.match(inner, /margin-inline: auto;/)
  assert.match(inner, /padding-inline: 24px;/)
  assert.match(css, /@container \(max-width: 1279px\) \{ \[data-sr-page-body-inner\] \{ padding-inline: 20px; \} \}/)
  assert.match(css, /@container \(max-width: 767px\) \{ \[data-sr-page-body-inner\] \{ padding-inline: 16px; \} \}/)
})
