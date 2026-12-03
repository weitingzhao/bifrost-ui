/**
 * The metaphor dictionary (ISSUE-9: the point is that a domain's metrics show
 * naturally; which metaphor stands for which metric must be standard, written down, and changeable
 * as data, not buried in the drawing). One row per metric: the part that shows it, how, and what it
 * means. Facilities take their encodings from here (`encode`); a metric not in the table cannot be
 * drawn (it throws), so nothing shows on the city without a row here.
 *
 * Encodings, and only these:
 *   count   as many lit of n as its share (windows, smoke puffs)
 *   level   filled to its share (a tank, crates)
 *   size    as big as its amount, on a log scale between two bounds (a hall's height, a tank's girth):
 *           of two of a kind, the bigger one looks bigger
 *   parts   counted out in standard parts of one fixed size, the same everywhere in the city
 *           (ISSUE-52: a standard part, aligned, so 16 GB and 24 GB, 16 cores and 32, read at a glance and
 *           compare across machines): a machine per core, a bench section per 4 GB, a bay per 256 GB.
 *           A part partly filled is drawn partly: 17.2 GB is four sections and a little.
 *   number  written out (a tally, a roof number), read, never set
 *   state   the four states as lights (lamps, beacons, dark windows)
 */

export type Encoding =
  | { kind: 'count'; n: number }
  | { kind: 'level' }
  | { kind: 'size'; from: number; to: number; min: number; max: number }
  | { kind: 'parts'; each: number; unit: string; group?: { n: number; name: string } }
  | { kind: 'number' }
  | { kind: 'state' }

/** `shows`: the part as a viewer names it, for the key a facility shows when opened. */
/** `scope`: what the reading is measured over, where that matters to where it is drawn (each core on every machine; the whole CPU once, on the workshop). */
export type Metaphor = { id: string; metric: string; part: string; shows: string; encoding: Encoding; meaning: string; scope?: string }

const GB = 1e9, TB = 1e12

