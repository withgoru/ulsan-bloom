import { bearing, clamp, distance, p, random, type Point, type Pose } from '../world.ts'
import { places } from '../places.ts'
import type { Bloom } from '../storage.ts'

// The visitor faces inland. X increases towards the railway, Z towards the
// waterfront. All marks, paths, relief and camera shots use this one plan.
export const width = 110,
  depth = 90
export const entrance: Pose = { x: 54, z: 77.8, yaw: 0, pitch: -0.055 }
export const pool = p(69, 44)
export const theatre = p(38, 74)
export const flowerBed = p(47, 71)
export const island = p(54, 113)
export const crossings = [26, 48, 55]
export const stream = (z: number) => 41 - 0.19 * z + 3.85 * Math.sin(z * 0.063 + 0.34)
export const bank = (z: number) => 2.05 + 0.032 * z + 0.55 * Math.sin(z * 0.144)
export const railEdge = (z: number) => 89 + 15 * Math.sin(z * 0.026)
export const westEdge = (z: number) => 3 + 0.004 * (z - 46) ** 2
export const shore = (x: number) => 84 + 2.1 * Math.sin(x * 0.048 - 0.6)
export const poolDistance = (x: number, z: number) => Math.hypot((x - pool.x) / 10.6, (z - pool.z) / 6.55)
export const hill = (x: number, z: number) => {
  const d = Math.hypot((x - 10) / 24, (z - 41) / 35)
  return 6.4 * Math.max(0, 1 - d * d) ** 2 * clamp((stream(z) - bank(z) - x) / 7, 0, 1)
}
export function isBridge(x: number, z: number) {
  return Math.abs(x - stream(z)) < bank(z) + 1.7 && crossings.some((b) => Math.abs(z - b) < 1.88)
}
export function land(x: number, z: number) {
  return z > 3 && z < shore(x) && x > westEdge(z) && x < railEdge(z)
}
export const arrivalHeight = (at: Point) => (isBridge(at.x, at.z) ? 0.1 : hill(at.x, at.z))

export const goldIds = [
  'base',
  'ship',
  'car',
  'petro',
  'data',
  'munsu',
  'battery',
  'hydrogen',
  'wind',
] as const
export const silkIds = ['blue', 'red', 'yellow', 'white', 'black'] as const
export type Gold = (typeof goldIds)[number]
export type Silk = (typeof silkIds)[number]
export type Mark = Gold | Silk
export const allIds: readonly Mark[] = [...goldIds, ...silkIds]
export const isGold = (id: Mark): id is Gold => (goldIds as readonly string[]).includes(id)
export const position: Record<Mark, Point> = {
  base: p(54, 71),
  ship: p(40, 64),
  car: p(51, 54),
  petro: p(46, 33),
  data: p(69, 19),
  munsu: p(84, 31),
  battery: p(82, 52),
  hydrogen: p(73, 65),
  wind: p(86, 77),
  blue: p(96, 43),
  red: p(65, 77),
  yellow: p(56, 44),
  white: p(17, 44),
  black: p(53, 13),
}
export const exhibits: Record<Gold, Point & { radius: number }> = {
  base: { ...theatre, radius: 6.9 },
  ship: { ...p(32, 62), radius: 5.65 },
  car: { ...p(55.5, 60), radius: 4.45 },
  petro: { ...p(53, 31), radius: 4.75 },
  data: { ...p(70, 11.8), radius: 4.98 },
  munsu: { ...p(92, 30), radius: 6.5 },
  battery: { ...p(89, 54), radius: 4.4 },
  hydrogen: { ...p(79.8, 67.5), radius: 4.7 },
  wind: { ...p(87, 94), radius: 3 },
}
export const tower = p(10, 40)
const hardEdges = [...Object.values(exhibits), { ...tower, radius: 3.6 }, { ...flowerBed, radius: 1.65 }]
export function walkable(at: Point) {
  const { x, z } = at
  if (!land(x, z) || z < 6 || z > shore(x) - 3.45 || x < westEdge(z) + 1.3 || x > railEdge(z) - 1.8)
    return false
  if (trunks[Math.floor(x)].some((t) => distance(at, t) < 0.34)) return false
  if (poolDistance(x, z) < 1.085 || hardEdges.some((o) => distance(at, o) < o.radius + 0.4)) return false
  return Math.abs(x - stream(z)) > bank(z) + 0.48 || isBridge(x, z)
}
export const districtAt = ({ x, z }: Point) => {
  if (isBridge(x, z)) return '물길 다리'
  if (x < stream(z)) return '숲 전망길'
  if (z > 69) return x < 53 ? '물빛극장' : '해안 산책로'
  if (z < 23) return '기억의 숲'
  if (x > 80) return '철길정원'
  if (x < 53) return '산업정원'
  return '물의 정원'
}
export type Route = Point[]
const poly = (...coords: [number, number][]): Route => coords.map(([x, z]) => p(x, z))
export const lanes: Route[] = [
  poly(
    [54, 80],
    [54, 71],
    [48, 66],
    [40, 64],
    [38, 56],
    [42, 48],
    [46, 33],
    [51, 23],
    [53, 13],
    [59, 10],
    [63, 14],
    [69, 19],
    [78, 22],
    [84, 31],
    [84, 37],
    [82, 45],
    [82, 52],
    [79, 59],
    [73, 65],
    [66, 69],
    [54, 71],
  ),
  poly([40, 64], [43, 59], [51, 54], [55, 49], [56, 44], [57, 39], [46, 33]),
  poly([51, 54], [62, 55], [70, 55], [78, 54], [82, 52]),
  poly([56, 44], [60, 39], [67, 34], [76, 34], [84, 31]),
  poly([67, 34], [65, 25], [69, 19]),
  poly([62, 55], [64, 62], [66, 69], [65, 77], [54, 78], [46, 77]),
  poly([73, 65], [73, 72], [76, 77], [86, 77], [92, 73], [94, 65], [96, 43], [87, 40], [84, 37]),
  poly([65, 77], [76, 77]),
  poly([82, 52], [87, 47], [96, 43]),
  poly([43, 48], [32, 48], [23, 48], [17, 44], [15, 35], [21, 26], [36, 26], [49, 26]),
  poly([17, 44], [12, 48], [12, 55], [19, 55], [25, 55], [37, 55], [36, 48]),
  poly([48, 67], [47, 71], [46, 77]),
  poly([62, 55], [60, 50], [56, 44]),
]
export function gap(at: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    z = b.z - a.z
  const t = clamp(((at.x - a.x) * x + (at.z - a.z) * z) / (x * x + z * z || 1), 0, 1)
  return Math.hypot(at.x - a.x - t * x, at.z - a.z - t * z)
}
export function onLane(at: Point, margin: number) {
  return lanes.some((line) => line.some((b, i) => i > 0 && gap(at, line[i - 1], b) < margin))
}

