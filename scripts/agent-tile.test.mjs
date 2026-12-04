// AgentTile, SignalBars and the row's avatar and meter slots (LANE-UILOOK). Compiled like frame.test.mjs.
import assert from 'node:assert/strict'
import { readFileSync, rmSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'

import { compileWithTsc } from './build.mjs'
import { repoRoot } from './public-exports.mjs'

const out = join(repoRoot, `dist.tmp-test-tile-${process.pid}`)
let React, render, frame, Icon

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (!specifier.startsWith('.') || !context.parentURL?.includes('/dist.tmp-test-tile-')) throw err
      return next(`${specifier}.js`, context)
    }
  },
})

before(async () => {
  compileWithTsc(repoRoot, out)
  frame = await import(pathToFileURL(join(out, 'frame', 'index.js')).href)
  React = (await import('react')).default
  render = (await import('react-dom/server')).renderToStaticMarkup
  Icon = (await import('lucide-react')).Wrench
})
after(() => rmSync(out, { recursive: true, force: true }))

const tile = (props) => render(React.createElement(frame.AgentTile, { icon: Icon, ...props }))
const bars = (rung, of) => render(React.createElement(frame.SignalBars, { rung, of, label: 'm' }))
const count = (html, re) => (html.match(re) ?? []).length

// Task m_01M8ZPP2NXQXK86G24Y4V5MGK9: a level that is not measured must not read as empty, and an unknown model has no fill.
test('a fill only where a level is measured; low below 0.15; none when the model is unknown', () => {
  assert.doesNotMatch(tile({}), /data-fill|--tile-empty/)
  assert.match(tile({ level: 0.75 }), /data-fill="".*--tile-empty:25%/)
  assert.match(tile({ level: 0 }), /data-fill="low".*--tile-empty:100%/)
  assert.match(tile({ level: 0.1 }), /data-fill="low"/)
  assert.doesNotMatch(tile({ level: 0.5, unknown: true }), /data-fill/)
  assert.match(tile({ ring: 'fail', label: 'x' }), /data-ring="fail".*aria-label="x"/)
  assert.doesNotMatch(tile({ ring: 'none' }), /data-ring/)
})

// m_01M8ZQ2M53C5CTXKD8PY43SHXK: as many bars as the ladder has, `rung` of them lit; an unknown tier lights none.
test('bars follow the ladder and never invent a rung', () => {
  assert.equal(count(bars(3, 4), /<i /g), 4)
  assert.equal(count(bars(3, 4), /data-lit/g), 3)
  assert.equal(count(bars(1, 3), /data-lit/g), 1)
  assert.match(bars(null, 4), /data-unknown/)
  assert.equal(count(bars(null, null), /<i /g), 4)
  assert.equal(count(bars(null, null), /data-lit/g), 0)
  assert.equal(count(bars(9, 12), /<i /g), 6)
})

test('a row takes a drawn face and a meter in place of initials', () => {
  const html = render(React.createElement(frame.LiveRow, { title: 't', tone: 'run', face: 'AB', avatar: 'A!', meter: 'M!' }))
  assert.match(html, /data-frame-part="avatar">A!/)
  assert.match(html, /data-frame-part="meter">M!/)
  assert.doesNotMatch(html, />AB|data-frame="dot"/)
})

// 2026-12-04, STG b59855866 at 375: with 38px kept, the bars sat 2px from the row's 40px control.
test('under a finger the meter keeps clear of the row control', () => {
  assert.match(readFileSync(join(repoRoot, 'src/styles/frame.css'), 'utf8'), /\[data-frame='row-box'\] \[data-frame-part='meter'\] \{ margin-inline-end: 44px; \}/)
})

// m_01M90BEXTKW64KC9GM6ASQZ1FX: a state that was not read looked the same as asleep, both without a ring.
test('an unread state has its own dashed ring', () => {
  assert.match(tile({ ring: 'unknown' }), /data-ring="unknown"/)
  assert.match(readFileSync(join(repoRoot, 'src/styles/frame.css'), 'utf8'), /\[data-ring='unknown'\] \{ outline-style: dashed; outline-color: var\(--frame-mute\); \}/)
})

// OKLCH → linear sRGB (clipped), for contrast.
function luminance(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180)
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((x) => x ** 3)
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((x) => Math.min(1, Math.max(0, x)))
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
}
const ratio = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)

// Same task: the icon at 3:1 or more on tint and fill, and the two stops told apart, dark and light, any hue.
test('the tile keeps its icon readable on every hue', () => {
  const css = readFileSync(join(repoRoot, 'src/styles/frame.css'), 'utf8')
  const stops = (re) => { const m = css.match(re); assert.ok(m, String(re)); return [Number(m[1]), Number(m[2])] }
  const o = String.raw`oklch\(([\d.]+) calc\(([\d.]+) \* var\(--tile-c\)\)`
  const themes = {
    dark: { tint: stops(new RegExp(String.raw`\n:root \[data-frame='agent'\] \{[^}]*background: ${o}`)), ink: stops(new RegExp(String.raw`\n:root \[data-frame='agent'\] \{[^}]*; color: ${o}`)), fill: stops(new RegExp(String.raw`\n:root \[data-frame='agent'\]\[data-fill\]::before \{[^}]*background: ${o}`)), low: [0.47, 0.1, 70] },
    light: { tint: stops(new RegExp(String.raw`light'\] \[data-frame='agent'\]:not\(\[data-unknown\]\) \{[^}]*background: ${o}`)), ink: stops(new RegExp(String.raw`light'\] \[data-frame='agent'\]:not\(\[data-unknown\]\) \{[^}]*; color: ${o}`)), fill: stops(new RegExp(String.raw`light'\] \[data-frame='agent'\]\[data-fill=''\]::before \{[^}]*background: ${o}`)), low: [0.83, 0.12, 75] },
  }
  for (const [name, t] of Object.entries(themes)) {
    for (let h = 0; h < 360; h += 10) {
      const [tint, fill, ink] = [t.tint, t.fill, t.ink].map(([L, C]) => luminance(L, C, h))
      for (const [on, y] of [['tint', tint], ['fill', fill], ['low', luminance(...t.low)]]) assert.ok(ratio(ink, y) >= 3, `${name} ${h} icon on ${on}: ${ratio(ink, y).toFixed(2)}`)
      assert.ok(ratio(tint, fill) >= 1.3, `${name} ${h} tint against fill: ${ratio(tint, fill).toFixed(2)}`)
    }
  }
})
