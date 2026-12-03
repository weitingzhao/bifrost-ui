// The hover menu's timing (LANE-UILOOK), compiled with the package's tsc and run against a mocked clock.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, mock, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-hover-menu-${process.pid}`)
let createHoverMenu
before(async () => {
  compileWithTsc(repoRoot, out)
  ;({ createHoverMenu } = await import(pathToFileURL(join(out, 'frame', 'hoverMenu.js')).href))
})
after(() => rmSync(out, { recursive: true, force: true }))

const item = (key, ms) => ({ getAttribute: (n) => (n === 'data-rest' ? key : n === 'data-rest-ms' ? ms ?? null : null) })
const mouse = (it) => ({ pointerType: 'mouse', item: it })
function make(t) {
  mock.timers.enable({ apis: ['setTimeout'] })
  t.after(() => mock.timers.reset())
  const log = []
  const aims = []
  const menu = createHoverMenu(() => ({ onOpenChange: (o) => log.push(o ? 'open' : 'close'), onRest: (i) => log.push(i.getAttribute('data-rest')), onBack: () => log.push('back'), onAim: (i) => aims.push(i?.getAttribute('data-rest') ?? '-') }))
  return { menu, log, aims, tick: (ms) => mock.timers.tick(ms) }
}

// 2026-12-03, LANE-UILOOK: the switcher opens on hover; with a 220ms wait that restarted on every movement, and the
// marks only moving after the page changed, it felt stuck behind the hand.
test('the mark moves at once, a sweep goes nowhere, a short stay goes once even while moving, leaving closes', (t) => {
  const { menu, log, aims, tick } = make(t)
  menu.triggerEnter('mouse'); tick(90); menu.sync(true)
  assert.deepEqual(log, ['open'])
  assert.equal(menu.holdsClick(), true)
  menu.move(mouse(item('a')))
  assert.deepEqual(aims, ['a'])
  tick(30); menu.move(mouse(item('b'))); tick(40); menu.move(mouse(item('b'))); tick(39)
  assert.deepEqual(log, ['open'])
  tick(1); menu.move(mouse(item('b'))); tick(1000)
  assert.deepEqual(log, ['open', 'b'])
  menu.leave('mouse'); tick(200); menu.enter(); tick(1000)
  assert.deepEqual(aims, ['a', 'b', '-'])
  assert.deepEqual(log, ['open', 'b'])
  menu.escape(); menu.leave('mouse'); tick(360)
  assert.deepEqual(log, ['open', 'b', 'back', 'close'])
})

test('a brush past the button, a finger, and a menu opened by a click are left alone', (t) => {
  const { menu, log, tick } = make(t)
  menu.triggerEnter('mouse'); tick(40); menu.leave('mouse'); tick(1000)
  menu.triggerEnter('touch'); tick(1000)
  menu.sync(true); menu.leave('mouse'); tick(1000)
  assert.deepEqual(log, [])
  assert.equal(menu.holdsClick(), false)
  menu.escape()
  assert.deepEqual(log, [])
})

test('a slower item waits its own time', (t) => {
  const { menu, log, tick } = make(t)
  menu.sync(true); menu.move(mouse(item('city', '220'))); tick(219)
  assert.deepEqual(log, [])
  tick(1)
  assert.deepEqual(log, ['city'])
})

// 2026-12-03, LANE-UILOOK: the finer switcher pills landed in review at 36px on a coarse pointer, under the 40px floor
// for a touch target.
test('the switcher pills are at least 40px tall under a finger', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const block = css.slice(css.indexOf('@media (min-width: 768px) and (pointer: coarse)')).split('\n}')[0]
  const heights = [...block.matchAll(/data-frame='(switch-\w+)'\] \{[^}]*?height: (\d+)px/g)].map((m) => [m[1], Number(m[2])])
  assert.deepEqual(heights.map((h) => h[0]), ['switch-menu', 'switch-page'])
  for (const [name, px] of heights) assert.ok(px >= 40, `${name} is ${px}px`)
})
