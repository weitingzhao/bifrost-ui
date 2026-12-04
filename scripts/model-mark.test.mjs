// ModelMark and the model names (0.99.0, 2026-12-03). Compiled like status-chip.test.mjs.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-model-${process.pid}`)
let React, renderToStaticMarkup, ModelMark, ModelTag, modelVendor, modelName

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-model-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  React = await import('react')
  ;({ renderToStaticMarkup } = await import('react-dom/server'))
  const mod = (p) => import(pathToFileURL(join(out, p)).href)
  ;({ ModelMark, ModelTag } = await mod('branding/ModelMark.js'))
  ;({ modelVendor, modelName } = await mod('branding/modelVendors.js'))
})

after(() => rmSync(out, { recursive: true, force: true }))

// 2026-12-03 Console request: each line's vendor is read from what the roster reports.
test('a vendor id, harness or model id names its vendor', () => {
  const cases = {
    claude: 'claude', 'claude-opus-5-5': 'claude', codex: 'openai', 'gpt-5.1-codex': 'openai', o3: 'openai',
    'qwen/qwen3.6-35b': 'qwen', 'opencode/qwen3-32b': 'qwen', 'deepseek-v3': 'deepseek',
    opencode: 'local', local: 'local', '': 'unknown', mystery: 'unknown',
  }
  for (const [id, want] of Object.entries(cases)) assert.equal(modelVendor(id), want, id)
})

// 2026-12-03: a version is shown only as the id states it; an unfamiliar id is not reworked.
test('a model id reads as model and version, or stays as written', () => {
  assert.equal(modelName('claude-opus-5-5'), 'Opus 5.5')
  assert.equal(modelName('claude-haiku-5-5-20260101'), 'Haiku 5.5')
  assert.equal(modelName('claude-sonnet-5'), 'Sonnet 5')
  assert.equal(modelName('gpt-5.1-codex'), 'GPT-5.1 Codex')
  assert.equal(modelName('qwen/qwen3.6-35b'), 'qwen3.6-35b')
  assert.equal(modelName(null), '')
})

// 2026-12-03: a mark standing alone is named; beside its written model it is not read twice.
test('the mark is named alone and silent beside its model name', () => {
  const alone = renderToStaticMarkup(React.createElement(ModelMark, { vendor: 'codex', size: 14 }))
  assert.match(alone, /data-model-mark="openai"/)
  assert.match(alone, /aria-label="OpenAI"/)
  const tag = renderToStaticMarkup(React.createElement(ModelTag, { model: 'claude-opus-5-5' }))
  assert.match(tag, /aria-hidden="true"/)
  assert.match(tag, />Claude </)
  assert.match(tag, />Opus 5\.5</)
  const bare = renderToStaticMarkup(React.createElement(ModelTag, { vendor: 'opencode', model: null }))
  assert.match(bare, /aria-label="Local"/)
})
