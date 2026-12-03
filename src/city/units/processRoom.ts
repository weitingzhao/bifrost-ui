import { Draw, faces, hash, type Sprite } from '../kit'
import { encode } from '../library/dictionary'
import { atLight } from '../library/night'
import type { Light } from '../light'

/** Installed processes, not executions. Missing inputs and an empty input list are distinct. */
export type ProcessItem = { id: string; inputs: string[] | null }
export type ProcessWorks = { kind: 'inspection' | 'shipping'; items: ProcessItem[]; source: string }
const STEEL = faces('#d9e0e8', '#b6c2d0', '#8d9bad')
const WALL = faces('#f5f1e8', '#e5dfd2', '#cbc3b3')
const BLUE = faces('#80acbe', '#527f96', '#3e657c')
const CRATE = faces('#e2c08e', '#c9a46e', '#b38c58')

/** One installed process, the same standard part inside and outside. No status is implied by its structure. */
function bay(g: Draw, kind: ProcessWorks['kind'], x: number, y: number) {
  g.add(`<g data-process-bay="${kind}">`)
  g.box(x, y, 0.85, 0.85, 4, STEEL, 0, 0.8)
  if (kind === 'inspection') {
    // An inspection gantry across a roller bench; the aperture has no fictitious pass/fail lamp.
    g.box(x + 0.1, y + 0.12, 0.1, 0.42, 24, BLUE, 4, 0.7)
    g.box(x + 0.65, y + 0.12, 0.1, 0.42, 24, BLUE, 4, 0.7)
    g.box(x + 0.1, y + 0.12, 0.65, 0.42, 5, STEEL, 28, 0.8)
    g.box(x + 0.23, y + 0.08, 0.39, 0.66, 5, STEEL, 7, 0.7)
    for (let yy = y + 0.15; yy < y + 0.74; yy += 0.12) g.line([x + 0.25, yy, 12], [x + 0.6, yy, 12], '#68798b', 1)
  } else {
    // A loading dock, shutter and ramp: installed shipping capacity, not an invented launch.
    g.box(x + 0.06, y + 0.1, 0.73, 0.3, 30, WALL, 4, 0.9)
    g.onLeft(0, y + 0.4, x + 0.18, x + 0.68, 8, 29, '#68798b', 0.8)
    for (let z = 11; z < 29; z += 4) g.line([x + 0.18, y + 0.4, z], [x + 0.68, y + 0.4, z], '#b6c2d0', 0.6)
    g.poly('#b6c2d0', [[x + 0.18, y + 0.4, 8], [x + 0.68, y + 0.4, 8], [x + 0.68, y + 0.78, 4], [x + 0.18, y + 0.78, 4]], 0.8)
    g.box(x, y + 0.05, 0.85, 0.4, 3, BLUE, 34, 0.8)
  }
  g.add('</g>')
}

/** Fixed parts, spaced so their fronts stay visible. Excess stays counted, never shrinks the parts. */
export function processSlots(w: number, d: number, count: number): [number, number][] {
  const cols = Math.max(1, Math.floor(w - 1)), rows = Math.max(1, Math.floor((d - 1) / 1.25))
  const slots: [number, number][] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push([0.5 + c, 0.5 + r * 1.25])
  return slots.slice(0, count).sort((a, b) => a[0] + a[1] - b[0] - b[1])
}

function shell(g: Draw, w: number, d: number, hue: string) {
  g.poly('#ebe7dc', [[0.05, 0.05, 0], [w - 0.05, 0.05, 0], [w - 0.05, d - 0.05, 0], [0.05, d - 0.05, 0]], 0.9, '#b5ae9e')
  g.shadow(0.25, 0.18, w - 0.6, d - 0.8, 0.3)
  // Cutaway roof and rear wall leave the equipment legible from the street.
  g.box(0.25, 0.18, w - 0.5, 0.15, 44, WALL)
  g.box(0.2, 0.12, w - 0.4, 0.32, 3, STEEL, 44, 0.9)
  g.onLeft(0, 0.34, 0.3, w - 0.3, 34, 40, hue, 0.7)
  g.windows('left', 0.35, 0.34, w - 0.7, 16, 30, 1, Math.max(2, Math.floor(w)), { fill: '#bdd7e0' })
  for (const x of [0.25, w - 0.35]) g.box(x, 0.35, 0.1, d - 0.9, 4, STEEL, 0, 0.7)
}

/** A building's outside is a count of the installed processes in its rooms; no run state is guessed. */
export function processBuilding(works: ProcessWorks, w: number, d: number, hue: string, light: Light = 'day'): Sprite {
  const g = new Draw(w, d, 90)
  shell(g, w, d, hue)
  const slots = processSlots(w, d, encode(`process.${works.kind}`, works.items.length) ?? 0)
  for (const [x, y] of slots) bay(g, works.kind, x, y)
  g.text('left', 0.4, d - 0.15, 8, `${works.items.length} ${works.kind === 'inspection' ? 'CHECK LINES' : 'SHIP LANES'}`, 7)
  if (slots.length < works.items.length) g.text('left', 0.4, d - 0.15, 20, `+${works.items.length - slots.length} INSIDE`, 7)
  return atLight(g.done(), light, hash(works.kind))
}

/** A process room holds one bay and one input crate per declared repository (names remain in the card). */
export function processRoom(kind: ProcessWorks['kind'], item: ProcessItem): Sprite {
  const g = new Draw(4, 4, 90)
  shell(g, 4, 4, '#527f96')
  bay(g, kind, 1.6, 0.6)
  const inputs = item.inputs
  const shown = Math.min(encode('process.inputs', inputs?.length ?? null) ?? 0, 8)
  for (let i = 0; i < shown; i++) {
    const x = 0.55 + (i % 4) * 0.75, y = 2.0 + Math.floor(i / 4) * 0.75
    g.add('<g data-process-input="repository">')
    g.box(x, y, 0.5, 0.5, 10, CRATE, 0, 0.8)
    g.line([x + 0.25, y, 10], [x + 0.25, y + 0.5, 10], '#8b6c47', 1)
    g.onLeft(0, y + 0.5, x + 0.15, x + 0.35, 3, 7, '#fbfaf6', 0.3)
    g.add('</g>')
  }
  g.text('left', 0.4, 3.8, 9, inputs === null ? 'INPUTS NOT READ' : `${inputs.length} INPUTS${inputs.length > shown ? ` (+${inputs.length - shown})` : ''}`, 7)
  return g.done()
}

export const processKey = (works: ProcessWorks) => `process:${hash(JSON.stringify(works))}`
