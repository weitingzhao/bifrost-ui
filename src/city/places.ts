import type { LandmarkId } from './library/landmarkLooks'
import type { BuildingRole } from './library/buildings'
import type { Partners } from './links'
import type { Shape } from './grid'
import type { Sprite } from './kit'
import type { ProcessWorks } from './units/processRoom'

/**
 * The shape of a place, as the frame knows it (ISSUE-55: the frame is the skeleton,
 * like Bootstrap; what the places are and hold is content, a plug-in, changed without touching the
 * frame). Content builds a tree of these; the frame draws it, walks it and addresses it.
 */

export type PlaceKind = 'town' | 'district' | 'building' | 'room'

/**
 * How a thing stands: the only four words (RULES.md 13). City runs in reverse (rule 0): these come
 * from the system, never from a person.
 *   online   it is there and reporting
 *   standby  it is off on purpose and can be woken (not a fault)
 *   down     it should be there and is not
 *   unread   it exists, but nothing reads it: say so, never guess
 */
export const STATES = ['online', 'standby', 'down', 'unread'] as const
export type State = (typeof STATES)[number]

/** A reading (RULES.md 12): how much is used of how much, in a unit, and where it was read. Null is not read, never zero. */
export type Meter = { used: number | null; of: number | null; unit: 'cores' | 'bytes'; source: string }

/** What a building looks like, for content with more than one kind of thing (hardware: RULES.md §2.4). */
export const LOOKS = ['linux', 'windows', 'mac', 'storage', 'network'] as const
export type Look = (typeof LOOKS)[number]

/** The computer looks in the catalogue (devices.ts draws each); one family, each its own building. */
export const COMPUTER_LOOKS = ['factory', 'studio', 'tower', 'warehouse', 'servers'] as const
export type ComputerLook = (typeof COMPUTER_LOOKS)[number]
/** A system's style on a computer: the colour of its band and the mark on its side. */
export const SYSTEMS = ['linux', 'mac', 'win', 'unknown'] as const
export type System = (typeof SYSTEMS)[number]
export type ComputerFacility = { kind: 'computer'; look: ComputerLook; system: System }
export type Facility = ComputerFacility | { kind: 'mast' }

export type Place = {
  /** The path segment: unique among its siblings. */
  id: string
  kind: PlaceKind
  /** Its footprint on its parent's 16×16 ground (1×1 … 8×8): a design decision by its weight, made here, never on the page. */
  shape: Shape
  label: string
  /** The business question the place answers. */
  question: string
  /** The same place in the dashboard style, or null when it has none of its own yet. */
  dashboard: string | null
  /**
   * The function it serves (one of the content's functions, content.ts), if it has its own; a place
   * without one serves its parent's. The menu lights a function up across the map
   * (ISSUE-9: function and domain are two views of one system; the 2.5D shows both).
   */
  function?: string
  /**
   * The domain's own ground plan for what it holds (grid.ts: a plan string and which plot each thing
   * stands in), used until the Owner arranges the place himself. It keeps the frame's cutting rules;
   * the frame checks it (rules.ts).
   */
  arrangement?: { plan: string; at: Record<string, string> }
  /** Its state and reading, read from the system (optional: greybox places have none). */
  state?: State
  meter?: Meter
  /** The physical units a thing is made of, each with how it stands (a NAS volume: the disks of its array). Read, never assumed. */
  units?: State[]
  look?: Look
  /**
   * What it stands as, picked by the content from the frame's catalogue (ISSUE-9: the world offers
   * the things, the system picks which of them shows its state): a computer of one of the five looks and its
   * system, or a mast. The frame draws a place by this alone; a device without one shows as an unknown computer.
   */
  facility?: Facility
  /**
   * A district's character on the town (ISSUE-9: each district its own kind of city; the hardware
   * is the town's power, drawn as a fusion works, not a tech park): campus (offices round a courtyard, the
   * default) or power (a tokamak in its hall, a solar field, white halls with glowing seams).
   */
  style?: string
  /** Whom it deals with on purpose, up to three a side (links.ts Partners); the rest is undeclared and goes to Other. */
  partners?: Partners
  /**
   * The role a building plays, from the engine's building catalogue (library/buildings.ts: service, worker, store,
   * library, gate, other); its domain claims it, the content passes the claim on, the frame draws the kind. A
   * building with none stays the plain generic building it was (unclaimed, not a role).
   */
  role?: BuildingRole
  /** Installed processes; each has a corresponding room. Inventory only, never inferred execution state. */
  processes?: ProcessWorks
  /** A first-generation landmark it stands as (library/landmarkLooks.ts); content says which, and why. */
  landmark?: LandmarkId
  /**
   * What its surfaces show (ISSUE-55: every roof and wall is a place to show something;
   * waste none): the roof its number, seen from far off; the front its sign, what it is for; a wall
   * a tally, how many of something it holds now (a reading, with its source). All read, none set.
   */
  face?: { roof?: string; sign?: string; tally?: { n: number | null; what: string; source: string } }
  /**
   * A software building's requests a minute, summed over its counters (units/counterRoom.ts
   * counterBuildingSummaryOf), with where it was read: drawn as cars at its door, its one reading outside.
   * null: not read (no cars).
   */
  flow?: { perMin: number | null; source: string }
  /**
   * Which of its district's sheets it stands on, when the district has more than one (the content's hint;
   * clamped to the sheets there are). Without hints the frame shares the children out in their order.
   */
  sheet?: number
  /**
   * What it looks like inside, when its content draws it (a room's own module: the CPU's workshop, the
   * memory's cold store, the disk's warehouse; ISSUE-55: put the rooms into use, refine them
   * later, one module at a time). `key` changes whenever the picture would; `make` draws it for the
   * footprint it stands in. Without one, the frame draws its plain room. `scale` says the ruler it is drawn
   * at when that is coarser than the standard (one machine for 2 cores): shown on its name, never hidden.
   */
  picture?: { key: string; w: number; d: number; make: () => Sprite; scale?: string }
  /**
   * Whether what it holds has been read (World, 2026-11-24: a district's buildings took 20–45 s to read on PROD,
   * and meanwhile the scene said "Nothing inside yet" and the card "Inside 0", which looked like no buildings,
   * the opposite of making nothing up). 'reading': still being read, so the count is "…" and the scene says so;
   * { why }: the read failed, and why. Absent: `children` is what was read.
   */
  inside?: 'reading' | { why: string }
  children: Place[]
}

