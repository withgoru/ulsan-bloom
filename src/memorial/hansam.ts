import { Vector3 } from 'three'
import { v } from '../scene/mesh.ts'
import { clamp } from '../world.ts'
import { pose, type Arm, type Pose } from './steps.ts'

// Three warp lines, with cross threads and diagonal shear links. The silk
// gathers in the hand, then opens to a 26 cm hem. All lengths in metres.
export const spans = 16
export const silkLength = 1.16
const segment = silkLength / spans
const width = (row: number) => 0.046 + 0.084 * (1 - Math.exp(-0.6 * row))
const rate = 96
const dt = 1 / rate
const nodes = () => Array.from({ length: 3 * (spans + 1) }, () => new Vector3())

// The hand fixes the first cross thread. Pulling and folding are different
// constraints: neighbouring threads resist stretch much more than bending.
type Link = { a: number; b: number; d: number; k: number }
function weave() {
  const links: Link[] = []
  const join = (a: number, b: number, d: number, k: number) => links.push({ a, b, d, k })
  for (let j = 1; j <= spans; j++) {
    const a = 3 * j,
      w = width(j)
    for (let i = 0; i < 3; i++) {
      join(a - 3 + i, a + i, segment, 1)
      if (j > 1) join(a - 6 + i, a + i, 2 * segment, 0.29)
      if (j > 2) join(a - 9 + i, a + i, 3 * segment, 0.067)
      if (i === 2) continue
      join(a + i, a + i + 1, w, 0.93)
      join(a - 3 + i, a + 1 + i, Math.hypot(segment, i ? w : width(j - 1)), 0.4)
      join(a - 2 + i, a + i, Math.hypot(segment, i ? width(j - 1) : w), 0.4)
    }
    join(a, a + 2, w * 2, 0.34)
  }
  return links
}
const links = weave()

function capsule(p: Vector3, start: Vector3, axis: Vector3, r: number) {
  const x = p.x - start.x,
    y = p.y - start.y,
    z = p.z - start.z
  const t = clamp((x * axis.x + y * axis.y + z * axis.z) / axis.lengthSq(), 0, 1)
  const dx = x - t * axis.x,
    dy = y - t * axis.y,
    dz = z - t * axis.z
  const rr = dx * dx + dy * dy + dz * dz
  if (rr >= r * r || rr < 1e-12) return
  const c = r / Math.sqrt(rr) - 1
  p.x += dx * c
  p.y += dy * c
  p.z += dz * c
}

class Sheet {
  private current = nodes()
  private last = nodes()
  readonly display = nodes()
  private phase: number
  constructor(phase: number) {
    this.phase = phase
  }
  start(arm: Arm) {
    for (const [n, p] of this.current.entries()) {
      const j = Math.floor(n / 3)
      p.copy(arm.hand).addScaledVector(arm.across, ((n % 3) - 1) * width(j))
      p.addScaledVector(arm.aim, Math.min(j, 2) * segment)
      p.y -= Math.max(j - 2, 0) * segment
      this.last[n].copy(p)
    }
  }

