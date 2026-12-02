// A state's reason the platform writes can carry a UTC time ("until 2026-12-04T03:12:00Z", 5-approvals/I1 on PROD,
// 2026-12-02): the page wrote it beside Chicago times. The view puts every full ISO time in it on the operator's clock.
// Compiled like ledger-sort.test.mjs: the package's own tsc into a private dist.tmp-test-* directory.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-linestime-${process.pid}`)
let onOperatorClock, operatorTime

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-linestime-')) throw err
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
  ;({ onOperatorClock } = await import(pathToFileURL(join(out, 'linesledger', 'model.js')).href))
  ;({ operatorTime } = await import(pathToFileURL(join(out, 'city', 'clock.js')).href))
})
after(() => rmSync(out, { recursive: true, force: true }))

test('a UTC time inside the reason reads on the operator clock', () => {
  const reason = 'waits on PROD record-rows 连续一天一致（12-02 21:12Z 首读） until 2026-12-04T03:12:00Z'
  assert.equal(onOperatorClock(reason, operatorTime), 'waits on PROD record-rows 连续一天一致（12-02 21:12Z 首读） until Dec 3, 21:12 CST')
  assert.equal(onOperatorClock('since 2026-12-02T15:00:09-06:00 and 2026-12-02T21:01:01.706173Z', operatorTime), 'since Dec 2, 15:00 CST and Dec 2, 15:01 CST')
})

// The control: words with no full ISO time (a date alone, a time a line wrote by hand) stay as written.
test('a reason without a full ISO time is left as the platform wrote it', () => {
  for (const s of ['the audit concluded 部分', 'waits on 攒进下一轮修法', 'released 2026-12-02', '12-02 21:12Z']) assert.equal(onOperatorClock(s, operatorTime), s)
})
