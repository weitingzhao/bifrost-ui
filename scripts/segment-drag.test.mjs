// 决定 2026-12-03, LANE-UIDESIGN: the bead of a segmented choice can be dragged; letting go picks the
// nearest option, a short move stays a tap, a cancelled pointer changes nothing.
// Compiled like linesledger-time.test.mjs: the package's own tsc into a private dist.tmp-test-* directory.
import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-segdrag-${process.pid}`)
let drag
let bead

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-segdrag-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  drag = await import(pathToFileURL(join(out, 'data-display', 'segmentDrag.js')).href)
  bead = await import(pathToFileURL(join(out, 'data-display', 'useSegmentBead.js')).href)
})
after(() => rmSync(out, { recursive: true, force: true }))

/** Three 80px options in a 246px group, the first one selected. */
function stage({ still = false } = {}) {
  const clicked = []
  const buttons = [3, 83, 163].map((left, i) => ({
    offsetLeft: left, offsetWidth: 80, disabled: false,
    getAttribute: () => String(i === 0), click: () => clicked.push(i),
  }))
  const style = new Map([['--bead-w', '80px'], ['--bead-x', '3px']])
  const group = Object.assign(new EventTarget(), {
    offsetWidth: 246, dataset: {}, buttons,
    hasAttribute: () => true,
    getBoundingClientRect: () => ({ left: 100 }),
    querySelectorAll: () => buttons,
    style: { getPropertyValue: (k) => style.get(k) ?? '', setProperty: (k, v) => style.set(k, v) },
  })
  const win = Object.assign(new EventTarget(), { setTimeout: () => 0 })
  let placed = 0
  drag.attachBeadDrag(group, { place: () => { placed += 1 }, still: () => still, win })
  const send = (target, type, clientX) =>
    target.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, button: 0, buttons: 1, pointerType: 'touch', clientX }))
  return { group, clicked, style, placed: () => placed, down: (x) => send(group, 'pointerdown', x), win: (type, x) => send(win, type, x) }
}

test('a drag follows the finger and picks the nearest option on release', () => {
  const s = stage()
  s.down(140)
  s.win('pointermove', 300)
  assert.equal(s.style.get('--bead-x'), '160px')
  s.win('pointerup', 300)
  assert.deepEqual(s.clicked, [2])
})

test('the bead stays inside the group', () => {
  assert.equal(drag.beadLeft(-50, 80, 246), 3)
  assert.equal(drag.beadLeft(999, 80, 246), 163)
})

test('a move within the slop is left to the button as a tap', () => {
  const s = stage()
  s.down(140)
  s.win('pointermove', 147)
  s.win('pointerup', 147)
  assert.deepEqual(s.clicked, [])
  assert.equal(s.style.get('--bead-x'), '3px')
})

test('a cancelled pointer puts the bead back and chooses nothing', () => {
  const s = stage()
  s.down(140)
  s.win('pointermove', 300)
  s.win('pointercancel', 300)
  assert.deepEqual(s.clicked, [])
  assert.equal(s.placed(), 1)
  assert.equal('held' in s.group.dataset, false)
})

test('with reduced motion the bead does not follow, the choice still changes', () => {
  const s = stage({ still: true })
  s.down(140)
  s.win('pointermove', 300)
  assert.equal(s.style.get('--bead-x'), '3px')
  s.win('pointerup', 300)
  assert.deepEqual(s.clicked, [2])
})

// 2026-12-05, Signals at 390 on PROD: the bead stood 61px below the Readings | Flows switch, over the heading. A group
// shown again after its bead was cleared was measured before `data-bead` made it the buttons' offsetParent, so the
// offsets were from an outer box; the size held, so nothing measured again.
test('the bead is measured from the group, with the group already its buttons\' offsetParent', () => {
  globalThis.document ??= { body: {} }
  const style = new Map()
  const group = {
    dataset: {}, children: [], parentElement: null, scrollWidth: 0, clientWidth: 0,
    hasAttribute: () => false,
    style: { setProperty: (k, v) => style.set(k, v) },
  }
  // Offsets as a browser gives them: from the group once it is positioned (data-bead), else from a box 9px left, 61px up.
  const placed = () => 'bead' in group.dataset
  const on = {
    offsetWidth: 70, offsetHeight: 39,
    get offsetLeft() { return placed() ? 3 : 12 },
    get offsetTop() { return placed() ? 3 : 64 },
  }
  group.querySelector = () => on
  group.children = [on]
  bead.placeBead(group)
  assert.equal(style.get('--bead-x'), '3px')
  assert.equal(style.get('--bead-y'), '3px')
  assert.ok(placed())
})
