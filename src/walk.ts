import {
  hallSign,
  places,
  pavilionBlocked,
  clearForPlace,
  heronBase,
  walkwayPiers,
  roadPiers,
} from './places.ts'
import {
  gardenExtent as bounds,
  arches,
  milkyWay,
  tower,
  bridges,
  clamp,
  distance,
  ground,
  inGarden,
  onPath,
  p,
  paths,
  random,
  sites,
  start,
  type Point,
  type Pose,
  type Path,
} from './world.ts'

export type Obstacle = Point & { radius: number }
export type Tree = Obstacle & { size: number; kind: 'round' | 'spire' | 'blossom' }
export const benches = [p(263, 86.5), p(284, 115.25), p(330, 88), p(166, 85), p(55, 42)]
export const signs = [
  { x: 275.1, z: 115.6, north: true, names: ['십리대숲', '태화강변', '십리대밭교'], arrows: [0, 0, -1] },
  { x: 269, z: 94, north: false, names: ['초화정원', '삼호지구', '십리대밭교'], arrows: [0, -1, 1] },
]
export const trees: Tree[] = []
const obstacles: Obstacle[] = []
const rng = random(9288)

function plant(at: Point, kind: Tree['kind'], size: number) {
  if (
    !clearForPlace(at, 1.4) ||
    !inGarden(at) ||
    onPath(at, paths, 0.8) ||
    onPath(at, bridges, 1.3) ||
    !ground(at)
  )
    return
  if ([...sites, ...benches, start].some((o) => distance(at, o) < 3.8)) return
  if (trees.some((t) => distance(at, t) < 2.9)) return
  trees.push({ ...at, radius: 0.24, size, kind })
}
for (let i = 0; i < 780; i++) {
  const at = p(18 + rng() * 328, 26 + rng() * 105)
  plant(at, rng() < 0.13 ? 'blossom' : 'round', 3.1 + rng() * 3.3)
}
for (let i = 0; i < 27; i++) {
  plant(p(209 + i * 5, 77 + Math.sin(i / 7) * 5 - Math.max(0, i - 16) * 1.85), 'spire', 6 + rng() * 2)
}
obstacles.push(...trees, ...signs.map((s) => ({ ...s, radius: 0.22 })))
for (const { board } of places) obstacles.push({ ...board, radius: 0.55 })
const gate = arches.points[0]
obstacles.push({ x: gate.x + heronBase.x, z: gate.z + heronBase.z, radius: 0.32 })
for (const { x, z } of walkwayPiers) obstacles.push({ x: tower.x + x, z: tower.z + z, radius: 0.19 })
const road = milkyWay.points[0],
  other = milkyWay.points.at(-1)!
const angle = Math.atan2(other.z - road.z, other.x - road.x)
for (const { x, z } of roadPiers)
  obstacles.push({
    x: road.x + x * Math.cos(angle) - z * Math.sin(angle),
    z: road.z + x * Math.sin(angle) + z * Math.cos(angle),
    radius: 1,
  })
for (const at of benches) {
  for (const offset of [-0.7, 0, 0.7]) obstacles.push({ x: at.x + offset, z: at.z, radius: 0.38 })
}

export function clear(at: Point, margin = 0.25) {
  return !obstacles.some(
    (o) => Math.abs(o.x - at.x) < o.radius + margin && distance(at, o) < o.radius + margin,
  )
}
export function canWalk(at: Point) {
  return ground(at) && !pavilionBlocked(at) && clear(at) && !onRail(at)
}
// The mesh rails run straight from end to end. Leave both entrances open
// while preventing a diagonal shortcut through the first post on either end.
const railSections = bridges.map(({ points, width }) => {
  const a = points[0],
    b = points.at(-1)!,
    length = distance(a, b)
  return { a, length, dx: (b.x - a.x) / length, dz: (b.z - a.z) / length, side: width / 2 - 0.11 }
})
function onRail(at: Point) {
  return railSections.some(({ a, length, dx, dz, side }) => {
    const x = at.x - a.x,
      z = at.z - a.z
    const along = x * dx + z * dz
    if (along < -0.24 || along > length + 0.24) return false
    return Math.abs(Math.abs(z * dx - x * dz) - side) < 0.29
  })
}

