import { Draw, faces, type Sprite } from '../kit'

// Architectural detail only: ribs, glazing and doors describe a building, never a live reading.
const WALL = faces('#f5f1e8', '#e5dfd2', '#cbc3b3')
const METAL = faces('#d9e0e8', '#b6c2d0', '#8d9bad')
const BLUE = faces('#80acbe', '#527f96', '#3e657c')
const lot = (g: Draw) => g.poly('#ebe7dc', [[0.05, 0.05, 0], [3.95, 0.05, 0], [3.95, 3.95, 0], [0.05, 3.95, 0]], 0.9, '#b5ae9e')

function shutter(g: Draw, x: number, y: number, w: number, h: number) {
  g.onLeft(0, y, x, x + w, 0, h, '#68798b', 1.2)
  for (let z = 4; z < h; z += 4) g.line([x, y, z], [x + w, y, z], '#aab8c6', 0.65)
  g.box(x - 0.05, y, 0.06, 0.08, h + 3, METAL, 0, 0.7)
  g.box(x + w, y, 0.06, 0.08, h + 3, METAL, 0, 0.7)
  g.line([x, y + 0.04, h + 2], [x + w, y + 0.04, h + 2], '#d7ad59', 2)
}

function roof(g: Draw, x: number, y: number, w: number, d: number, h: number) {
  g.box(x, y, w, d, 3, METAL, h, 1)
  for (let u = x + 0.25; u < x + w; u += 0.35) g.line([u, y, h + 3], [u, y + d, h + 3], '#8797a8', 0.55)
}

/** Integration hall: two wings joined by a glazed link, where independent systems meet. */
export function integrationHall(): Sprite {
  const g = new Draw(4, 4, 130)
  lot(g)
  // Rear wing and its clerestory; structural posts continue down the walls.
  g.shadow(0.35, 0.35, 3.25, 1.05)
  g.box(0.35, 0.35, 3.25, 1.05, 58, WALL)
  g.windows('left', 0.35, 1.4, 3.25, 33, 50, 1, 7, { fill: '#bdd7e0' })
  roof(g, 0.3, 0.3, 3.35, 1.15, 58)
  for (let x = 0.55; x < 3.5; x += 0.6) g.line([x, 1.4, 2], [x, 1.4, 30], '#b8b0a2', 1)
  // Two front halls and the visible connector. The link is an identity, not invented traffic.
  g.box(1.45, 1.4, 1.1, 1.05, 29, BLUE)
  g.windows('right', 2.55, 1.4, 1.05, 8, 25, 1, 3, { fill: '#d6e7ed' })
  for (const x of [0.35, 2.35]) {
    g.shadow(x, 1.7, 1.3, 1.8)
    g.box(x, 1.7, 1.3, 1.8, 41, WALL)
    g.windows('right', x + 1.3, 1.7, 1.8, 17, 34, 1, 4, { fill: '#bdd7e0' })
    roof(g, x - 0.05, 1.65, 1.4, 1.9, 41)
    shutter(g, x + 0.2, 3.5, 0.85, 28)
    g.box(x + 0.12, 2, 1.05, 0.4, 9, BLUE, 44, 0.8)
    g.windows('left', x + 0.12, 2.4, 1.05, 46, 51, 1, 3)
  }
  g.text('left', 0.62, 1.42, 19, 'INTEGRATION', 7, '#527f96')
  g.box(1.7, 2.85, 0.55, 0.55, 3, METAL)
  g.line([1.7, 3.15, 4], [2.25, 3.15, 4], '#f5f1e8', 1)
  return g.done()
}

