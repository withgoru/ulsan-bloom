import { fitShot } from './framing.ts'
import {
  BufferAttribute,
  BufferGeometry,
  LineBasicMaterial,
  LineSegments,
  type PerspectiveCamera,
  type Scene,
  type ShaderMaterial,
  type Vector3,
} from 'three'
import { clamp, random } from '../world.ts'
import { carvedStone } from './stone.ts'
import { Sparks } from './sparks.ts'

const pearl = [0.94, 0.94, 0.89],
  foam = [0.52, 0.79, 0.86],
  ochre = [1, 0.6, 0.17]
const smooth = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a), 0, 1)
  return x * x * (3 - 2 * x)
}

// Used by the river scene and the frontal comparison in the evidence gallery.
export function stoneView(camera: PerspectiveCamera, focus: Vector3, t: number, calm: boolean) {
  const rise = smooth(1.4, 6.6, t),
    sink = smooth(17.54, 21.38, t)
  // The dolly settles square to the whole carved panel first. Only
  // move into the detail after every part of the drawing has been seen.
  const wide = calm ? 0 : 1 - smooth(5.5, 8.9, t) + smooth(14.8, 18.7, t)
  const close = calm ? 0 : smooth(9.55, 12.85, t) * (1 - smooth(13.48, 17.7, t))
  const sweep = calm ? 0 : -7.1 * (1 - smooth(0.1, 6.4, t)) + 2.72 * smooth(10.5, 17.3, t)
  const y = 0.84 + 2.5 * rise * (1 - sink * 0.63) + 0.4 * wide * rise + close * 0.48
  const lens = 11.85 + 2.74 * wide - 4.06 * close + sink * 1.65
  camera.position.set(sweep, y + 0.35 - 0.35 * rise + 0.87 * sink, lens)
  focus.set(-1.22 * close, y, 0)
  fitShot(camera, focus, 36.85 + wide * 1.47 + sink * 1.5, 1.66)
  return { rise, sink, offset: 0.48 - 7.94 * (1 - rise + sink) }
}

export class Rain {
  readonly stone = carvedStone()
  private drops: LineSegments<BufferGeometry, LineBasicMaterial>
  private streaks = new BufferAttribute(new Float32Array(6 * 3800), 3)
  private spray: Sparks
  private random = random(92)
  private seeds = Array.from({ length: 3800 }, () => [
    this.random(),
    this.random(),
    this.random(),
    this.random(),
  ])
  private weather: ShaderMaterial
  private river: ShaderMaterial

  constructor(scene: Scene, weather: ShaderMaterial, river: ShaderMaterial) {
    this.spray = new Sparks(scene, 4250)
    this.weather = weather
    this.river = river
    const rain = new BufferGeometry()
    rain.setAttribute('position', this.streaks)
    this.drops = new LineSegments(
      rain,
      new LineBasicMaterial({ color: '#dff4ff', transparent: true, depthWrite: false }),
    )
    this.drops.frustumCulled = false
    scene.add(this.stone.group, this.drops)
  }

  update(t: number, camera: PerspectiveCamera, focus: Vector3, wave: Vector3, calm: boolean) {
    const { rise, sink, offset } = stoneView(camera, focus, t, calm)
    const downpour = smooth(11.25, 15.31, t) * (1 - 0.49 * smooth(20.3, 23, t))
    const storm = smooth(10.47, 14.46, t)
    const wear = smooth(13.3, 18.54, t)
    const swell = Math.sin(rise * Math.PI) + Math.sin(sink * Math.PI)
    this.stone.group.position.set(0, offset, 0)
    this.stone.group.visible = rise > 0.04 && sink < 0.96
    const u = this.stone.uniforms
    u.time.value = t
    u.rain.value = downpour
    u.wear.value = wear
    u.light.value = smooth(2.2, 6.86, t)
    this.weather.uniforms.overcast.value = storm
    this.river.uniforms.daylight.value = 1 - 0.74 * storm
    this.river.uniforms.rain.value = downpour
    wave.set(0, 0.05, swell * 2.33 + downpour * 0.43)
    this.drops.visible = downpour > 0.001
    this.drops.material.opacity = 0.47 * downpour
    for (const [i, [a, b, c, d]] of this.seeds.entries()) {
      if (downpour > 0.001) {
        const yy = (b * 23 + t * (9.6 + 4.11 * a)) % 15,
          z = c * 27 - 13
        const x = a * 46 - 23 - yy * 0.127
        this.streaks.setXYZ(i * 2, x, 15 - yy, z)
        this.streaks.setXYZ(i * 2 + 1, x - 0.033 - d * 0.047, 15 - yy - 0.17 - 0.34 * d, z - 0.051 * d)
        if (i < 920)
          this.spray.add(
            (a - 0.5) * 31,
            0.037,
            c * 18 - 4,
            0.06 + 0.16 * d,
            downpour * (1 - yy / 15) ** 4,
            foam,
          )
      }
      if (i < 1150) {
        const w = t + 3.4 * a,
          z = 1.74 + b * 2.72,
          h = (1 - d) * 0.93
        this.spray.add(
          (a - 0.5) * 14.54,
          0.051 + swell * h * 1.17 * (1 - Math.cos(w * 7)) * 0.46,
          z * Math.abs(Math.sin(t * 2.3 + d * 3.7)),
          0.04 + 0.18 * c,
          swell * 0.86,
          pearl,
        )
      }
      if (i < 861 && t < 10) {
        const theta = c * 6.283 + t * 0.25
        this.spray.add(
          Math.cos(theta) * (2.65 + 5 * a),
          0.034 + rise * (1 + 5 * b),
          Math.sin(theta) * 2.2,
          0.06 + 0.18 * d,
          (1 - smooth(5.2, 9.2, t)) * 0.64,
          ochre,
        )
      }
      if (i < 860 && wear > 0 && sink < 0.56) {
        const elapsed = t - 12.8 - b * 4.33
        if (elapsed > 0 && elapsed < 1.77)
          this.spray.add(
            (a - 0.5) * 9.51,
            1.38 + d * 4.94 - elapsed ** 2 * 2.3,
            0.95 + 0.61 * elapsed * c,
            0.086 * c,
            0.49 * (1 - elapsed * 0.5),
            ochre,
          )
      }
    }
    if (this.drops.visible) this.streaks.needsUpdate = true
    this.spray.flush()
  }
}
