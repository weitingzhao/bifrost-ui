// The hover menu's timing (LANE-UILOOK), compiled with the package's tsc and run against a mocked clock.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, mock, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-hover-menu-${process.pid}`)
let createHoverMenu
let markAim
let installGlide
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-hover-menu-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  ;({ installGlide } = await import(pathToFileURL(join(out, 'frame', 'glide.js')).href))
  ;({ createHoverMenu, markAim } = await import(pathToFileURL(join(out, 'frame', 'hoverMenu.js')).href))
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
  tick(30); menu.move(mouse(item('b'))); tick(80); menu.move(mouse(item('b'))); tick(79)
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

// 2026-12-03, LANE-UILOOK: marks that jumped with no easing read as dropped frames; a capsule now glides, setting
// down on the current item first so it travels from there, and it is gone when the pointer leaves.
test('a capsule sets down on the current item, then goes to the one aimed at', () => {
  const trail = []
  const make = (name, rect, attrs = {}) => {
    const a = new Map(Object.entries(attrs))
    const style = {}
    Object.defineProperty(style, 'transform', { set: (v) => trail.push([name, v]) })
    return { name, rect, style, kids: [], clientLeft: 0, clientTop: 0, scrollLeft: 0, scrollTop: 0, offsetWidth: 0,
      getBoundingClientRect: () => rect, setAttribute: (k, v) => a.set(k, v), removeAttribute: (k) => a.delete(k),
      toggleAttribute: (k, on) => (on ? a.set(k, '') : a.delete(k)), hasAttribute: (k) => a.has(k), getAttribute: (k) => a.get(k) ?? null }
  }
  const box = (left, top) => ({ left, top, width: 50, height: 23 })
  const current = make('current', box(20, 40), { 'data-frame': 'switch-page', 'aria-current': 'page' })
  const next = make('next', box(120, 90), { 'data-frame': 'switch-page' })
  next.closest = () => null
  const menu = make('menu', box(10, 10))
  const lenses = () => menu.kids
  menu.querySelectorAll = (q) => (q.includes('glide-lens') ? [...lenses()] : [current, next].filter((e) => e.hasAttribute('data-aim')))
  menu.querySelector = (q) => {
    const kind = /switch-(menu|page)|data-kind="(menu|page)"/.exec(q)
    if (q.includes('glide-lens')) return lenses().find((l) => l.getAttribute('data-kind') === kind[2]) ?? null
    if (kind[1] !== 'page') return null
    return [current, next].find((e) => e.hasAttribute(q.includes('[data-aim]') ? 'data-aim' : 'aria-current')) ?? null
  }
  menu.ownerDocument = { createElement: () => { const l = make('lens', box(0, 0)); l.remove = () => { menu.kids = menu.kids.filter((k) => k !== l) }; return l } }
  menu.append = (l) => menu.kids.push(l)
  menu.style = {}
  markAim(menu, next)
  assert.deepEqual(trail.map((x) => x[1]), ['translate(10px, 30px)', 'translate(110px, 80px)'])
  assert.equal(lenses().length, 1)
  assert.equal(lenses()[0].hasAttribute('data-still'), false)
  markAim(menu, null)
  assert.equal(lenses().length, 0)
})