/** How many things a place holds, in words: "…" while they are being read, "not read" when that failed. */
export const insideCount = (p: Place): string =>
  p.inside === 'reading' ? '…' : p.inside ? 'not read' : String(p.children.length)

/** What an empty place says where its things would stand: being read, not read and why, or nothing yet. */
export const emptyInsideText = (p: Place): string =>
  p.inside === 'reading' ? 'Reading what is inside…' : p.inside ? `Not read: ${p.inside.why}` : 'Nothing inside yet'

export type Path = string[]

/** The function a place serves: its own, or the nearest one above it. */
export function functionAt(tree: Place, path: Path): string | undefined {
  let found = tree.function
  let node: Place | undefined = tree
  for (const seg of path) {
    node = node?.children.find(c => c.id === seg)
    if (!node) break
    if (node.function) found = node.function
  }
  return found
}

/**
 * Whether a place is wired to the system (ISSUE-33: what is real is drawn solid; what is not
 * there yet, see-through, "虚空", so it is plain which is which). A room is real when it shows a reading
 * (its module's picture, or a reading read); anything else when the system told its state, or something
 * inside it is real. A place with nothing read in it is a ghost: its name stands, nothing more.
 */
export function isWired(p: Place): boolean {
  if (p.kind === 'room') return !!p.picture || (p.meter?.used != null)
  if (p.state && p.state !== 'unread') return true
  return p.children.some(isWired)
}

export const TOWN_ID = 'town'

/**
 * A district's sheets (ISSUE-9): each a 16×16 ground of at most 16 things; a 4×4 district has
 * one, a 4×8 two, an 8×8 four, and each 4×4 cell of its town on the city stands for one. Anything else has one.
 */
export function sheetCount(p: Place): number {
  if (p.kind !== 'district') return 1
  const [a, b] = p.shape.split('x').map(Number)
  return a && b ? Math.max(1, Math.round((a / 4) * (b / 4))) : 1
}

/** The children on each sheet: by their hint (clamped), else shared out evenly in their order. */
export function sheetsOf(p: Place): Place[][] {
  const n = sheetCount(p)
  if (n === 1) return [p.children]
  const out: Place[][] = Array.from({ length: n }, () => [])
  const hinted = p.children.some(c => c.sheet != null)
  const per = Math.ceil(p.children.length / n)
  p.children.forEach((c, i) => out[hinted ? Math.min(n - 1, Math.max(0, c.sheet ?? 0)) : Math.min(n - 1, Math.floor(i / per))].push(c))
  return out
}

/** A district seen one sheet at a time: the same place, its children those on the sheet, its ground one 16×16. */
export function onSheet(p: Place, sheet: number): Place {
  const sheets = sheetsOf(p)
  if (sheets.length === 1) return p
  // Its own ground for its own things: the district's arrangement was for all of them, so each sheet is cut anew.
  return { ...p, shape: '4x4', arrangement: undefined, children: sheets[Math.min(sheets.length - 1, Math.max(0, sheet))] }
}

/** The places along a path, town first; stops at the first segment that is not there. */
export function trail(tree: Place, path: Path): Place[] {
  const out = [tree]
  for (const seg of path) {
    const next = out[out.length - 1].children.find(c => c.id === seg)
    if (!next) break
    out.push(next)
  }
  return out
}

/** A path made valid: the part of it that exists. */
export const resolve = (tree: Place, path: Path): Path => trail(tree, path).slice(1).map(p => p.id)

export const here = (tree: Place, path: Path): Place => trail(tree, path).at(-1)!

/** `#/system/infrastructure` ⇄ ['system', 'infrastructure'] — every place has an address, so Back works and a link can be sent. */
export const parsePath = (hash: string): Path => hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
export const formatPath = (path: Path): string => `#/${path.map(encodeURIComponent).join('/')}`

/** A meter in words: '21%  3.4 of 16 cores', '5.0 of 22.8 GB', or 'unread'. */
export function meterText(m: Meter | undefined): string | null {
  if (!m) return null
  if (m.of == null && m.used == null) return 'unread'
  const n = (v: number) => m.unit === 'cores' ? `${v < 10 ? v.toFixed(1) : Math.round(v)}` : bytes(v)
  const unit = m.unit === 'cores' ? ' cores' : ''
  if (m.used == null) return `— of ${n(m.of!)}${unit}`
  if (m.of == null) return `${n(m.used)}${unit}`
  return `${Math.round(100 * m.used / m.of)}%  ${n(m.used)} of ${n(m.of)}${unit}`
}

const bytes = (v: number) => {
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  let i = 0
  while (v >= 1000 && i < u.length - 1) { v /= 1000; i++ }
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${u[i]}`
}