  advance(t: number, arm: Arm, body: Pose) {
    const points = this.current
    const { hand, across, aim, elbow } = arm
    const breeze = t * 3.74 + this.phase
    const wind = 0.81 + 0.47 * Math.sin(breeze) + 0.57 * Math.cos(1.68 * t)
    const cast = clamp((hand.y - points[1].y) / (dt * 3), 0, 1)
    const outX = arm.s * Math.cos(body.yaw),
      outZ = -arm.s * Math.sin(body.yaw)
    const shoulder = v(0, 0.74, 0).applyQuaternion(body.body)
    const forearm = hand.clone().sub(elbow)
    const lower = v(0, -0.86, 0)

    // Verlet integration in world space: the hem carries on travelling when
    // a wrist stops or a dancer pivots. Expose the loose end to more air.
    for (let n = 0; n < points.length; n++) {
      const p = points[n],
        prev = this.last[n],
        x = p.x,
        y = p.y,
        z = p.z
      if (n < 3) {
        p.copy(hand).addScaledVector(across, (n - 1) * width(0))
      } else {
        const u = Math.floor(n / 3) / spans
        const dx = x - prev.x,
          dy = y - prev.y,
          dz = z - prev.z
        const drag = 0.996 - (dy > 0 ? 0.15 : 0.35) * Math.sqrt(dx * dx + dy * dy + dz * dz)
        const wave = wind * Math.sin(breeze - 5 * u) + 0.62 * Math.cos(6.7 * t + z * 3 - y * 4)
        const outward = 1.7 + wave + cast * 4 * (1 - u)
        p.x += dx * drag + dt * dt * (outX * outward + wind * (1 + u))
        p.y += dy * drag + dt * dt * (-9.81 + 0.92 * wave + cast * cast * 10.45)
        p.z += dz * drag + dt * dt * (outZ * outward + 2.36 * wave + 1.12)
      }
      prev.set(x, y, z)
    }

    // The first few centimetres emerge along the palm. The rest of the
    // material can turn over, billow, concertina and settle under gravity.
    const cuff = hand.clone().addScaledVector(aim, segment)
    for (let iteration = 0; iteration < 6; iteration++) {
      points[4].lerp(cuff, 0.43)
      for (const { a, b, d, k } of links) {
        const p = points[a],
          q = points[b]
        const dx = q.x - p.x,
          dy = q.y - p.y,
          dz = q.z - p.z
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (dist < 1e-8) continue
        const pull = k * (1 - d / dist) * (a < 3 ? 1 : 0.5)
        if (a >= 3) {
          p.x += dx * pull
          p.y += dy * pull
          p.z += dz * pull
        }
        q.x -= dx * pull
        q.y -= dy * pull
        q.z -= dz * pull
      }
      if (iteration % 2 === 0) continue
      for (let n = 3; n < points.length; n++) {
        const p = points[n]
        capsule(p, body.hip, shoulder, 0.262)
        capsule(p, body.hip, lower, 0.309)
        if (n >= 9) capsule(p, elbow, forearm, 0.153)
        p.y = Math.max(0.032, p.y)
      }
    }
  }
  sample(u: number, arm: Arm) {
    for (let n = 0; n < this.display.length; n++) {
      const p = this.display[n]
      if (n < 3) p.copy(arm.hand).addScaledVector(arm.across, (n - 1) * width(0))
      else p.lerpVectors(this.last[n], this.current[n], u)
    }
  }
}

// Advance only to the next required fixed tick. Interpolate for display and
// restart on rewind. A paused film, skipped frames, and offline export see
// exactly the same folds without keeping a sequence of meshes in memory.
export class Hansam {
  readonly cloth: Sheet[]
  private tick = -1
  private index: number
  constructor(index: number) {
    this.index = index
    this.cloth = [new Sheet(index * 1.53), new Sheet(index * 1.53 + 2.37)]
  }
  // The story card is a separate, still curtain call. A visitor can skip
  // straight to it without simulating all twenty seconds on the main thread.
  settle(body: Pose) {
    if (this.tick === -2) return
    for (const [i, sheet] of this.cloth.entries()) {
      const arm = body.arms[i]
      sheet.start(arm)
      for (let n = 0; n < 48; n++) sheet.advance(body.t, arm, body)
      sheet.sample(1, arm)
    }
    this.tick = -2
  }
  sample(time: number, body: Pose) {
    const at = Math.max(0, time) * rate,
      end = Math.ceil(at)
    if (this.tick < 0 || end < this.tick) {
      const initial = pose(this.index, 0)
      for (let j = 0; j < 2; j++) this.cloth[j].start(initial.arms[j])
      this.tick = -36
    }
    while (this.tick < end) {
      const t = Math.max(0, ++this.tick) * dt
      const p = t === time ? body : pose(this.index, t)
      for (let j = 0; j < 2; j++) this.cloth[j].advance(t, p.arms[j], p)
    }
    for (let j = 0; j < 2; j++) this.cloth[j].sample(1 + at - end, body.arms[j])
  }
}