// Keep the trunks common to both versions of the site, so the wave of
// planting can never strand the visitor inside a newly grown tree.
function grove() {
  const rand = random(2815),
    result: (Point & { height: number })[] = []
  for (let i = 0; i < 510; i++) {
    const x = 1 + rand() * (width - 2),
      z = rand() * 81
    const at = p(x, z)
    const west = x < stream(z)
    const border = west || x > railEdge(z) - 1.25 || z < 5
    if (!border && rand() > 0.16) continue
    if (Math.abs(x - stream(z)) < bank(z) + 0.95 || poolDistance(x, z) < 1.3 || onLane(at, 2)) continue
    if (
      hardEdges.some((o) => distance(at, o) < o.radius + 1.52) ||
      Object.values(position).some((o) => distance(at, o) < 3.4)
    )
      continue
    if (result.some((o) => distance(at, o) < (border ? 1.8 : 3.1))) continue
    result.push({ ...at, height: (west ? 3.4 : 2.8) + rand() * (border ? 4.6 : 2.9) })
  }
  return result
}
export const forest = grove()
const trunks = Array.from({ length: width }, (_, x) =>
  forest.filter((t) => t.x >= x - 0.34 && t.x <= x + 1.34),
)

export interface MemorialRecord {
  active: boolean
  earned: Mark[]
  pose: Pose
  target?: Mark
  pending?: Gold | 'dance' | 'finish'
}
export const unlocked = (b: Bloom) =>
  Boolean(
    b.found &&
      b.site &&
      Array.isArray(b.quest?.coins) &&
      places.every((place) => b.quest!.coins.includes(place.id)),
  )
export const newRecord = (): MemorialRecord => ({ active: true, earned: [], pose: { ...entrance } })
export const has = (record: MemorialRecord, id: Mark) => record.earned.includes(id)
export const restored = (record: MemorialRecord) => goldIds.every((id) => has(record, id))
export const canDance = (record: MemorialRecord) => silkIds.every((id) => has(record, id))
export const available = (record: MemorialRecord, id: Mark) =>
  !has(record, id) && (id === 'base' || has(record, 'base'))
export const goal = (record: MemorialRecord) =>
  record.target && available(record, record.target)
    ? record.target
    : allIds.find((id) => available(record, id))