/** Evidence office: archive wing and a glazed inspection room; no pretend gauge or verdict. */
export function evidenceOffice(): Sprite {
  const g = new Draw(4, 4, 140)
  lot(g)
  g.shadow(0.4, 0.4, 1.05, 2.8)
  g.box(0.4, 0.4, 1.05, 2.8, 78, WALL)
  roof(g, 0.35, 0.35, 1.15, 2.9, 78)
  // Narrow archive windows and masonry joints, not a count of stored records.
  g.windows('left', 0.4, 3.2, 1.05, 15, 70, 3, 2, { fill: '#d1dce3' })
  g.windows('right', 1.45, 0.4, 2.8, 18, 70, 3, 5, { fill: '#d1dce3' })
  for (let z = 12; z < 76; z += 16) g.line([0.4, 3.2, z], [1.45, 3.2, z], '#b8b0a2', 0.7)
  // Cut stone corners tie the archive's tall facade to its low inspection wing.
  for (let z = 8; z < 76; z += 12) g.onLeft(0, 3.21, 0.4, 0.52, z, z + 5, '#d4ccbd', 0.5)
  g.shadow(1.55, 0.8, 2.05, 2.4)
  g.box(1.55, 0.8, 2.05, 2.4, 40, WALL)
  g.onLeft(0, 3.2, 1.7, 3.45, 9, 31, '#acc8d4', 1.2)
  for (let x = 1.7; x < 3.5; x += 0.35) g.line([x, 3.2, 9], [x, 3.2, 31], '#e5dfd2', 1.4)
  g.line([1.7, 3.2, 19], [3.45, 3.2, 19], '#e5dfd2', 1)
  g.windows('right', 3.6, 0.8, 2.4, 10, 32, 1, 5, { fill: '#acc8d4' })
  roof(g, 1.5, 0.75, 2.15, 2.5, 40)
  // North-light lantern, framed glass, a weathered metal ridge.
  g.box(1.95, 1.15, 1.25, 1.25, 13, BLUE, 43, 1)
  g.windows('left', 1.95, 2.4, 1.25, 45, 54, 1, 4)
  g.windows('right', 3.2, 1.15, 1.25, 45, 54, 1, 4)
  roof(g, 1.9, 1.1, 1.35, 1.35, 56)
  // Entry portico, steps and double doors.
  g.box(1.65, 3.25, 1.6, 0.45, 3, WALL)
  g.box(1.75, 3.25, 1.4, 0.32, 3, WALL, 3)
  g.onLeft(0, 3.21, 2.1, 2.8, 6, 27, '#566b7d', 1)
  g.line([2.45, 3.22, 6], [2.45, 3.22, 27], '#cbd9de', 0.8)
  for (const x of [1.8, 3.1]) g.box(x, 3.35, 0.1, 0.1, 31, WALL, 3, 0.8)
  g.box(1.7, 3.15, 1.6, 0.45, 4, BLUE, 34, 1)
  g.text('left', 1.84, 3.61, 34, 'EVIDENCE', 6, '#fbfaf6')
  return g.done()
}

/** Agent workshop: north-light bays, tool issue hatch and an attached workroom. */
export function craftWorkshop(): Sprite {
  const g = new Draw(4, 4, 135)
  lot(g)
  const x0 = 0.4, y0 = 0.5, x1 = 3.55, y1 = 2.85, h = 43
  g.shadow(x0, y0, x1 - x0, y1 - y0)
  g.box(x0, y0, x1 - x0, y1 - y0, h, WALL)
  // Complete sawtooth sections: glass, opaque slope, front gable and a metal gutter.
  for (let k = 0; k < 3; k++) {
    const a = x0 + k * 1.05, b = a + 1.05
    g.poly('#bdd7e0', [[b, y0, h + 17], [b, y1, h + 17], [b, y1, h], [b, y0, h]], 1)
    for (let y = y0 + 0.35; y < y1; y += 0.4) g.line([b, y, h], [b, y, h + 17], '#8797a8', 0.8)
    g.poly('#d9e0e8', [[a, y0, h], [b, y0, h + 17], [b, y1, h + 17], [a, y1, h]], 1.2)
    for (let y = y0 + 0.35; y < y1; y += 0.4) g.line([a, y, h], [b, y, h + 17], '#aab8c6', 0.6)
    g.poly('#e5dfd2', [[a, y1, h], [b, y1, h + 17], [b, y1, h]], 1)
    g.line([a, y0, h], [a, y1, h], '#8797a8', 2)
    shutter(g, a + 0.17, y1, 0.65, 28)
    g.windows('left', a, y1, 1.05, 31, 41, 1, 3, { fill: '#bdd7e0' })
  }
  g.windows('right', x1, y0, y1 - y0, 9, 34, 2, 5, { fill: '#bdd7e0' })
  g.line([x1, y0, 5], [x1, y1, 5], '#b8b0a2', 2)
  // Tool issue hatch in a low annex; joined to the hall, not an isolated yellow cube.
  g.shadow(0.5, 2.95, 2.5, 0.65)
  g.box(0.5, 2.95, 2.5, 0.65, 20, WALL)
  g.onLeft(0, 3.6, 0.65, 2.3, 6, 16, '#526474', 1)
  for (let x = 0.8; x < 2.3; x += 0.3) g.line([x, 3.6, 7], [x, 3.6, 15], '#d7ad59', 1.6)
  g.box(0.6, 3.6, 1.8, 0.12, 3, METAL, 5, 0.8)
  g.onLeft(0, 3.6, 2.55, 2.85, 0, 15, '#68798b')
  roof(g, 0.45, 2.9, 2.6, 0.75, 20)
  g.text('left', 0.85, 3.66, 21, 'WORKSHOP', 6, '#527f96')
  return g.done()
}
