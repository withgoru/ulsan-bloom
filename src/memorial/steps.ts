import { Euler, Quaternion, type Vector3 } from 'three'
import { clamp } from '../world.ts'
import { v } from '../scene/mesh.ts'
import { step } from './score.ts'
import { bell, profile } from './sculpt.ts'

export const smooth = (t: number) => {
  const k = clamp(t, 0, 1)
  return k * k * (3 - 2 * k)
}
const between = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const rad = Math.PI / 180
const rotation = (pitch: number, yaw: number, roll: number) =>
  new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))

// The lacquered marks on the stage are fixed. Local +Z looks north towards
// the audience. The red and black dancers travel on opposite diagonals.
const marks = [
  [-3.67, 0],
  [0, -3.44],
  [0, 0],
  [0, 3.44],
  [3.67, 0],
]
export function formation(index: number, t: number) {
  const go = between(t, 5.94, 10.64) - between(t, 12.82, 17.37)
  const x = (index - 2) * 2.39
  const z = 0.72 - 0.81 * (index % 2) - 0.15 * Math.abs(index - 2) - 1.28 * (1 - between(t, 0.09, 3.1))
  const bow = Math.sin(go * Math.PI) * (index === 1 ? -1 : index === 3 ? 1 : 0)
  const [a, b] = marks[index]
  return v(x + (a - x) * go - 0.68 * bow, 0, z + (b - z) * go + 0.61 * bow)
}
function facing(index: number, t: number) {
  const go = between(t, 7.35, 10.56) - between(t, 13.27, 16.38)
  const diagonal =
    between(t, 5.96, 7.68) - between(t, 8.75, 10.43) + between(t, 13.06, 14.53) - between(t, 15.14, 17.29)
  const angle = [1.57, 0, 0.55 * Math.sin((t - 10) * 1.65), -Math.PI, -1.57][index]
  return angle * go + [0, -0.58, 0, -0.61, 0][index] * diagonal + 0.088 * Math.sin((t - 0.24) * 2.6)
}

// Shorter steps during the two crossings. A planted foot keeps the position
// AND the orientation it had at touchdown until its own next step.
const steps = [
  0, 0.6, 1.2, 1.8, 2.4, 3, 3.6, 4.2, 4.8, 5.4, 6, 6.45, 6.9, 7.35, 7.8, 8.25, 8.7, 9.15, 9.6, 10.05, 10.5,
  11.1, 11.7, 12.3, 12.9, 13.35, 13.8, 14.25, 14.7, 15.15, 15.6, 16.05, 16.5, 16.95, 17.4, 18, 18.6, 19.2,
]
function stepTime(n: number) {
  if (n < 0) return steps[0] + n * 2 * step
  return steps[n] ?? steps.at(-1)! + (n - steps.length + 1) * 2 * step
}
function placement(i: number, s: number, k: number) {
  const t = (stepTime(k) + stepTime(k + 1)) * 0.5
  const a = facing(i, t)
  const advance =
    0.032 + 0.112 * bell(t - 5.12, 0.62) + 0.083 * bell(t - 12.29, 0.64) + 0.109 * bell(t - 18.26, 0.44)
  // On a side step the trailing foot closes to the leading one. Leave
  // enough room for the shoes at the point the dancer changes direction.
  const delta = formation(i, t + 0.237).sub(formation(i, t - 0.237))
  const lateral = Math.abs(delta.x * Math.cos(a) - delta.z * Math.sin(a))
  const width = s * (0.124 + 0.42 * lateral + 0.028 * bell(t - 3.1, 0.9) + 0.039 * bell(t - 11.39, 0.91))
  const at = formation(i, t)
  at.x += width * Math.cos(a) + advance * Math.sin(a)
  at.z += advance * Math.cos(a) - width * Math.sin(a)
  return { at, yaw: a + s * 0.165 }
}
function foot(i: number, j: number, beat: number, height: number) {
  const k = 2 * Math.floor((beat + j) / 2) - j
  const u = clamp((beat - k - 0.04) / 0.92, 0, 1)
  const f = smooth(u),
    swing = u === 1 ? 0 : Math.sin(Math.PI * u) ** 2
  const start = placement(i, j ? 1 : -1, k - 1),
    end = placement(i, j ? 1 : -1, k + 1)
  const yaw = start.yaw + (end.yaw - start.yaw) * f
  const at = start.at.lerp(end.at, f)
  const reach = swing * (0.048 + height * 0.38)
  at.x += Math.sin(yaw) * reach
  at.z += Math.cos(yaw) * reach
  at.y = height * swing
  const pitch = swing * (0.23 - 0.46 * f)
  return { at, yaw, pitch }
}

