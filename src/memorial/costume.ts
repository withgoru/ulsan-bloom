import { Group, type Vector3, type MeshStandardMaterial } from 'three'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { cable } from './craft.ts'
import { black, gold, jade, pearl } from './mask.ts'
import { bell, profile, surface } from './sculpt.ts'
import { fabric, panel } from './drape.ts'
import type { Arm, Pose } from './steps.ts'
import type { Silk } from './plan.ts'

export const order: Silk[] = ['blue', 'red', 'yellow', 'black', 'white']

// The neck and waist move with the ribcage. A curved crossed collar, raised
// trim and buckle cast small highlights when the shoulders turn.
const torso = [
  [0, 0.121, 0.105],
  [0.11, 0.183, 0.149],
  [0.19, 0.251, 0.16],
  [0.44, 0.239, 0.18],
  [0.78, 0.201, 0.151],
  [0.89, 0.224, 0.173],
  [1, 0.218, 0.175],
]
export function coat(mat: MeshStandardMaterial) {
  const top = new Group()
  const shell = surface(64, 26, mat, (u, t) => {
    const a = tau * (u - 0.5)
    const r =
      1 +
      0.025 * Math.cos(12 * a + t * 2) +
      0.026 * Math.sin(18 * a - t * 6) +
      0.018 * Math.cos(9 * a + 12 * t)
    return v(
      Math.sin(a) * r * profile(torso, t, 1),
      0.538 - 0.605 * t,
      Math.cos(a) * r * profile(torso, t, 2),
    )
  })
  top.add(shell)
  const b = new Batch()
  b.ellipsoid(v(0, 0.547, 0), 0.124, 0.161, 0.098, color(black), 24, 12)
  for (const [y, h, tone] of [
    [-0.069, 0.012, gold],
    [-0.057, 0.102, '#93142c'],
    [0.045, 0.01, gold],
  ] as const) {
    b.rings(1, 52, (j, a) => [v(0.235 * Math.sin(a), y + h * j, 0.193 * Math.cos(a)), color(tone)])
  }
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 3; k++) {
      const a = side * 0.438 * k
      b.ellipsoid(v(0.235 * Math.sin(a), -0.011, 0.19 * Math.cos(a)), 0.025, 0.027, 0.022, color(gold), 12, 5)
    }
  }
  b.ellipsoid(v(0, -0.008, 0.191), 0.072, 0.055, 0.016, color(gold), 24, 9)
  b.ellipsoid(v(0, -0.008, 0.205), 0.057, 0.041, 0.012, color('#8a372d'), 20, 8)
  b.ellipsoid(v(0, -0.008, 0.217), 0.024, 0.024, 0.012, color(jade), 16, 8)
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10
    b.ellipsoid(
      v(0.043 * Math.sin(a), -0.008 + 0.033 * Math.cos(a), 0.218),
      0.005,
      0.005,
      0.005,
      color(pearl),
      7,
      4,
    )
  }
  const trim = b.build(fabric)
  trim.geometry.computeVertexNormals()
  top.add(trim)
  return top
}

