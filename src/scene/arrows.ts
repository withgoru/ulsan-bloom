import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { distance, p, type Point, type Pose } from '../world.ts'
import { Batch, color, v } from './mesh.ts'
import { passable } from '../walk.ts'

// A gold chevron lying on the ground, pointing along -Z.
export function arrow() {
  const g = new Batch()
  for (const s of [-1, 1]) {
    const x = s * 0.21
    g.quad(v(0, 0, -0.2), v(0, 0, -0.04), v(x, 0, 0.135), v(x, 0, -0.025), color('#ffe27b'), color('#fffddd'))
  }
  return g.build(
    new MeshBasicMaterial({ side: DoubleSide, vertexColors: true, transparent: true, depthWrite: false }),
  )
}

// On pale sand and among flowers the plain chevron disappears. This one has a
// dark rim and is drawn over the low planting.
function chevron(rim: string, fill: string) {
  const g = new Batch()
  for (const [grow, tone, y] of [
    [0.055, rim, 0],
    [0, fill, 0.002],
  ] as const)
    for (const s of [-1, 1]) {
      const x = s * (0.21 + grow)
      g.quad(
        v(0, y, -0.2 - grow * 1.4),
        v(0, y, -0.04 + grow * 1.4),
        v(x, y, 0.135 + grow),
        v(x, y, -0.025 - grow),
        color(tone),
      )
    }
  return g.build(
    new MeshBasicMaterial({
      side: DoubleSide,
      vertexColors: true,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  )
}

// Arrows belong to the ground, not to the visitor: the route is kept while they
// stay near it, and the spacing is measured from its far end.
export class Arrows {
  readonly root = new Group()
  // The same two colours as the trails on the map.
  private gold = chevron('#5a3509', '#ffbe19')
  private pink = chevron('#6e1230', '#ff7397')
  private marks: Mesh[] = Array.from({ length: 9 }, () => new Mesh(this.gold.geometry, this.gold.material))
  private route: Point[] = []
  constructor() {
    for (const mark of this.marks) {
      mark.renderOrder = 2
      mark.scale.setScalar(1.35)
      mark.visible = false
      this.root.add(mark)
    }
  }
  lay(path: Point[] | undefined, pose: Pose, height: (at: Point) => number, flower: boolean) {
    const { geometry, material } = flower ? this.pink : this.gold
    for (const mark of this.marks) {
      mark.visible = false
      mark.geometry = geometry
      mark.material = material
    }
    if (!path || path.length < 2) {
      this.route = []
      return
    }
    const end = path[path.length - 1],
      kept = this.route[this.route.length - 1]
    let here = kept && distance(kept, end) < 0.01 ? nearest(this.route, pose) : undefined
    if (!here || here.off > 2.5 || !passable(pose, here.point)) {
      // The first point is the visitor; the rest is fixed to the walking grid.
      this.route = path.length > 2 ? path.slice(1) : path
      here = nearest(this.route, pose)
    }
    const total = length(this.route)
    let along = total - Math.floor((total - here.along - 2.2) / 1.3) * 1.3
    for (const mark of this.marks) {
      // The last arrow stops short of the destination.
      if (along > total - 0.9) return
      const at = pointAt(this.route, along)
      if (distance(at, pose) > 12) return
      // Looking a little ahead and behind softens the corners of the grid.
      const from = pointAt(this.route, along - 0.6),
        to = pointAt(this.route, along + 0.6),
        span = distance(from, to)
      mark.position.set(at.x, height(at) + 0.07, at.z)
      mark.rotation.set(
        Math.atan((height(to) - height(from)) / span),
        Math.atan2(from.x - to.x, from.z - to.z),
        0,
        'YXZ',
      )
      mark.visible = true
      along += 1.3
    }
  }
}

const length = (route: Point[]) =>
  route.reduce((sum, b, i) => (i ? sum + distance(route[i - 1], b) : 0), 0)

function pointAt(route: Point[], along: number) {
  let i = 1
  for (; i < route.length - 1 && along > distance(route[i - 1], route[i]); i++)
    along -= distance(route[i - 1], route[i])
  const a = route[i - 1],
    b = route[i],
    t = Math.max(0, Math.min(1, along / (distance(a, b) || 1)))
  return p(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)
}

function nearest(route: Point[], at: Point) {
  let best = { point: route[0], off: Infinity, along: 0 },
    walked = 0
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i],
      size = distance(a, b)
    if (!size) continue
    const t = Math.max(
        0,
        Math.min(1, ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / (size * size)),
      ),
      point = p(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t),
      off = distance(at, point)
    if (off < best.off) best = { point, off, along: walked + t * size }
    walked += size
  }
  return best
}
