import {
  bounds,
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
  if (!inGarden(at) || onPath(at, paths, 0.8) || onPath(at, bridges, 1.3) || !ground(at)) return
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
for (const at of benches) {
  for (const offset of [-0.7, 0, 0.7]) obstacles.push({ x: at.x + offset, z: at.z, radius: 0.38 })
}

export function clear(at: Point, margin = 0.25) {
  return !obstacles.some(
    (o) => Math.abs(o.x - at.x) < o.radius + margin && distance(at, o) < o.radius + margin,
  )
}
export function canWalk(at: Point) {
  return ground(at) && clear(at) && !onRail(at)
}
function onRail(at: Point) {
  return bridges.some((bridge) => {
    const a = bridge.points[0],
      b = bridge.points[bridge.points.length - 1]
    if (distance(at, a) < bridge.width / 2 + 0.2 || distance(at, b) < bridge.width / 2 + 0.2) return false
    return onPath(at, [bridge], 0.23) && !onPath(at, [bridge], -0.33)
  })
}

export function advance(pose: Pose, right: number, forward: number, dt: number) {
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
    if (canWalk(p(x, z))) {
      pose.x = x
      pose.z = z
    } else if (canWalk(p(x, pose.z))) pose.x = x
    else if (canWalk(p(pose.x, z))) pose.z = z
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
// Compute once per planting, independent of the render loop.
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
    for (const step of steps) {
      const next = id + step
      if (cells[next] !== -1) continue
      if (!canWalk(point(next))) {
        cells[next] = -2
        continue
      }
      const a = point(id),
        b = point(next)
      if (!passable(a, b)) continue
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