export const DICTIONARY: readonly Metaphor[] = [
  // Installed identities are counted exactly; capacity rulers must not merge or multiply them.
  { id: 'process.inspection', metric: 'installed CI pipelines', part: 'inspection gantry', shows: 'Inspection gantries', encoding: { kind: 'number' }, meaning: 'one gantry per installed CI pipeline; not a run or verdict' },
  { id: 'process.shipping', metric: 'installed delivery pipelines', part: 'loading dock', shows: 'Loading docks', encoding: { kind: 'number' }, meaning: 'one dock per installed delivery pipeline; not a run or release' },
  { id: 'process.inputs', metric: 'declared repositories cloned by a pipeline', part: 'repository crate', shows: 'Input crates', encoding: { kind: 'number' }, meaning: 'one crate per declared repository input; missing declarations are unknown' },
  { id: 'cpu.busy', metric: 'CPU busy, as a share of its cores', part: 'hall windows (devices.ts)', shows: 'Hall windows', encoding: { kind: 'count', n: 8 }, meaning: 'as many windows lit as it is busy' },
  { id: 'cpu.smoke', metric: 'CPU busy (the same metric, seen from far off)', part: 'smoke', shows: 'Smoke from the stacks', encoding: { kind: 'count', n: 3 }, meaning: 'as many puffs from each stack as it is busy; none when it does not run' },
  { id: 'cores', metric: 'CPU cores', part: 'hall (height, px)', shows: 'Height of the hall', encoding: { kind: 'size', from: 8, to: 64, min: 34, max: 72 }, meaning: 'the more cores, the taller the hall' },
  { id: 'mem.used', metric: 'memory used, as a share', part: 'tank (cooling water)', shows: 'Water in the tank', encoding: { kind: 'level' }, meaning: 'the water stands as high as memory is used' },
  { id: 'mem.total', metric: 'memory installed', part: 'tank (cooling water) girth, px', shows: 'Size of the water tank', encoding: { kind: 'size', from: 8 * GB, to: 256 * GB, min: 10, max: 22 }, meaning: 'the more memory, the bigger the water tank' },
  { id: 'disk.used', metric: 'disk used, as a share', part: 'tank (fuel)', shows: 'Fuel in the tank', encoding: { kind: 'level' }, meaning: 'the fuel stands as high as the disk is used' },
  { id: 'disk.total', metric: 'disk size', part: 'tank (fuel) girth, px', shows: 'Size of the fuel tank', encoding: { kind: 'size', from: 100 * GB, to: 32 * TB, min: 10, max: 22 }, meaning: 'the bigger the disk, the bigger the fuel tank' },
  { id: 'volume.used', metric: 'a NAS volume used, as a share', part: 'tank (VOL)', shows: 'A tank per volume', encoding: { kind: 'level' }, meaning: 'each volume a tank in the yard, its gauge as high as it is used' },
  { id: 'volume.disks', metric: 'the disks of a volume’s array and their states', part: 'tank lamps', shows: 'Lamps round a volume’s tank', encoding: { kind: 'state' }, meaning: 'a lamp per disk of the volume’s array round its tank’s foot, in the disk’s state' },
  { id: 'pods', metric: 'pods running on a node', part: 'name plate', shows: 'On its name plate', encoding: { kind: 'number' }, meaning: 'how many run on it now, written on its name plate outside the picture' },
  { id: 'identity', metric: 'which machine (from its node name)', part: 'number plate', shows: 'Its two-digit number', encoding: { kind: 'number' }, meaning: 'its house number, large, on the front corner of its ground (servers 01–09 by node, the rest from 10)' },
  { id: 'purpose', metric: 'what it is for (workload pool, cluster role, topology role)', part: 'name plate', shows: 'On its name plate', encoding: { kind: 'number' }, meaning: 'what it is for, written on its name plate outside the picture' },
  // The CPU unit's room, the workshop (a computer is a factory, ISSUE-9).
  { id: 'core.machines', metric: 'CPU cores', part: 'machine tool', shows: 'Lathes', encoding: { kind: 'parts', each: 1, unit: 'core' }, meaning: 'the standard part of compute: one lathe per core (bed, headstock and chuck, tailstock), the same in every factory', scope: 'whole CPU' },
  // The standard parts of memory and storage (proposed 2026-11-19, ISSUE-52; drawn when
  // those units are made). Measured that day: the cluster nodes 24 GB (one 16, one 32) → 6 sections,
  // the Mac minis 17.2 → 4.3, the NAS 7.8 → 1.9, the GPU box 134 → 33.5; disks 500 GB → 2 bays, the Mac
  // minis 245 → 1, NAS volume 2 984 → 3.8, volume 1 24 TB → 94 bays (12 racks).
  { id: 'mem.sections', metric: 'memory installed', part: 'chest freezer', shows: 'Chest freezers', encoding: { kind: 'parts', each: 4 * 2 ** 30, unit: 'GiB' }, meaning: 'the standard part of memory: one chest freezer per 4 GiB of memory installed, whole freezers only (memory comes in modules: 24 GB is six); what is in them fills them in proportion' },
  { id: 'disk.bays', metric: 'disk size', part: 'pallet place', shows: 'Pallet places', encoding: { kind: 'parts', each: 256e9, unit: 'GB', group: { n: 8, name: 'rack' } }, meaning: 'the standard part of storage: one pallet place (or parts bin) per 256 GB; eight make a rack (2 TB)' },
  { id: 'core.busy', metric: 'a core busy, as a share', part: 'lathe bellows cover', shows: 'Lit folds on each lathe', encoding: { kind: 'level' }, meaning: 'the bellows cover along the lathe’s bed, four folds lit from the headstock on as far as that core is busy (the last in part), amber, orange above 85%; dark when idle', scope: 'each core' },
  { id: 'core.busy.all', metric: 'all cores busy, the average of each core', part: 'console desk folds', shows: 'Lit folds on the console desk', encoding: { kind: 'level' }, meaning: 'how busy the cores are together (the average of the lathes’ folds): the same folds on the desk’s slope, eight lit from the left as far as that, amber, orange above 85%; the percent on the plate', scope: 'whole CPU' },
  { id: 'core.freq', metric: 'the cores’ clock (their average), as a share of their top', part: 'console instrument', shows: 'CLOCK on the console', encoding: { kind: 'level' }, meaning: 'how fast the cores run now, in GHz beneath; the dial ends at their top clock, its last 8% the red band', scope: 'whole CPU' },
  { id: 'core.freq.max', metric: 'the cores’ top clock', part: 'the CLOCK dial’s end', shows: 'End of the CLOCK dial', encoding: { kind: 'number' }, meaning: 'the dial runs from stopped to the fastest the cores can run', scope: 'whole CPU' },
  { id: 'sensor.temp', metric: 'a CPU temperature sensor, °C', part: 'console instrument (whole chip) or thermometer (a core)', shows: 'CHIP TEMP on the console', encoding: { kind: 'level' }, meaning: 'a sensor for the whole chip: CHIP TEMP on the console, the needle across 0–100 °C, °C beneath, the red band from the limit the chip itself reports for that sensor (none reported, no red band); a sensor per core: a small thermometer on its machine, red at that limit', scope: 'as the sensor measures: whole CPU or each core' },
  // The memory unit's room, the cold store (ISSUE-9: chest freezers, not a wooden bench;
  // three kinds, not seven — each one readable apart and in the key). A freezer per 4 GB (mem.sections).
  { id: 'mem.held', metric: 'memory in use (installed less available)', part: 'goods in the freezer', shows: 'In use (amber goods)', encoding: { kind: 'level' }, meaning: 'goods packed from the left of the freezers, as much as is in use and cannot be cleared', scope: 'whole unit' },
  { id: 'mem.clearable', metric: 'memory that can be cleared (available less empty: cache)', part: 'goods that can go', shows: 'Can be cleared (pale goods)', encoding: { kind: 'level' }, meaning: 'goods kept while there is room, next after those in use; the first to go when room is needed', scope: 'whole unit' },
  { id: 'mem.empty', metric: 'memory empty', part: 'cold floor of the freezer', shows: 'Empty (bare, frosted)', encoding: { kind: 'level' }, meaning: 'nothing in it: the rest of the freezers', scope: 'whole unit' },
  { id: 'mem.corrupted', metric: 'memory the hardware reports damaged', part: 'red tape on a lid', shows: 'Taped off (red)', encoding: { kind: 'level' }, meaning: 'red tape across the last freezers’ lids, as much as is damaged; none when nothing is', scope: 'whole unit' },
  { id: 'swap.room', metric: 'swap space', part: 'overflow corner', shows: 'Overflow corner (marked floor)', encoding: { kind: 'number' }, meaning: 'floor marked off at the front for what does not fit in the freezers, as long as the swap in the same 4 GB parts', scope: 'whole unit' },
  { id: 'swap.used', metric: 'swap in use, as a share of the swap', part: 'crates in the corner', shows: 'Crates in the corner', encoding: { kind: 'level' }, meaning: 'crates filling the marked floor as far as the swap is used', scope: 'whole unit' },
  { id: 'mem.kinds', metric: 'memory in use, by kind: kept by the system, compressed, programs and the rest', part: 'console split bar', shows: 'IN USE BY KIND on the console', encoding: { kind: 'level' }, meaning: 'what is in use split into what the system keeps (darkest amber), what is compressed (middle) and programs and the rest (lightest), each written beneath; the three add up to what is in use', scope: 'whole unit' },
  { id: 'mem.inuse', metric: 'memory in use, as a share of the installed', part: 'console desk folds', shows: 'Lit folds on the console desk', encoding: { kind: 'level' }, meaning: 'how full the freezers are with goods in use, in the same folds as the CPU console, the percent on the plate', scope: 'whole unit' },
  { id: 'swap.io', metric: 'traffic to and from swap, per second', part: 'console instrument', shows: 'TRAFFIC on the console', encoding: { kind: 'level' }, meaning: 'how fast things move between the freezers and the corner: the needle across 0–10 MB/s, the rate beneath; no red band: no rule watches it', scope: 'whole unit' },
  // The disk unit's room, the warehouse (ISSUE-9): volumes are storage
  // pallet places (disk.bays) on a rack per drive (high-bay for spinning, line-side for solid state), arrays their boards; the factory's warehouse 2026-11-19.
  { id: 'vol.used', metric: 'a volume used, as a share of its size', part: 'cartons on the pallets', shows: 'Cartons (amber)', encoding: { kind: 'level' }, meaning: 'cartons stacked on the volume’s pallet places from the bottom level up (on its drive’s rack, or waiting on the receiving floor where the drive is not reported), as much of it as is taken; the rest empty places', scope: 'each volume' },
  { id: 'vol.redzone', metric: 'a volume’s last places, past the line the disk alert rule draws', part: 'red places', shows: 'Red zone (the last places)', encoding: { kind: 'state' }, meaning: 'the volume’s places past the alert rule’s line are red, empty ones a red hole, cartons in them red: how close the disk is to full shows where the stack meets the red; a machine no rule watches has no red zone', scope: 'each volume' },
  { id: 'vol.readonly', metric: 'a volume mounted read-only', part: 'red chain', shows: 'Red chain: READ ONLY', encoding: { kind: 'state' }, meaning: 'a red chain across the volume’s rack: it can only be read (often a failing drive); none when it can be written', scope: 'each volume' },
  { id: 'vol.errors', metric: 'read, write and corruption errors the file system counted on a volume', part: 'red tape', shows: 'Red tape: ERRORS', encoding: { kind: 'number' }, meaning: 'red tape across the volume’s rack with the count; none when there are none', scope: 'each volume' },
  { id: 'drive.shelf', metric: 'a drive and its kind (solid state or spinning) and model', part: 'rack', shows: 'Racks', encoding: { kind: 'number' }, meaning: 'one rack per drive, its form its kind: high-bay pallet racking with a stacker crane (fetched by the crane, slow) for spinning, a line-side rack of parts bins (by hand, fast) for solid state, a plain low pallet rack when the kind is not read; the model (or device) on its end plate', scope: 'each drive' },
  { id: 'drive.rpm', metric: 'a spinning drive’s speed', part: 'end plate', shows: 'RPM on the end plate', encoding: { kind: 'number' }, meaning: 'written after the model on the rack’s end plate', scope: 'each drive' },
  { id: 'drive.busy', metric: 'a drive busy, as a share of the time', part: 'end plate folds', shows: 'Lit folds on each end plate', encoding: { kind: 'level' }, meaning: 'four folds on the rack’s end plate lit from the left as far as the drive is busy, amber, orange above 85% — the lathes’ folds', scope: 'each drive' },
  { id: 'drive.traffic', metric: 'a drive read and written, per second', part: 'end plate', shows: 'OUT / IN on the end plate', encoding: { kind: 'number' }, meaning: 'goods going out (read) and coming in (written), per second, on the rack’s end plate', scope: 'each drive' },
  { id: 'drive.ops', metric: 'a drive’s reads and writes, per second', part: 'end plate', shows: 'Loads a second on the end plate', encoding: { kind: 'number' }, meaning: 'how many loads a second, on the rack’s end plate', scope: 'each drive' },
  { id: 'drive.latency', metric: 'a drive’s time per read or write', part: 'end plate', shows: 'Time per load on the end plate', encoding: { kind: 'number' }, meaning: 'how long each load takes, on the rack’s end plate', scope: 'each drive' },
  { id: 'drive.temp', metric: 'a drive’s own temperature, °C', part: 'thermometer', shows: 'Thermometer on the rack', encoding: { kind: 'level' }, meaning: 'the small thermometer the lathes carry, on the rack’s upright, 0–100 °C, red at the limit the drive itself reports (none reported, never red)', scope: 'each drive' },
  { id: 'array.state', metric: 'a RAID array’s state', part: 'array board', shows: 'Array boards', encoding: { kind: 'state' }, meaning: 'a board per array with its state: ACTIVE (working), anything else written in red', scope: 'each array' },
  { id: 'array.disks', metric: 'an array’s drives by state', part: 'lamps on the board', shows: 'Lamps: active, failed, spare', encoding: { kind: 'state' }, meaning: 'a lamp per drive: green active, red failed, grey spare', scope: 'each array' },
  { id: 'array.sync', metric: 'how far an array is in step with itself', part: 'strip on the board', shows: 'Strip on the board', encoding: { kind: 'level' }, meaning: 'a strip filling as far as the array is in step, full at 100%', scope: 'each array' },
  { id: 'disk.used.all', metric: 'all volumes used, as a share of their size', part: 'console desk folds', shows: 'Lit folds on the console desk', encoding: { kind: 'level' }, meaning: 'how full all the volumes are together, in the same folds, the percent on the plate', scope: 'whole unit' },
  { id: 'drive.busy.all', metric: 'the drives busy, their average', part: 'console instrument', shows: 'BUSY on the console', encoding: { kind: 'level' }, meaning: 'how busy the drives are on average: the needle across 0–100%, the red band from 85%', scope: 'whole unit' },
  // The counter room (a software building's room is a Go package; its first unit, 2026-11-23, 箭10 定). A request
  // is a car in this city (RULES: cars drive to the counter), people are agents: so a package's routes are a
  // drive-through, one kiosk per route, its lane in front.
  { id: 'counter.windows', metric: 'request-response routes a package handles (the contract)', part: 'drive-through kiosk', shows: 'Kiosks', encoding: { kind: 'parts', each: 1, unit: 'route' }, meaning: 'the standard part of serving: one kiosk per route this package handles, its method and path on the plate before it', scope: 'each route' },
  { id: 'counter.queue', metric: 'requests a minute to a route, last hour, in four steps (none 0, few under 1, busy under 10, jammed 10 or more)', part: 'cars in the lane', shows: 'Cars waiting', encoding: { kind: 'count', n: 3 }, meaning: 'no car: no request in the hour; one: under one a minute; two: under ten; three: ten or more. The number is on the card', scope: 'each route' },
  { id: 'counter.shutter', metric: 'a route not requested since its process started (no series yet)', part: 'roller shutter', shows: 'Shutter down', encoding: { kind: 'state' }, meaning: 'the kiosk shuttered: not measured, which is not zero; a route the metric cannot name (a wildcard proxy) is shuttered too, with a question mark', scope: 'each route' },
  { id: 'counter.errors', metric: 'a route answered with a 5xx in the last hour (the status bucket only)', part: 'lamp on the kiosk roof', shows: 'Red lamp', encoding: { kind: 'state' }, meaning: 'red: at least one 5xx answer in the hour; dark: none; no lamp on a shuttered kiosk', scope: 'each route' },
  { id: 'counter.elsewhere', metric: 'a route another domain promises, handled in this package', part: 'tag on the kiosk', shows: 'Tag: the promising domain', encoding: { kind: 'number' }, meaning: 'the contract says another domain serves it, the code serves it here: the mismatch shown where the work is done', scope: 'each route' },
  { id: 'building.flow', metric: 'requests a minute to all a building\'s routes, last hour, in the counters\' four steps', part: 'cars at the door', shows: 'Cars at the door', encoding: { kind: 'count', n: 3 }, meaning: 'the building\'s one reading outside: no car, none in the hour; one, under one a minute; two, under ten; three, ten or more. Errors and each route are inside, in its rooms', scope: 'whole building' },
  { id: 'counter.traffic', metric: 'requests a minute to all the package\'s routes, last hour', part: 'console instrument', shows: 'REQ/MIN on the console', encoding: { kind: 'level' }, meaning: 'the needle on a log scale from 0.1 to 1000 a minute, the number beneath', scope: 'whole package' },
  { id: 'counter.failed', metric: '5xx answers as a share of all, last hour', part: 'console instrument', shows: '5XX on the console', encoding: { kind: 'level' }, meaning: 'the needle across 0–10%, the red band from the share at which monitoring alerts (not read, no red band)', scope: 'whole package' },
  { id: 'state', metric: 'how it stands: online, standby, down, unread', part: 'lights, beacon', shows: 'Lights and beacon', encoding: { kind: 'state' }, meaning: 'lit and running; cold and dark; a red beacon; grey and empty' },
]

