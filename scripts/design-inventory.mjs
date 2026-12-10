#!/usr/bin/env node
// The design system's colours and status words, read from their sources each run (nothing is copied by hand):
// every CSS custom property in src/styles/*.css whose value holds a colour, and the
// source words of src/city/world.ts as src/data-display/statusWords.ts shows them. Prints JSON.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const COLOUR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![A-Za-z0-9_-])|(?:rgba?|hsla?)\(\s*[0-9][^()]*\)/g

/** One spelling per colour, so `#FFF`, `#ffffff` and `rgb(255 255 255)` compare equal. */
export function normalise(literal) {
  const s = literal.toLowerCase()
  if (s.startsWith('#')) {
    let h = s.slice(1)
    if (h.length < 6) h = [...h].map((c) => c + c).join('')
    const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
    const a = h.length === 8 ? Math.round((parseInt(h.slice(6), 16) / 255) * 100) / 100 : 1
    return `rgb(${n.join(',')},${a})`
  }
  const kind = s.startsWith('hsl') ? 'hsl' : 'rgb'
  const parts = s.slice(s.indexOf('(') + 1, -1).split(/[\s,/]+/).filter(Boolean)
  const a = parts[3] === undefined ? 1 : parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3])
  return `${kind}(${parts.slice(0, 3).map((p) => String(parseFloat(p)) + (p.endsWith('%') ? '%' : '')).join(',')},${Math.round(a * 100) / 100})`
}

export function colourTokens(styles = join(root, 'src', 'styles')) {
  const out = []
  for (const file of readdirSync(styles).filter((f) => f.endsWith('.css')).sort()) {
    const css = readFileSync(join(styles, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const m of css.matchAll(/(--[A-Za-z0-9_-]+)\s*:\s*([^;{}]+);/g)) {
      const colours = m[2].match(COLOUR)
      if (colours) out.push({ name: m[1], value: m[2].trim().replace(/\s+/g, ' '), file: `src/styles/${file}`, colours: colours.map(normalise) })
    }
  }
  return out
}

/** A `const <name> … = { word: 'value', … }` table of a source file. */
function table(file, name) {
  const body = new RegExp(`const ${name}\\b[^=]*=\\s*\\{([\\s\\S]*?)\\n\\}`).exec(readFileSync(join(root, file), 'utf8'))
  if (!body) throw new Error(`${file}: the ${name} table was not found`)
  return Object.fromEntries([...body[1].matchAll(/(?:'([^']+)'|(\w+)):\s*'(\w+)'/g)].map((m) => [m[1] ?? m[2], m[3]]))
}

export function statusWords() {
  const chip = table('src/data-display/statusWords.ts', 'CHIP')
  const accepted = Object.fromEntries(Object.entries(table('src/city/world.ts', 'WORDS')).map(([w, ops]) => [w, chip[ops]]))
  return { words: [...new Set(Object.values(accepted))], accepted }
}

export function inventory() {
  return { colours: colourTokens(), status: statusWords() }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inventory(), null, 2))