export function sleeve(mat: MeshStandardMaterial, detail: boolean) {
  // The red lining turns back inside the sleeve. The gathered white
  // under-sleeve folds flat at exactly the pinned edge of the hansam.
  const cuff = [
    [0.619, 0.148, 0.16],
    [0.616, 0.136, 0.147],
    [0.603, 0.106, 0.114],
    [0.585, 0.08, 0.069],
    [0.578, 0.067, 0.016],
    [0.581, 0.074, 0],
    [0.589, 0.065, 0],
    [0.596, 0.079, 0],
    [0.604, 0.068, 0],
    [0.622, 0.076, 0],
    [0.65, 0.062, 0],
    [0.665, 0.053, 0],
    [0.673, 0.046, 0],
  ]
  const rings = detail ? 35 : 13,
    cols = detail ? 36 : 20
  const lining = detail ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 3, 4, 7, 10, 12]
  const rows = rings + lining.length
  const ringAt = (j: number) => (j <= rings ? (35 * j) / rings : 35 + lining[j - rings - 1])
  const { mesh, pos, finish } = panel(cols, rows, mat)
  const uv = mesh.geometry.attributes.uv
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const row = ringAt(j)
      uv.setY(j * (cols + 1) + i, 1 - (row <= 39 ? row / 40 : 0.975 + (0.025 * (row - 39)) / 8))
    }
  const pivot = v(0, 0, 0),
    tangent = v(0, 0, 0),
    front = v(0, 0, 0),
    rise = v(0, 0, 0)
  const p = v(0, 0, 0),
    drag = v(0, 0, 0)
  function update(arm: Arm, trail: Arm, t: number) {
    const { s, shoulder, elbow, hand, aim } = arm
    const upper = elbow.clone().sub(shoulder).normalize()
    const tucked = Math.max(0, 0.36 - upper.dot(aim))
    // A continuous sleeve rounds the elbow. The heavy lower half of each
    // opening lags behind its wrist, including when the arm folds inward.
    for (let j = 0; j <= rows; j++) {
      const row = ringAt(j),
        u = row / 40,
        end = Math.max(0, row - 35)
      const at = end ? cuff[end][0] : u * 0.792 - 0.074
      const delta = at - 0.306,
        curve = Math.sqrt(delta * delta + 0.008)
      const turn = 0.5 + (0.5 * delta) / curve
      pivot
        .copy(elbow)
        .addScaledVector(upper, 0.5 * (delta - curve))
        .addScaledVector(aim, 0.5 * (delta + curve))
      tangent.copy(upper).lerp(aim, turn).normalize()
      front.copy(arm.front).lerp(arm.across, turn)
      front.addScaledVector(tangent, -front.dot(tangent)).normalize()
      rise.crossVectors(front, tangent).multiplyScalar(s)
      drag
        .copy(trail.elbow)
        .sub(elbow)
        .multiplyScalar(1 - turn)
      drag.addScaledVector(trail.hand, turn).addScaledVector(hand, -turn)
      const flare = 0.5 + 0.5 * Math.tanh((u - 0.47) * 5)
      const wrinkle = bell(u - 0.44, 0.19)
      for (let i = 0; i <= cols; i++) {
        const a = tau * (i / cols - 0.5),
          x = Math.cos(a),
          y = Math.sin(a)
        const fold =
          0.014 * Math.cos(7 * a + 3 * u) +
          0.006 * Math.sin(12 * a - 5 * u + t * 2) +
          0.011 * Math.sin(3 * a - 26 * u) * wrinkle
        const radius =
          (end ? cuff[end][1] * (1 + fold * 6.1) : 0.126 + 0.022 * flare + fold) *
          (0.48 + 0.52 * Math.min(1, u * 9)) *
          (1 - 0.22 * tucked * flare)
        const hang = (end ? cuff[end][2] : 0.026 + 0.134 * flare) * (0.95 - 0.39 * y * rise.y)
        p.copy(pivot)
          .addScaledVector(front, x * radius)
          .addScaledVector(rise, y * radius * (1 + 0.24 * flare))
        p.addScaledVector(drag, hang * 1.27)
        p.y -= hang * (1 - 0.37 * tucked)
        p.addScaledVector(arm.front, tucked * flare * 0.018)
        p.addScaledVector(aim, -0.038 * tucked * flare)
        if (end > 3) {
          const flat = Math.min(1, (end - 4) / 8)
          p.copy(hand).addScaledVector(aim, at - 0.673 + 0.012 * Math.sin(5 * a + 17 * u) * (1 - flat))
          p.addScaledVector(arm.across, x * (flat === 1 ? 0.046 : radius)).addScaledVector(
            rise,
            y * radius * (1 - 0.98 * flat ** 3),
          )
        }
        pos.setXYZ(j * (cols + 1) + i, p.x, p.y, p.z)
      }
    }
    finish()
  }
  return { mesh, update }
}

// Drape the pleats over the two moving legs. Their separation sets the hem
// width, while the trailing fabric is carried by the previous hip rotation.
function pleat(p: Vector3, body: Pose, trail: Pose, u: number, a: number, extra = 0) {
  const { hip, feet, t } = body
  const [l, r] = feet
  const yaw = body.yaw + body.turn * (1 - u) + (trail.yaw - body.yaw) * u * 0.79
  const wind = 0.08 * Math.sin(t * 3.05 - 2 * u) * u
  const s = Math.sin(a + yaw + wind),
    c = Math.cos(a + yaw + wind)
  const wave = 14 * a + 0.87 * Math.sin(a * 3 + u) + 0.73 * u * Math.sin(3.65 * t - 4 * u + 2 * a)
  const fold = (0.009 + 0.017 * u) * Math.sin(wave) + 0.005 * Math.sin(6 * a + u * 5)
  const radius = 0.169 + 0.046 * (1 - u) * Math.sin(a) ** 2 + 0.136 * u + fold + extra
  const dx = (r.at.x - l.at.x) * 0.5,
    dz = (r.at.z - l.at.z) * 0.5
  const near = Math.tanh((s * dx + c * dz) * 7)
  const height =
    0.149 + 0.014 * Math.sin(5 * a + u + t * 4) + 0.44 * ((1 - near) * l.at.y + (1 + near) * r.at.y)
  const bend = (0.074 + 0.062 * body.bow) * Math.sin(Math.PI * u)
  const lat = u * (1 + 0.79 * near)
  const px =
    (1 - u) * hip.x +
    l.at.x * u +
    dx * lat +
    (trail.hip.x - hip.x) * u * u * 0.34 +
    radius * s +
    bend * Math.sin(yaw)
  const pz =
    (1 - u) * hip.z +
    l.at.z * u +
    dz * lat +
    (trail.hip.z - hip.z) * u * u * 0.34 +
    radius * c +
    bend * Math.cos(yaw)
  const py = (hip.y - 0.041) * (1 - u) + u * height
  // The rim just inside the belt follows the waist even in the deepest bow.
  const weight = Math.min(1, u * 3.6)
  p.set((0.212 + extra) * Math.sin(a), -0.042, (0.166 + extra) * Math.cos(a))
  p.multiplyScalar(body.size).applyQuaternion(body.body).add(hip)
  p.x += (px - p.x) * weight
  p.y += (py - p.y) * weight
  p.z += (pz - p.z) * weight
}

