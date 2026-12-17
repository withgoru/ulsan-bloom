import { fitShot } from './framing.ts'
import { CatmullRomCurve3, type Mesh, type PerspectiveCamera, type Scene, type Vector3 } from 'three'
import { clamp, random } from '../world.ts'
import { v } from './mesh.ts'
import { cetacean } from './cetaceans.ts'
import { Sparks } from './sparks.ts'

const amber = [1, 0.612, 0.164],
  cyan = [0.225, 0.78, 1],
  pearl = [1, 0.91, 0.68]
const ease = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
const xAt = (t: number) => (t - 9) * 2.45
const zAt = (t: number) => 1.6 * Math.sin(0.4 * t)
const height = (t: number) =>
  -1.83 + 7.43 * ease(-0.66, 5.92, t) - 10.37 * ease(12.57, 17.96, t) + 0.46 * Math.sin(0.88 * t - 0.6)
const tilt = (t: number) =>
  0.76 * Math.atan2(height(t + 0.08) - height(t - 0.08), 0.394) + 0.062 * Math.cos(t * 1.22)
const offsets = [
  [-5.6, -2.21, 2.4, 1.075],
  [-2.3, 2.58, -2.7, 1],
  [2.23, -2.34, 3.55, 0.9],
  [5.12, 1.94, -1.83, 1.08],
  [6.45, -1.24, 1.31, 0.84],
]