// 2026-12-03, LANE-UILOOK: the gliding hover became the standard for every menu. Its first draft carried the current
// mark along with the pointer, so a segmented control read as if the hovered choice were the chosen one.
test('the standard hover follows a mouse, fades on leaving, ignores a finger, and never bares the current item', (t) => {
  mock.timers.enable({ apis: ['setTimeout'] })
  t.after(() => mock.timers.reset())
  const moves = []
  const el = (left, attrs = {}) => {
    const a = new Map(Object.entries(attrs)); const style = {}
    Object.defineProperty(style, 'transform', { set: (v) => moves.push(v) })
    return { style, kids: [], isConnected: true, clientLeft: 0, clientTop: 0, scrollLeft: 0, scrollTop: 0, offsetWidth: 0,
      getBoundingClientRect: () => ({ left, top: 0, width: 40, height: 20 }), setAttribute: (k, v) => a.set(k, v),
      removeAttribute: (k) => a.delete(k), hasAttribute: (k) => a.has(k), getAttribute: (k) => a.get(k) ?? null }
  }
  const box = el(0), far = el(90, { 'data-glide': '' })
  far.closest = (q) => (q === '[data-glide]' ? far : box)
  box.contains = (n) => n === far
  box.querySelectorAll = () => [...box.kids]
  box.querySelector = () => box.kids[0] ?? null
  box.ownerDocument = { createElement: () => { const l = el(0); l.remove = () => { box.kids = [] }; return l } }
  box.append = (l) => box.kids.push(l)
  const on = {}
  const stop = installGlide({ addEventListener: (k, f) => { on[k] = f }, removeEventListener: (k) => delete on[k] })
  on.pointerover({ pointerType: 'touch', target: far })
  assert.equal(box.kids.length, 0)
  on.pointerover({ pointerType: 'mouse', target: far })
  assert.equal(moves.at(-1), 'translate(90px, 0px)')
  assert.equal(box.getAttribute('data-frame-glide'), 'box')
  on.pointerout({ relatedTarget: null })
  assert.equal(box.kids[0].hasAttribute('data-off'), true)
  mock.timers.tick(140)
  assert.equal(box.kids.length, 0)
  assert.equal(box.hasAttribute('data-frame-glide'), false)
  stop()
  assert.deepEqual(Object.keys(on), [])
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const bare = css.split('\n').filter((l) => l.includes("[data-frame-glide='box'] [data-glide]") && l.includes('background: none'))
  assert.equal(bare.length, 1)
  assert.match(bare[0], /:hover:not\(\[aria-current='true'\]/)
})

// 决定 2026-12-03, LANE-UILOOK: a lean pass that squared the sidebar to 8px corners lost the family resemblance. Shapes
// are capsule, fixed or concentric: the slab is 22, its content is set in by 8, rows are 14, and a finger keeps 40px.
test('the sidebar rows are concentric with their slab, unruled, and 40px under a finger', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const block = css.slice(css.indexOf('/* ── Lean and concentric')).split("/* ── The reader's switches")[0]
  const slab = Number(/\[data-frame='sidebar'\] \{[^}]*border-radius: (\d+)px/.exec(css)[1])
  const inset = Number(/\[data-frame-part='scroll'\] \{ padding: 0 (\d+)px/.exec(block)[1])
  const row = Number(/button\[data-frame='row'\] \{ min-height: 36px;[^}]*border-radius: (\d+)px/.exec(block)[1])
  assert.equal(row, slab - inset)
  assert.match(block, /row'\] \+ button\[data-frame='row'\]::before \{ display: none/)
  assert.match(block, /pointer: coarse\) \{\s*:root button\[data-frame='row'\], :root button\[data-frame='row'\]\[data-plain\] \{ min-height: 40px/)
})

// 2026-12-03, LANE-UILOOK: in review of 0.98.0 the wide-screen fine type also reached a touch tablet (row titles 12.5px,
// times 10.5px) and its search button stayed 38px.
test('a touch tablet keeps readable type and a 40px search button', () => {
  const css = readFileSync(join(repoRoot, 'src', 'styles', 'frame.css'), 'utf8')
  const lean = css.slice(css.indexOf('/* ── Lean and concentric')).split("/* ── The reader's switches")[0]
  const block = lean.slice(lean.indexOf('@media (min-width: 768px) and (pointer: coarse)')).split('\n}')[0]
  assert.match(block, /data-frame-part='find'\] \{ height: 40px/)
  const sizes = [...block.matchAll(/font-size: ([\d.]+)px/g)].map((m) => Number(m[1]))
  assert.equal(sizes.length, 5)
  for (const px of sizes) assert.ok(px >= 12, `${px}px`)
  for (const part of ['text', 'trailing']) assert.match(block, new RegExp(`data-frame-part='${part}'\\]`))
})