// Stop the sight line just short of the board's own collision radius.
// A nearby sign behind a railing or across water is not readable.
export function nearbyPlace(at: Point) {
  // The rail-mounted sign can only be read from the deck. Its feet are on
  // the existing handrail, so it takes no space out of the walking lane.
  if (distance(at, hallSign.board) <= 4.25 && onPath(at, [arches])) return hallSign
  return places.find(({ board }) => {
    const d = distance(at, board)
    if (d > 5.25) return false
    const f = Math.min(1, 0.88 / d)
    return passable(at, p(board.x + (at.x - board.x) * f, board.z + (at.z - board.z) * f))
  })
}

export function advance(
  pose: Pose,
  right: number,
  forward: number,
  dt: number,
  allowed: (p: Point) => boolean = canWalk,
) {
  const length = Math.hypot(right, forward)
  if (!length) return
  const speed = (Math.min(dt, 0.18) * 5.6) / Math.max(length, 1)
  const cos = Math.cos(pose.yaw),
    sin = Math.sin(pose.yaw)
  const dx = (forward * sin + right * cos) * speed
  const dz = (-forward * cos + right * sin) * speed
  const count = Math.ceil(Math.hypot(dx, dz) / 0.12)
  // Short substeps avoid skipping narrow edges. Slide along an obstruction.
  for (let i = 0; i < count; i++) {
    const x = pose.x + dx / count,
      z = pose.z + dz / count
    if (allowed(p(x, z))) {
      pose.x = x
      pose.z = z
    } else if (allowed(p(x, pose.z))) pose.x = x
    else if (allowed(p(pose.x, z))) pose.z = z
  }
}

export function turn(pose: Pose, dx: number, dy: number, scale: number) {
  pose.yaw += dx * scale
  pose.pitch = clamp(pose.pitch - dy * scale, -0.99, 1.15)
}

export function passable(a: Point, b: Point) {
  const steps = Math.ceil(distance(a, b) / 0.125)
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    if (!canWalk(p(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t))) return false
  }
  return true
}

// A small grid guides the visitor around water and through gaps in the grove.
// The walkable grid does not depend on the selected destination. Cache tested
// edges so selecting another route never repeats the geometric collision tests.
const links = new Uint8Array(bounds.width * bounds.height)
const visited = new Uint8Array(links.length)
const walkable = new Int8Array(links.length)
export function trailTo(target: Point) {
  const { width, height } = bounds
  const cells = new Int32Array(width * height)
  cells.fill(-1)
  const root = Math.round(target.z) * width + Math.round(target.x)
  const queue = [root]
  cells[root] = root
  const point = (id: number) => p(id % width, Math.floor(id / width))
  const steps = [1, -1, width, -width, width - 1, width + 1, -width - 1, -width + 1]
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i]
    for (let dir = 0; dir < steps.length; dir++) {
      const next = id + steps[dir]
      if (cells[next] !== -1) continue
      if (!walkable[next]) walkable[next] = canWalk(point(next)) ? 1 : -1
      if (walkable[next] < 0) continue
      const bit = 1 << dir
      if (!(visited[id] & bit)) {
        visited[id] |= bit
        if (passable(point(id), point(next))) links[id] |= bit
      }
      if (!(links[id] & bit)) continue
      queue.push(next)
      cells[next] = id
    }
  }
  return (at: Point): Path => {
    const points = [at]
    let id = Math.round(at.z) * width + Math.round(at.x)
    const safe = (index: number) => cells[index] >= 0 && passable(at, point(index))
    if (!safe(id)) id += steps.find((step) => safe(id + step)) ?? 0
    if (cells[id] >= 0) {
      if (distance(at, point(id)) > 0.01) points.push(point(id))
      while (id !== root) {
        id = cells[id]
        points.push(point(id))
      }
      points.push(target)
    }
    return { points, width: 0.65 }
  }
}