const byId = new Map(DICTIONARY.map(m => [m.id, m]))
let seen: Set<string> | null = null

/** What a drawing looked up in the table: the rows a facility really draws, for its key (and its test). */
export function rowsDrawn<T>(draw: () => T): { out: T; ids: string[] } {
  const before = seen
  seen = new Set()
  try { const out = draw(); return { out, ids: [...seen] } } finally { seen = before }
}

/** A metaphor by its metric; drawing a metric the dictionary does not have is an error. */
export function metaphor(id: string): Metaphor {
  const m = byId.get(id)
  if (!m) throw new Error(`metaphor dictionary: no row for "${id}" — add it before drawing it`)
  seen?.add(id)
  return m
}

/**
 * A metric's value as its metaphor shows it: for count, how many are lit (a share in, a whole number
 * out; 0 when nothing is read); for level, the share (null when nothing is read); for size, the
 * dimension (its lower bound when nothing is read).
 */
export function encode(id: string, v: number | null): number | null {
  const e = metaphor(id).encoding
  if (e.kind === 'count') return v == null ? 0 : Math.max(v > 0.005 ? 1 : 0, Math.round(Math.min(1, v) * e.n))
  if (e.kind === 'level') return v == null ? null : Math.max(0, Math.min(1, v))
  if (e.kind === 'size') {
    if (v == null || v <= 0) return e.min
    const t = (Math.log(v) - Math.log(e.from)) / (Math.log(e.to) - Math.log(e.from))
    return e.min + (e.max - e.min) * Math.max(0, Math.min(1, t))
  }
  if (e.kind === 'parts') return v == null || v < 0 ? null : v / rulerOf(id)
  return v
}