export const countGold = (record: MemorialRecord) => record.earned.filter(isGold).length
export const countSilk = (record: MemorialRecord) => record.earned.length - countGold(record)
export function restoreMemorial(b: Bloom) {
  const record = b.memorial
  if (!record || !unlocked(b) || !Array.isArray(record.earned)) {
    delete b.memorial
    return
  }
  record.active = record.active === true
  record.earned =
    record.earned[0] === 'base' ? [...new Set(record.earned.filter((id) => allIds.includes(id)))] : []
  const q = record.pose
  if (!q || ![q.x, q.z, q.pitch, q.yaw].every(Number.isFinite) || !walkable(q)) record.pose = { ...entrance }
  if (record.target && (!allIds.includes(record.target) || !available(record, record.target)))
    delete record.target
  const next = record.pending
  if (
    next &&
    !(next === 'dance'
      ? canDance(record)
      : next === 'finish'
        ? restored(record)
        : isGold(next) && has(record, next))
  )
    delete record.pending
}
export function gather(record: MemorialRecord): Mark | undefined {
  if (!record.active || record.pending) return
  const id = allIds.find((key) => available(record, key) && distance(record.pose, position[key]) <= 1.88)
  if (!id) return
  record.earned.push(id)
  if (record.target === id) delete record.target
  if (isGold(id)) record.pending = id
  else if (canDance(record)) record.pending = 'dance'
  return id
}

// Build the walkable graph once. Only retarget the search when its destination
// changes. Both the painted guide and the 3D trail use the resulting polyline.
const cols = width + 1,
  rows = depth + 1,
  size = cols * rows
const toIndex = (q: Point) => Math.round(q.z) * cols + Math.round(q.x)
const point = (idx: number) => p(idx % cols, Math.floor(idx / cols))
const lattice = new Uint8Array(size)
let previous: Mark | undefined
const nearer = new Int16Array(size)
const queue = new Int16Array(size)
export function clearSegment(a: Point, b: Point) {
  const steps = Math.ceil(distance(a, b) * 5)
  for (let j = 1; j <= steps; j++)
    if (!walkable(p(a.x + ((b.x - a.x) * j) / steps, a.z + ((b.z - a.z) * j) / steps))) return false
  return true
}
export function route(from: Point, target: Mark): Route {
  const to = position[target]
  if (clearSegment(from, to)) return [from, to]
  if (!previous) for (let i = 0; i < size; i++) lattice[i] = Number(walkable(point(i)))
  if (target !== previous) {
    nearer.fill(-1)
    const end = toIndex(to)
    let last = 1
    queue[0] = nearer[end] = end
    for (let i = 0; i < last; i++) {
      const idx = queue[i]
      for (const n of [idx + 1, idx - 1, idx + cols, idx - cols])
        if (lattice[n] && nearer[n] === -1 && clearSegment(point(idx), point(n))) {
          nearer[n] = idx
          queue[last++] = n
        }
    }
    previous = target
  }
  let cursor = toIndex(from)
  if (nearer[cursor] < 0 || !clearSegment(from, point(cursor))) {
    const n = cursor
    const possible = [
      n + 1,
      n - 1,
      n + cols,
      n - cols,
      n + cols + 1,
      n - cols - 1,
      n + cols - 1,
      n - cols + 1,
    ]
    cursor = possible.find((i) => nearer[i] >= 0 && clearSegment(from, point(i))) ?? n
  }
  if (nearer[cursor] < 0) return [from]
  const chain: Point[] = [from, point(cursor)]
  while (nearer[cursor] !== cursor) {
    cursor = nearer[cursor]
    chain.push(point(cursor))
  }
  const line = [from]
  for (let i = 0; i < chain.length - 1; ) {
    let j = chain.length - 1
    while (j > i + 1 && !clearSegment(chain[i], chain[j])) j--
    line.push(chain[j])
    i = j
  }
  return line
}
export function faceNext(record: MemorialRecord) {
  const dest = goal(record)
  if (!dest) return
  const next = route(record.pose, dest)[1]
  if (next) Object.assign(record.pose, { yaw: bearing(record.pose, next), pitch: -0.07 })
}

// A reload before the visitor has finished reading must not silently skip
// the final view. Replays are presentation only and never reach this step.
export function acknowledge(record: MemorialRecord) {
  const pending = record.pending
  if (!pending) return
  if (pending !== 'dance' && pending !== 'finish' && restored(record)) record.pending = 'finish'
  else delete record.pending
  return record.pending
}
