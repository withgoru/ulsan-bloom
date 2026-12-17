import { Float32BufferAttribute, Group, Mesh, PlaneGeometry, type Vector3 } from 'three'
import { clamp } from '../world.ts'
import { color, tau, v } from '../scene/mesh.ts'
import { coat, order, shoe, skirt, sleeve } from './costume.ts'
import { lacquer } from './mask.ts'

export const smooth = (t: number) => {
  const k = clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}
const between = (t: number, from: number, to: number) => smooth((t - from) / (to - from))
const bell = (x: number, at: number, span: number) => Math.exp(-(((x - at) / span) ** 2))
const cols = 6,
  rows = 26
function silk() {
  const g = new PlaneGeometry(0.2, 1, cols, rows)
  const shades: number[] = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const shade = (0.85 + 0.17 * Math.cos(i * 2.15 + j * 0.18)) * (0.9 + (0.2 * j) / rows)
      const paint = color(j === 0 ? '#ffdb88' : j % 9 === 0 ? '#f8e5ce' : '#fffaf1', shade)
      shades.push(paint.r, paint.g, paint.b)
    }
  g.setAttribute('color', new Float32BufferAttribute(shades, 3))
  const mesh = new Mesh(g, lacquer)
  mesh.frustumCulled = false
  return mesh
}

function arm(side: number, index: number) {
  const upper = sleeve(order[index], side, false),
    lower = sleeve(order[index], side, true)
  upper.position.set(side * 0.202, 0.411, 0)
  lower.position.set(side * 0.31, 0, 0)
  upper.add(lower)
  const streamer = silk()
  const attr = streamer.geometry.attributes.position
  // Evaluate the path at the film time. The free end follows the impulse
  // later than the cuff, including after a pause or a low frame rate.
  function update(t: number, body: Group, fold: number, throwing: number) {
    const beat = (t * tau) / 2.4
    const open = between(t, 0.4, 1.95)
    const closing = between(t, 18.75, 19.93)
    const w = side * Math.sin(0.5 * beat) * 0.23
    const up = -0.89 + open * (0.99 + 0.43 * Math.sin(beat) + w) + throwing * 0.89 - closing * 0.74
    upper.rotation.set(0, -side * (0.21 + 0.35 * fold + w * 0.26), side * (up + 0.39 * fold), 'YZX')
    lower.rotation.set(
      0,
      -side * (0.14 + fold * 0.74),
      side * (0.21 + 0.34 * Math.cos(beat) + fold * 0.42),
      'YZX',
    )
    const hand = v(side * 0.367, -0.064, 0)
      .applyQuaternion(lower.quaternion)
      .add(lower.position)
      .applyQuaternion(upper.quaternion)
      .add(upper.position)
      .applyQuaternion(body.quaternion)
      .add(body.position)
    drape(hand, t, side, throwing, fold)
  }
  function drape(hand: Vector3, t: number, s: number, lift: number, fold: number) {
    let x = hand.x,
      y = hand.y,
      z = hand.z
    for (let j = 0; j <= rows; j++) {
      const u = j / rows
      const phase = ((t - 0.63 * u) * tau) / 2.4
      const release = lift * (1.53 - u * 0.66)
      const wave = clamp(0.63 + 0.69 * Math.cos(phase) + release + 0.41 * fold, -0.3, 2.95)
      const swing = (0.28 + 0.64 * u) * Math.sin(phase * 0.5 + u * 1.21)
      const curl = wave + 0.43 * Math.sin(phase + u * 3.59)
      const dx = s * Math.sin(curl) * Math.cos(swing) * 0.87
      const dy = -Math.cos(curl)
      const dz = 0.51 * Math.cos(phase * 0.61 + u * 2.95) + 0.3
      const step = (j ? 1.04 / rows : 0) / Math.hypot(dx, dy, dz)
      x += step * dx
      y = Math.max(0.039, y + step * dy)
      z += step * dz
      // Vary the twist across the strip. The two white hems never coincide.
      const a = 0.82 + u * 1.18 + 0.48 * Math.sin(phase - u * 4)
      for (let i = 0; i <= cols; i++) {
        const f = (2 * i) / cols - 1,
          w = f * (0.062 + 0.041 * u)
        const ripple = 0.014 * Math.sin(8 * f + 0.71 * phase + u * 3)
        attr.setXYZ(
          j * (cols + 1) + i,
          x + w * Math.cos(a) + ripple,
          y + w * Math.sin(curl) * 0.57 + ripple,
          z + w * Math.sin(a),
        )
      }
    }
    attr.needsUpdate = true
  }
  return { upper, streamer, update }
}

