#!/usr/bin/env node
// Counts, per source tree, the colours and status words written by hand instead of taken from the design system
// (ZONE-1). It only measures: it never fails on a count.
//
//   node scripts/design-scan.mjs [--console <console/src>] [--trade <frontend/src>] [--json]
//
// Colour: a hex, rgb()/hsl() literal or Tailwind palette class in .ts/.tsx/.css. Not counted: a CSS custom
// property definition (it defines a token), comment lines, tests and fixtures — the same rules as the
// code-health raw-colour count. `matching` = the literal equals some token's colour (it should use the token);
// `outside` = no token holds it.
// Status word: only a literal `status="…"` on StatusChip or PageAnswer that the table does not accept (it is
// drawn as unknown). Words that reach a page through variables or through its own markup are not measured.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { COLOUR, inventory, normalise } from './design-inventory.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PALETTE = /(?:text|bg|border|from|to|via|ring|fill|stroke|outline|decoration|accent|caret|divide|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}/g
const SKIP = /(\.test\.|\.spec\.|__fixtures__|__tests__|(^|\/)test\/|fixture)/i

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? (name === 'node_modules' ? [] : walk(path)) : /\.(ts|tsx|css)$/.test(name) ? [path] : []
  })
}

/** Code lines only: comment lines and token definitions are blanked. */
export function codeLines(text) {
  let block = false
  return text.split('\n').map((line) => {
    if (block) {
      if (!line.includes('*/')) return ''
      line = line.slice(line.lastIndexOf('*/') + 2)
      block = false
    }
    if (/^\s*(\/\/|\*)/.test(line)) return ''
    if (/^\s*\/\*/.test(line)) {
      block = !line.includes('*/')
      return ''
    }
    return /^\s*--[A-Za-z0-9_-]+\s*:/.test(line) ? '' : line
  })
}

export function scanTree(dir, inv) {
  const tokens = new Set(inv.colours.flatMap((c) => c.colours))
  const accepted = new Set([...Object.keys(inv.status.accepted), ...inv.status.words])
  const out = { files: 0, matching: 0, outside: 0, palette: 0, statusOutside: [], byFolder: {} }
  for (const path of walk(dir)) {
    const rel = relative(dir, path)
    if (SKIP.test(rel)) continue
    out.files += 1
    const folder = rel.includes('/') ? rel.slice(0, rel.indexOf('/')) : '.'
    const text = readFileSync(path, 'utf8')
    let n = 0
    for (const line of codeLines(text)) {
      for (const lit of line.match(COLOUR) ?? []) {
        out[tokens.has(normalise(lit)) ? 'matching' : 'outside'] += 1
        n += 1
      }
      const p = line.match(PALETTE)?.length ?? 0
      out.palette += p
      n += p
    }
    if (n) out.byFolder[folder] = (out.byFolder[folder] ?? 0) + n
    for (const m of text.matchAll(/<(?:StatusChip|PageAnswer)\b[^>]*?\bstatus="([^"]*)"/g)) {
      if (!accepted.has(m[1].trim().toLowerCase())) out.statusOutside.push(`${rel}: ${m[1]}`)
    }
  }
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name) => {
    const i = process.argv.indexOf(`--${name}`)
    return i > 0 ? process.argv[i + 1] : undefined
  }
  const trees = {
    'bifrost-ui': join(root, 'src'),
    console: arg('console') ?? process.env.BIFROST_UI_CONSOLE_SRC,
    'trade-frontend': arg('trade') ?? process.env.BIFROST_UI_FRONTEND_SRC,
  }
  const inv = inventory()
  const result = {}
  for (const [name, dir] of Object.entries(trees)) {
    if (!dir || !existsSync(dir)) {
      result[name] = 'not measured: no source tree given'
      continue
    }
    let commit = 'unknown'
    try {
      commit = execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    } catch {}
    result[name] = { commit, ...scanTree(dir, inv) }
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify({ tokens: inv.colours.length, repos: result }, null, 2))
  else {
    console.log(`design system: ${inv.colours.length} colour tokens, status words ${inv.status.words.join(' · ')}`)
    for (const [name, r] of Object.entries(result)) {
      if (typeof r === 'string') console.log(`${name}: ${r}`)
      else {
        const top = Object.entries(r.byFolder).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => `${f} ${n}`).join(', ')
        console.log(`${name} @ ${r.commit}: ${r.files} files · hand-written colours outside the tokens ${r.outside}, equal to a token ${r.matching}, palette classes ${r.palette} · status words outside the table ${r.statusOutside.length}${top ? ` · most in ${top}` : ''}`)
      }
    }
  }
}