// Each phrase gives the elevation and forward sweep of the upper arm, then
// the forearm. An elbow can fold to the chest without shortening either bone.
// Timing is specific to the 20-second score, in seconds and degrees.
const rest = [-66, 28, -10, 110]
const gather = [-34, 30, 25, 129]
const folded = [-1, 18, 53, 137]
const open = [5, 12, 15, 25]
const dip = [-33, 18, -51, 41]
const reach = [20, 13, 66, 39]
const arc = [-13, 34, 16, 81]
const gestures = [
  [0, ...rest],
  [0.58, -58, 26, 1, 119],
  [1.32, ...gather],
  [1.94, ...open],
  [2.48, -14, 10, -29, 30],
  [2.92, -35, 27, -42, 71],
  [3.35, 6, 31, 64, 65],
  [3.69, 15, 14, 54, 30],
  [4.25, ...folded],
  [4.8, -9, 19, 29, 139],
  [5.16, -29, 29, -38, 92],
  [5.57, ...reach],
  [5.94, 24, 13, 42, 23],
  [6.48, ...open],
  [7.18, ...arc],
  [7.9, -22, 21, -32, 49],
  [8.45, 18, 22, 55, 32],
  [8.96, ...open],
  [9.65, ...gather],
  [10.35, 3, 24, 19, 42],
  [10.94, ...folded],
  [11.42, -14, 24, 35, 129],
  [12.04, ...dip],
  [12.46, 9, 32, 66, 59],
  [12.78, 25, 17, 41, 23],
  [13.4, ...open],
  [14.1, ...arc],
  [14.83, -24, 14, -11, 39],
  [15.42, 14, 24, 39, 47],
  [16.1, ...gather],
  [16.76, ...folded],
  [17.21, -16, 27, 14, 127],
  [17.59, -32, 20, -48, 66],
  [17.99, ...reach],
  [18.28, 26, 9, 44, 27],
  [18.84, ...open],
  [19.48, -28, 17, -12, 73],
  [20.04, ...rest],
]

function arm(t: number, i: number, s: number, hip: Vector3, torso: Quaternion, size: number) {
  // Hands answer one another in the travelling phrases. Both sides meet on
  // the strong beats. Delay the wrist a little relative to the shoulder.
  const sway = Math.sin(t * 2.51 + i * 0.12)
  const solo =
    bell(t - 1.9, 0.61) +
    bell(t - 6.87, 0.66) -
    bell(t - 8.5, 0.77) +
    bell(t - 10.17, 0.45) -
    bell(t - 13.68, 0.88) +
    bell(t - 15.16, 0.59)
  const u = t - s * (0.045 + 0.068 * solo + 0.02 * sway)
  const up = rad * (profile(gestures, u, 1) + s * (17 * solo + 2.8 * sway))
  const forward = rad * (profile(gestures, u, 2) - s * 8 * solo)
  const lift = rad * (profile(gestures, u - 0.092, 3) + s * (19 * solo + 3 * Math.sin(2.73 * t)))
  const sweep = rad * (profile(gestures, u - 0.085, 4) - s * 15 * solo)
  const direction = (pitch: number, yaw: number) =>
    v(s * Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)).applyQuaternion(
      torso,
    )
  const shoulder = v(s * 0.201, 0.426 + 0.035 * Math.sin(up), 0.033 * Math.sin(forward))
    .multiplyScalar(size)
    .applyQuaternion(torso)
    .add(hip)
  const elbow = shoulder.clone().addScaledVector(direction(up, forward), 0.306 * size)
  const aim = direction(lift, sweep)
  const hand = elbow.clone().addScaledVector(aim, 0.367 * size)
  const across = v(-s * Math.sin(sweep), 0, Math.cos(sweep)).applyQuaternion(torso)
  across.applyAxisAngle(aim, 0.43 * Math.sin(3.05 * u + i * 0.23) + s * 0.31)
  const front = v(-s * Math.sin(forward), 0, Math.cos(forward)).applyQuaternion(torso)
  return { s, shoulder, elbow, hand, aim, across, front }
}

