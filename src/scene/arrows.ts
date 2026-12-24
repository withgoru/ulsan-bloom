import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { distance, p, type Point, type Pose } from '../world.ts'
import { Batch, color, v } from './mesh.ts'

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

// The next stretch of a walking route, laid from the visitor's feet.
export class Arrows {
  readonly root = new Group()
  // The same two colours as the trails on the map.
  private gold = chevron('#5a3509', '#ffbe19')
  private pink = chevron('#6e1230', '#ff7397')
  private marks: Mesh[] = Array.from({ length: 9 }, () => new Mesh(this.gold.geometry, this.gold.material))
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
    if (!path) return
    let next = 1,
      from: Point = path[0],
      gap = 2.2
    for (const mark of this.marks) {
      while (next < path.length && gap > distance(from, path[next])) {
        gap -= distance(from, path[next])
        from = path[next++]
      }
      if (next >= path.length) return
      const to = path[next],
        length = distance(from, to),
        at = p(from.x + ((to.x - from.x) * gap) / length, from.z + ((to.z - from.z) * gap) / length)
      if (distance(at, pose) > 12) return
      mark.position.set(at.x, height(at) + 0.07, at.z)
      mark.rotation.set(
        Math.atan((height(to) - height(from)) / length),
        Math.atan2(from.x - to.x, from.z - to.z),
        0,
        'YXZ',
      )
      mark.visible = true
      gap += 1.3
    }
  }
}
