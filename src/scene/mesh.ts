import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type Material,
  type Scene,
} from 'three'
import { clamp } from '../world.ts'

export const tau = 2 * Math.PI
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const color = (hex: string | Color, brightness = 1) => new Color(hex).multiplyScalar(brightness)

// Static painted geometry is batched by neighbourhood so the camera can cull
// the trees behind the player without issuing one draw call per stem.
export class Batch {
  private pos: number[] = []
  private rgb: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private vertex(a: Vector3, c: Color, u = 0, t = 0) {
    this.pos.push(a.x, a.y, a.z)
    this.rgb.push(c.r, c.g, c.b)
    this.uv.push(u, t)
  }

  // Share vertices around each ring so smoothly varying surfaces can use
  // continuous normals, including the join at the last segment.
  rings(rows: number, sides: number, sample: (row: number, angle: number) => [Vector3, Color]) {
    const base = this.pos.length / 3
    for (let row = 0; row <= rows; row++) {
      for (let i = 0; i < sides; i++) {
        const [at, tint] = sample(row, (i * tau) / sides)
        this.vertex(at, tint, row / rows, i / sides)
        if (!row) continue
        const k = base + row * sides + i,
          n = base + row * sides + ((i + 1) % sides)
        this.indices.push(k, k - sides, n, n, k - sides, n - sides)
      }
    }
  }

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, bottom: Color, top = bottom, tile = 0) {
    const i = this.pos.length / 3
    const x = (tile % 4) / 4,
      y = 0.75 - Math.floor(tile / 4) / 4
    this.vertex(a, bottom, x, y)
    this.vertex(b, bottom, x + 0.25, y)
    this.vertex(c, top, x + 0.25, y + 0.25)
    this.vertex(d, top, x, y + 0.25)
    this.indices.push(i, i + 1, i + 2, i + 2, i + 3, i)
  }

  // A stem tapers along an arbitrary axis, with the light facing south-west.
  pole(a: Vector3, b: Vector3, r: number, end: number, hex: string | Color, sides = 6, shade = 0.78) {
    const axis = b.clone().sub(a).normalize()
    const u = (Math.abs(axis.y) > 0.85 ? v(1, 0, 0) : v(0, 1, 0)).cross(axis).normalize()
    const w = axis.clone().cross(u)
    const base = this.pos.length / 3
    for (let i = 0; i < sides; i++) {
      const angle = (i * tau) / sides
      const normal = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(w, Math.sin(angle))
      const tint = color(hex, clamp(0.84 + 0.34 * normal.z - 0.39 * normal.x + 0.29 * normal.y, 0.4, 1.25))
      this.vertex(a.clone().addScaledVector(normal, r), color(tint, shade))
      this.vertex(b.clone().addScaledVector(normal, end), tint)
      const j = base + 2 * i,
        k = base + 2 * ((i + 1) % sides)
      this.indices.push(j, k, k + 1, k + 1, j, j + 1)
    }
  }

  ellipsoid(center: Vector3, rx: number, ry: number, rz: number, tint: Color, sides = 7, rings = 4) {
    const base = this.pos.length / 3
    for (let j = 0; j <= rings; j++) {
      const lat = Math.PI * (j / rings - 0.5)
      for (let i = 0; i < sides; i++) {
        const th = ((i + j * 0.5) * tau) / sides
        const x = Math.cos(lat) * Math.cos(th),
          z = Math.cos(lat) * Math.sin(th),
          y = Math.sin(lat)
        const shade = clamp(0.77 + y * 0.45 - x * 0.21 + z * 0.14, 0.27, 1.29)
        this.vertex(center.clone().add(v(x * rx, y * ry, z * rz)), color(tint, shade))
        if (j) {
          const k = base + j * sides + i,
            n = base + j * sides + ((i + 1) % sides)
          this.indices.push(k, n, k - sides, k - sides, n, n - sides)
        }
      }
    }
  }

  card(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    angle: number,
    tile: number,
    tint: Color,
    tilt = 0,
    shade = 0.68,
  ) {
    const dx = (width / 2) * Math.cos(angle),
      dz = (width / 2) * Math.sin(angle)
    const tx = x - tilt * Math.sin(angle),
      tz = z + tilt * Math.cos(angle)
    this.quad(
      v(x - dx, y, z - dz),
      v(x + dx, y, z + dz),
      v(tx + dx, y + height, tz + dz),
      v(tx - dx, y + height, tz - dz),
      color(tint, shade),
      tint,
      tile,
    )
  }

  build<M extends Material>(material: M) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    return new Mesh(g, material)
  }
}

export class Batches {
  private parts = new Map<number, Batch>()
  private size: number
  constructor(size = 24) {
    this.size = size
  }
  at(x: number, z: number) {
    const key = Math.floor(x / this.size) * 1000 + Math.floor(z / this.size)
    let batch = this.parts.get(key)
    if (!batch) this.parts.set(key, (batch = new Batch()))
    return batch
  }
  show(
    scene: Scene,
    material = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }),
    range = 88,
    movingRange = Math.min(49, range * 0.7),
  ) {
    for (const batch of this.parts.values()) {
      const part = batch.build(material)
      part.geometry.computeBoundingSphere()
      part.userData.range = range
      part.userData.movingRange = movingRange
      scene.add(part)
    }
    this.parts.clear()
  }
}