export function pose(i: number, time: number) {
  // The centre sets the beat. Keep the five slight differences even when
  // seeking or replaying the performance.
  const t = time - [0.061, -0.037, 0, 0.039, 0.093][i]
  const size = [0.984, 1.012, 1, 0.971, 1.021][i]
  let k = 0
  while (k < steps.length - 2 && t >= steps[k + 1]) k++
  const beat = k + clamp((t - steps[k]) / (steps[k + 1] - steps[k]), 0, 1)
  const weight = Math.sin(beat * Math.PI)
  const breath = Math.sin(t * 2.79 + i * 0.13)
  const bow =
    0.41 * bell(t - 2.87, 0.48) +
    bell(t - 4.69, 0.55) +
    0.55 * bell(t - 7.6, 0.68) +
    0.94 * bell(t - 11.58, 0.62) +
    0.66 * bell(t - 14.5, 0.58) +
    0.56 * bell(t - 17.29, 0.48) +
    0.67 * bell(t - 20, 0.45)
  const toss =
    bell(t - 3.54, 0.42) +
    bell(t - 5.73, 0.43) +
    0.7 * bell(t - 8.55, 0.57) +
    bell(t - 12.69, 0.46) +
    bell(t - 15.43, 0.53) +
    bell(t - 18.17, 0.52)
  const lift = (0.079 + 0.096 * toss + 0.102 * bell(t - 6.29, 0.54)) * (1 - 0.72 * bow)
  const feet = [foot(i, 0, beat, lift), foot(i, 1, beat, lift)]
  const center = formation(i, t)
  const heading = facing(i, t)
  const yaw = heading + 0.076 * weight
  const sway = 0.071 * weight + 0.026 * Math.sin(t * 2.71)
  const drop = 0.026 * (1 - weight * weight) + 0.13 * bow - 0.037 * toss
  const hip = v(sway, 0.927 * size - drop, -0.082 * bow - 0.022 * breath)
    .applyAxisAngle(up, yaw)
    .add(center)
  const twist = 0.204 * Math.sin((t - 0.18) * 2.63) + 0.066 * Math.cos(t * 4.1)
  const lean = 0.037 + 0.406 * bow - 0.124 * toss + 0.025 * breath
  const roll = 0.064 * weight + 0.043 * Math.sin(2.34 * t + 0.4)
  const body = rotation(lean, yaw + twist, roll)
  const nod = rotation(
    0.135 * bow - 0.138 * toss + 0.041 * Math.sin(t * 4.37),
    0.21 * Math.sin(t * 2.67 + 1) - 0.48 * twist,
    -0.64 * roll,
  )
  const arms = [arm(t, i, -1, hip, body, size), arm(t, i, 1, hip, body, size)]
  return { t, size, center, yaw, hip, body, nod, feet, arms, turn: twist, bow }
}
const up = v(0, 1, 0)
export type Pose = ReturnType<typeof pose>
export type Arm = Pose['arms'][number]