/**
 * The rulers (ISSUE-9: because there is a standard, it can be adjusted — a different
 * ruler draws a different picture of the same reality; this is what keeps the city maintainable and
 * elastic). A standard part's size is how the city measures, not what the system is: a viewer may
 * set another size for a while (the workshop's Rulers panel), and every drawing that counts that part
 * redraws; the readings do not change. The table holds the defaults; an override lasts until reset.
 */
const rulers = new Map<string, number>()

/** The size of one standard part now: the viewer's ruler if set, else the table's default. */
export function rulerOf(id: string): number {
  const e = metaphor(id).encoding
  if (e.kind !== 'parts') throw new Error(`"${id}" is not a standard part`)
  return rulers.get(id) ?? e.each
}

const listeners = new Set<() => void>()
/** Be told when a viewer changes a ruler (the pictures that count that part redraw). */
export function onRulers(fn: () => void): () => void { listeners.add(fn); return () => { listeners.delete(fn) } }

/** Set a ruler (a size above zero), or put it back to the table's default (null). */
export function setRuler(id: string, each: number | null) {
  rulerOf(id)
  if (each == null) rulers.delete(id)
  else if (!(each > 0)) throw new Error(`a ruler is a size above zero, not ${each}`)
  else rulers.set(id, each)
  for (const fn of listeners) fn()
}