// Local +Z faces the camera on the north shore. Therefore stage left is
// east on the game map. The blue and white costumes trade neither side.
export function formation(index: number, t: number) {
  const go = between(t, 6.6, 10.45) - between(t, 13.55, 16.9)
  const lane = (index - 2) * 2.27
  const home = [
    [-3.67, 0],
    [0, -3.44],
    [0, 0],
    [0, 3.44],
    [3.67, 0],
  ][index]
  const z = 0.68 - 0.19 * Math.abs(index - 2) - 1.1 * (1 - between(t, 0.25, 3.6))
  const x = lane + (home[0] - lane) * go
  const curve = Math.sin(go * Math.PI) * (index === 1 ? -1 : index === 3 ? 1 : 0)
  return v(x - curve * 0.62, 0, z + (home[1] - z) * go + 0.58 * curve)
}

export class Dancer {
  root = new Group()
  private dancer = new Group()
  private waist = new Group()
  private tunic: Mesh
  private face: Group
  private feet = [shoe(), shoe()]
  private arms: ReturnType<typeof arm>[]
  private index: number
  constructor(index: number, face: Group) {
    this.face = face
    this.index = index
    const silk = order[index]
    this.tunic = skirt(silk)
    this.arms = [arm(-1, index), arm(1, index)]
    this.waist.add(coat(silk), this.face, ...this.arms.map((a) => a.upper))
    this.dancer.add(this.waist, this.tunic, ...this.arms.map((a) => a.streamer))
    this.root.add(this.dancer, ...this.feet)
  }

  update(time: number) {
    const i = this.index
    const t = Math.max(0, time - i * 0.045)
    const beat = t / 0.6
    const phase = Math.PI * beat
    const curve = between(t, 7.21, 10.86) - between(t, 13.46, 16.42)
    const heading = curve * [1.53, 0, 0.55 * Math.sin(phase / 4), Math.PI, -1.53][i]
    const bow = bell(t, 3.34, 0.52) + bell(t, 11.51, 0.56) + 0.56 * bell(t, 15.8, 0.59)
    const throwTime = bell(t, 4.69, 0.42) + bell(t, 8.15, 0.42) + bell(t, 12.92, 0.44) + bell(t, 17.95, 0.54)
    const rise = 0.038 * (0.5 - 0.5 * Math.cos(2 * phase)) - 0.123 * bow
    const yaw = heading + 0.124 * Math.sin(phase / 2) + 0.038 * Math.cos(phase)
    const center = formation(i, t)
    this.dancer.position.copy(center)
    this.dancer.rotation.y = yaw
    this.tunic.scale.y = 1 + rise
    this.tunic.rotation.y = 0.128 * Math.sin(phase - 0.79)
    this.tunic.rotation.z = 0.028 * Math.sin(phase)
    this.waist.position.set(0.042 * Math.sin(phase), 0.948 + rise, 0)
    this.waist.rotation.set(
      0.39 * bow - 0.07 * throwTime,
      0.21 * Math.sin(phase * 0.5),
      0.042 * Math.sin(phase),
    )
    this.face.position.set(0, 0.689, 0.019)
    this.face.rotation.set(
      0.16 * bow - 0.14 * throwTime,
      -0.174 * Math.sin(phase * 0.5),
      0.042 * Math.sin(phase - 0.47),
    )
    for (const arm of this.arms) arm.update(t, this.waist, bow, throwTime)
    this.feet.forEach((foot, j) => {
      const s = j ? 1 : -1
      const k = beat + j,
        period = Math.floor(k / 2) * 2 - j
      const swing = clamp(beat - period, 0, 1)
      // During support the foot holds its last placement while the other
      // knee rises, so the body actually walks into the cross formation.
      const footAt = formation(i, (period - 0.5) * 0.6).lerp(
        formation(i, (period + 1.5) * 0.6),
        smooth(swing),
      )
      const lifted = Math.sin(swing * Math.PI)
      const step = (0.06 + 0.076 * lifted) * (1 - bow)
      foot.position
        .copy(footAt)
        .add(
          v(
            s * 0.122 * Math.cos(yaw) + step * Math.sin(yaw),
            (0.109 + 0.064 * throwTime) * lifted,
            -s * 0.122 * Math.sin(yaw) + step * Math.cos(yaw),
          ),
        )
      foot.rotation.set(-0.18 * lifted, yaw + 0.16 * s, 0, 'YXZ')
    })
  }
}
