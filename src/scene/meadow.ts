import {
  DoubleSide,
  Frustum,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  Sphere,
  type PerspectiveCamera,
  type Scene,
} from 'three'
import { random, type Point, type Pose } from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'

type Tuft = Point & { height: number; angle: number; light: number }

// Reuse one curved blade patch at different sizes and angles. The coarse
// cards higher up in the flower beds remain visible across the river.
function clump() {
  const rand = random(7264)
  const patch = new Batch()
  for (let i = 0; i < 68; i++) {
    const angle = rand() * tau,
      radius = Math.sqrt(rand()) * 0.67
    const x = Math.cos(angle) * radius,
      z = Math.sin(angle) * radius
    const az = angle + rand() * 3.9 - 1.95
    const dx = Math.cos(az),
      dz = Math.sin(az)
    const h = (0.24 + rand() ** 2 * 0.82) * (1 - radius * 0.46)
    const arch = 0.046 + rand() * 0.16
    const broad = i % 7 === 0
    const half = broad ? 0.012 + rand() * 0.019 : 0.0045 + rand() * 0.007
    const twist = rand() * 2.3 - 1.15
    const tint = ['#8caf4b', '#819d40', '#a1b346', '#859c3f', '#bac364', '#a2b85f', '#97ae55', '#d6c283'][
      i % 8
    ]
    const brightness = 0.48 + rand() * 0.62
    const edge = (t: number, sign: number) => {
      const spread = t * (0.035 + arch * t)
      const w = half * (broad ? Math.sin(t * 2.7 + 0.29) : 1 - t * 0.67) * (t === 1 ? 0.015 : 1) * sign
      return v(
        x + dx * spread - w * Math.sin(az + twist * t),
        h * t * (1.35 - t * arch * 3.1) - 0.024,
        z + dz * spread + w * Math.cos(az + twist * t),
      )
    }
    let a = edge(0, -1),
      b = edge(0, 1),
      base = color(tint, 0.18 * brightness)
    for (const t of [0.48, 0.79, 1]) {
      const d = edge(t, -1),
        c = edge(t, 1),
        tip = color(tint, (0.27 + t * 1.02) * brightness)
      patch.quad(a, b, c, d, base, tip)
      a = d
      b = c
      base = tip
    }
  }
  // Fine seed-bearing stems above occasional tussocks.
  for (let i = 0; i < 3; i++) {
    const x = rand() * 0.49 - 0.22,
      z = rand() * 0.48 - 0.26
    const knee = v(x + 0.014, 0.55 + rand() * 0.18, z + 0.068)
    const end = v(x + 0.094, knee.y + 0.17, z + 0.16)
    patch.pole(v(x, -0.017, z), knee, 0.005, 0.003, '#998951', 3)
    patch.pole(knee, end, 0.008, 0.003, '#d2c07b', 4)
    for (let j = 0; j < 6; j++) {
      const a = knee.clone().lerp(end, j / 7)
      patch.pole(
        a,
        a.clone().add(v(j % 2 ? 0.036 : -0.014, 0.06, 0.024)),
        0.009,
        0.001,
        j % 2 ? '#cfb86d' : '#e4d693',
        3,
      )
    }
  }
  const material = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  const { geometry } = patch.build(material)
  const mesh = new InstancedMesh(geometry, material, 768)
  mesh.frustumCulled = false
  // The instances are culled individually as the camera turns.
  mesh.count = 0
  return mesh
}

export class Meadow {
  private beds = new Map<number, Tuft[]>()
  private mesh = clump()
  private lastX = -1
  private lastZ = -1
  private lastYaw = 0
  private lastPitch = 0
  private lens = new Matrix4()
  private clip = new Matrix4()
  private frustum = new Frustum()
  private tuft = new Sphere()
  private radius = 0
  private dummy = new Object3D()

  constructor(scene: Scene) {
    scene.add(this.mesh)
  }
  add(x: number, z: number, height: number, angle: number, light: number) {
    const key = Math.floor(x / 8) * 100 + Math.floor(z / 8)
    if (!this.beds.has(key)) this.beds.set(key, [])
    this.beds.get(key)!.push({ x, z, height, angle, light })
  }
  update(pt: Pose, camera: PerspectiveCamera, close: boolean) {
    // The highest seed heads are below eye level. No near-ground geometry
    // is visible once the bottom of the view passes the horizon.
    this.mesh.visible = pt.pitch < (camera.getEffectiveFOV() * Math.PI) / 360
    if (!this.mesh.visible) return
    const r = close ? 9 : 4
    if (
      this.radius === r &&
      Math.hypot(pt.x - this.lastX, pt.z - this.lastZ) < 0.24 &&
      Math.abs(this.lastYaw - pt.yaw) < 0.048 &&
      Math.abs(this.lastPitch - pt.pitch) < 0.048 &&
      this.lens.equals(camera.projectionMatrix)
    )
      return
    camera.updateMatrixWorld()
    this.lens.copy(camera.projectionMatrix)
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(this.lens, camera.matrixWorldInverse))
    this.lastYaw = pt.yaw
    this.lastPitch = pt.pitch
    this.radius = r
    this.lastX = pt.x
    this.lastZ = pt.z
    const mesh = this.mesh,
      tmp = this.dummy
    let n = 0
    for (let u = Math.floor((pt.x - r) / 8); u <= Math.floor((pt.x + r) / 8); u++) {
      for (let w = Math.floor((pt.z - r) / 8); w <= Math.floor((pt.z + r) / 8); w++) {
        const bed = this.beds.get(u * 100 + w)
        if (!bed) continue
        for (const { x, z, height, angle, light } of bed) {
          const d = (pt.x - x) ** 2 + (pt.z - z) ** 2
          if (d > r * r || n >= mesh.instanceMatrix.count) continue
          // Include the whole arching tuft and the shift possible before
          // the next cull. Zooming or resizing always invalidates the cache.
          this.tuft.center.set(x, 0.17, z)
          this.tuft.radius = 1.45 + Math.sqrt(d) * 0.08
          if (!this.frustum.intersectsSphere(this.tuft)) continue
          const scale = Math.min(1, (r * r - d) / (r * 2.7))
          tmp.position.set(x, -0.003, z)
          tmp.rotation.y = angle
          tmp.scale.set(1.17, height * scale, 1.17)
          tmp.updateMatrix()
          mesh.setMatrixAt(n, tmp.matrix)
          mesh.setColorAt(n, color('#ffffeb', light))
          n++
        }
      }
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