/**
 * Draw with a ruler for a while (synchronously), then put the previous one back: how one room uses a
 * coarser ruler of its own without changing the viewer's.
 */
export function withRuler<T>(id: string, each: number, draw: () => T): T {
  const before = rulers.get(id)
  rulers.set(id, each)
  try { return draw() } finally { if (before == null) rulers.delete(id); else rulers.set(id, before) }
}

/**
 * The ruler a room needs (ISSUE-9: to show detail you need the room for it, or the detail
 * blurs): the ruler as it stands if the room's largest size holds its parts; else the smallest whole multiple
 * of it that does (one machine for 2, 3, 4… cores), up to 64. The room grows first, the ruler only after.
 */
export function rulerToFit(id: string, fits: () => boolean): number {
  const base = rulerOf(id)
  for (let k = 1; k <= 64; k++) if (withRuler(id, base * k, fits)) return base * k
  return base * 64
}

/** The rulers as they stand, for the keys pictures are cached under: another ruler is another picture. */
export const rulersKey = () => [...rulers.entries()].sort().map(([k, v]) => `${k}=${v}`).join(',')

/** Every standard part, from the table: one size each, the same everywhere. */
export const STANDARD_PARTS = () => DICTIONARY.filter(m => m.encoding.kind === 'parts')