export function skirt(mat: MeshStandardMaterial, detail: boolean) {
  const cols = detail ? 80 : 46,
    rows = detail ? 20 : 11
  const { mesh, pos, finish } = panel(cols, rows, mat)
  const p = v(0, 0, 0)
  function update(body: Pose, trail: Pose) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        pleat(p, body, trail, j / rows, tau * (i / cols - 0.5))
        pos.setXYZ(j * (cols + 1) + i, p.x, p.y, p.z)
      }
    finish()
  }
  return { mesh, update }
}

export function stole(mat: MeshStandardMaterial, s: number) {
  const cols = 6,
    rows = 18
  const { mesh, pos, finish } = panel(cols, rows, mat)
  const p = v(0, 0, 0)
  function update(body: Pose, trail: Pose) {
    const { t } = body
    for (let j = 0; j <= rows; j++) {
      const u = j / rows
      const flutter = Math.sin(t * 4.14 - 5 * u + s)
      const sway = 0.19 * u + 0.25 * u * u * flutter + (trail.yaw - body.yaw) * u
      for (let i = 0; i <= cols; i++) {
        const f = i / cols - 0.5
        const a = s * (0.68 + (0.46 - 0.143 * u) * f + sway)
        const lift = 0.018 + 0.023 * u + (0.052 + 0.038 * flutter) * u * u * u
        const drop = u * (0.872 - 0.067 * flutter * flutter) - 0.077 * Math.abs(f) * u * u
        pleat(p, body, trail, drop, a, lift)
        pos.setXYZ(j * (cols + 1) + i, p.x, p.y + 0.006 * Math.cos(6 * f + u), p.z)
      }
    }
    finish()
  }
  return { mesh, update }
}

export function shoe() {
  const b = new Batch()
  // A flat sole with a raised toe and black ties. Shoe-local Y=0 is
  // the stage, which also makes the foot a useful contact in the gait.
  const sections = [
    [-0.086, 0.015, 0.004, 0.056],
    [-0.066, 0.056, 0, 0.097],
    [0, 0.072, 0, 0.13],
    [0.065, 0.076, 0, 0.096],
    [0.127, 0.072, 0, 0.067],
    [0.174, 0.056, 0.006, 0.065],
    [0.2, 0.036, 0.022, 0.074],
    [0.217, 0.005, 0.055, 0.065],
  ]
  for (let k = 0; k < 2; k++) {
    b.rings(15, 16, (j, a) => {
      const z = -0.086 + (0.303 * j) / 15
      const y = profile(sections, z, 2)
      const top = k ? profile(sections, z, 3) : y + 0.017
      const bottom = y + (k ? 0.012 : 0)
      const r = profile(sections, z, 1) * (k ? 1 : 1.035)
      const h = 0.5 + 0.5 * Math.sqrt(Math.abs(Math.sin(a))) * Math.sign(Math.sin(a))
      return [
        v(r * Math.cos(a), Math.max(0, bottom + (top - bottom) * h), z),
        color(k ? '#fff6de' : '#402831', 0.66 + 0.25 * h),
      ]
    })
  }
  b.ellipsoid(v(0, 0.171, -0.008), 0.076, 0.126, 0.072, color('#e2dac6'), 16, 8)
  b.ellipsoid(v(0, 0.304, -0.012), 0.103, 0.165, 0.101, color('#e0d4c1'), 16, 8)
  for (const s of [-1, 1]) {
    cable(
      b,
      [
        [s * 0.066, 0.054, 0.106],
        [s * 0.049, 0.086, 0.082],
        [-s * 0.042, 0.119, 0.044],
        [-s * 0.071, 0.079, 0.022],
      ],
      0.006,
      black,
    )
  }
  const foot = new Group()
  const vamp = b.build(fabric)
  vamp.geometry.computeVertexNormals()
  foot.add(vamp)
  return foot
}
export function floorFlower(b: Batch, x: number, z: number, r: number, y: number, tone: string) {
  for (let i = 0; i < 12; i++) {
    const angle = (i * tau) / 12
    const at = (u: number, s: number) =>
      v(x + u * r * Math.sin(angle + s), y, z + u * r * Math.cos(angle + s))
    b.quad(at(0.2, 0), at(0.6, -0.197), at(1, 0), at(0.6, 0.197), color(tone, 0.45), color(tone))
  }
}