export class Pod {
  private whale = cetacean(true)
  private dolphins: ReturnType<typeof cetacean>[]
  private stars: Sparks
  private lights: number[][]
  private rng = random(581)
  private dust = Array.from({ length: 2140 }, () => [
    this.rng(),
    this.rng(),
    this.rng(),
    this.rng(),
    this.rng(),
  ])
  // A continuous descent from the lookout to the water, then a tracking shot
  // under the throat. Cut behind the pod as it turns towards the lit bridge.
  private track = new CatmullRomCurve3([
    v(8.6, 12.45, 19.6),
    v(6.2, 5.16, 17.55),
    v(-0.6, 3.74, 16.8),
    v(3.21, 5.23, 12.19),
    v(10.25, 3.65, 7.88),
  ])
  private retreat = new CatmullRomCurve3([v(-8.1, 4.25, 13.07), v(-13.4, 6.56, 10.46), v(-18.3, 7.07, 7.52)])
  constructor(scene: Scene, lights: number[][]) {
    this.stars = new Sparks(scene, 5200)
    this.lights = lights
    const small = cetacean(false)
    this.dolphins = offsets.map(([, , , size], i) => {
      const actor = i ? small.clone() : small
      if (i) actor.material = small.material.clone()
      actor.scale.setScalar(size)
      return actor
    })
    scene.add(this.whale, ...this.dolphins)
  }
  private swim(mesh: Mesh, t: number, i: number) {
    const [dx, dy, dz] = offsets[i]
    const a = t * 1.48 + i * 2.28
    const x = xAt(t) + dx + 1.17 * Math.sin(a * 0.53)
    const z = zAt(t) + dz + 0.84 * Math.sin(a * 0.77)
    const level = height(t + dx * 0.11)
    const up = dy * ease(0.13, 4.18, level)
    const y = level + up + 1.19 * Math.sin(a) + 0.57
    const slope = 1.75 * Math.cos(a) + 1.46 * tilt(t + dx * 0.11)
    mesh.position.set(x, y, z)
    mesh.rotation.set(0.37 * Math.sin(a + 0.54), -0.196 * Math.cos(a * 0.77), Math.atan2(slope, 2.7), 'YZX')
    mesh.visible = y > -1.06
  }
  update(t: number, camera: PerspectiveCamera, focus: Vector3, wave: Vector3, calm: boolean) {
    const x = xAt(t),
      z = zAt(t),
      y = height(t),
      pitch = tilt(t)
    this.whale.position.set(x, y, z)
    this.whale.rotation.set(
      0.34 * Math.sin(0.62 * t - 0.93) - 0.071,
      -0.166 * Math.cos(t * 0.4),
      pitch,
      'YZX',
    )
    this.whale.material.uniforms.phase.value = t * 1.37
    for (const [i, animal] of this.dolphins.entries()) {
      this.swim(animal, t, i)
      animal.material.uniforms.phase.value = t * 3.84 + i
    }
    wave.set(x, z, 1.85 * (1 - ease(0.15, 2.92, Math.abs(y))))
    const pos = calm
      ? v(0, 5.6, 18.62)
      : t < 12
        ? this.track.getPoint(t / 12)
        : this.retreat.getPoint((t - 12) / 6)
    camera.position.set(x + pos.x, pos.y, z + pos.z)
    const close = calm ? 0 : ease(7.35, 11.9, t) * (1 - ease(11.98, 12, t))
    focus.set(x - 0.36 + close * 2.24, Math.max(0.94, y - 0.36 + close * 0.45), z)
    const angle = calm ? 40 : t < 12 ? 46 - 8 * ease(0, 6.8, t) + 2 * close : 42 - 3.2 * ease(12, 18, t)
    fitShot(camera, focus, angle, 1.72)
    const light = this.stars
    for (const [lx, ly, lz] of this.lights)
      light.add(lx, ly, lz, 0.63, 0.76, Math.abs(lz) > 31 ? amber : cyan)
    // Pinpoints along the paths of both fins mark where the animals have
    // passed. Sampling the path at an earlier time keeps the wakes continuous.
    for (const [i, [u, a, b, c, d]] of this.dust.entries()) {
      const wobble = 0.58 + 0.38 * Math.sin(d * 26 + t * (1.7 + b * 3))
      const size = 0.017 + 0.11 * c ** 3 + 0.345 * c ** 41
      if (i < 810) {
        light.add(
          x + u * 68 - 34,
          a * 21 + Math.sin(1.17 * t + b),
          (b - 0.59) * 44,
          size * 1.52,
          wobble * (0.44 + 0.52 * c),
          i % 3 === 0 ? amber : cyan,
        )
      } else if (i < 1610) {
        const lag = u * 4.7,
          time = t - lag
        const s = i % 2 ? 1 : -1,
          angle = lag * 1.6 + time * 0.83
        const spread = (u + 0.09) * 2.1
        const sx = xAt(time) - 1.1 + (a - 0.5) * spread
        const sy = height(time) - 0.81 + 1.42 * s * Math.sin(angle) + spread * (b - 0.5)
        const sz = zAt(time) + 3.98 * s * Math.cos(angle * 0.7) + spread * (d - 0.5)
        light.add(sx, sy, sz, size * 2.16, (1 - u) * wobble * 1.94, s > 0 ? amber : cyan)
      } else if (i < 1940) {
        const f = (u - 0.5) * 19
        const w = 2.54 * Math.sin(f * 0.41 - t * 1.26)
        light.add(
          x + f,
          Math.max(0.04, y * 0.68 + 1.48 + w + (a - 0.5) * 0.77),
          z + 3.1 * Math.cos(f * 0.36 - t) + (b - 0.5) * 1.15,
          size * 1.87,
          wobble * 1.18,
          pearl,
        )
      } else {
        const elapsed = (t + 1.5) % 5.53
        const dt = elapsed - a * 0.5
        if (dt <= 0 || dt > 2.67) continue
        const e = t - dt,
          r = dt * (b - 0.5)
        light.add(
          xAt(e) + 2.15 + r,
          height(e) + 1.1 + 2 * tilt(e) + dt * (3.9 + d * 3.1) - 2.34 * dt * dt,
          zAt(e) + dt * (u - 0.5) * 2.23,
          size * 1.94,
          1 - dt / 2.7,
          pearl,
        )
      }
    }
    // A pair of curved wakes of stardust. Finer strands separate in the
    // slipstream, trailing off as the cast enters the river.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 855; i++) {
        const [a, b, c, d, k] = this.dust[i]
        const u = i / 855,
          lag = u * 4.84,
          sign = side * lag
        const e = t - lag,
          alpha = (1 - u) ** 0.68
        const theta = e * 0.86 + sign * 0.37
        const sx = xAt(e) - 1.38 + (0.12 + 0.66 * u) * (a - 0.5)
        const sy = height(e) - 1.33 + side * 1.64 * Math.sin(theta) + (0.094 + u * 1.19) * (c - 0.5)
        const sz = zAt(e) + side * 3.34 * Math.cos(theta) + (0.21 + u * 1.1) * (d - 0.5)
        light.add(
          sx,
          sy,
          sz,
          0.018 + 0.104 * k ** 3 + 0.24 * k ** 50,
          alpha * (0.39 + 0.59 * b),
          side > 0 ? amber : cyan,
        )
        if (i % 5 === 0) light.add(sx, sy, sz, 0.355, 0.068 * alpha, side > 0 ? amber : cyan)
      }
    }
    // Glowing rings and droplets only at the two water crossings.
    if (wave.z > 0.01)
      for (let j = 0; j < 430; j++) {
        const [a, b, c, d] = this.dust[j],
          r = 0.5 + 2.3 * c
        light.add(
          x - 0.18 + Math.cos(a * 6.283) * r * 2.51,
          0.03 + b * b * 0.47 * wave.z,
          z + Math.sin(a * 6.283) * r,
          0.031 + 0.12 * d,
          wave.z * 0.54,
          cyan,
        )
      }
    this.stars.flush()
  }
}
