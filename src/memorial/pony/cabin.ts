import { color, tau, v, type Batch } from '../../scene/mesh.ts'
import type { Structure } from '../../scene/structure.ts'
import { pipe, sides } from '../steel.ts'
import { chrome, enamel, frame, hub, light, rubber, seal, shade } from './finish.ts'

const rear = (t: number) => -2.971 + t * 1.782
const front = (t: number) => 1.486 - t * 0.823
export const belt = (x: number) => 1.814 - 0.01 * x - 0.052 * Math.max(0, x - front(0))
const sideWindow = (x: number, t: number, s: number) =>
  v(x, belt(x) * (1 - t) + 2.412 * t, s * (1.171 - 0.257 * t))

function sidePanels(paint: Structure, b: Structure, glass: Batch, s: number) {
  const offset = v(0, 0, 0.012 * s)
  const corners = [
    [rear(0), rear(1)],
    [-2.304, -1.029],
    [-1.689, -0.928],
    [-0.441, -0.482],
    [-0.338, -0.379],
    [1.367, 0.566],
    [front(0), front(1)],
  ]
  for (let j = 1; j < corners.length; j++) {
    const point = (i: number, t: number) => sideWindow(corners[i][t], t, s)
    const a = point(j - 1, 0),
      c = point(j, 0),
      d = point(j, 1),
      e = point(j - 1, 1)
    if (j === 1 || j === 6) paint.quad(a, c, d, e, color(enamel), color(light))
    else if (j === 4) b.quad(a, c, d, e, color(seal), color(rubber))
    else {
      glass.quad(a, c, d, e, color('#15272a'), color('#34474a'))
      pipe(b, 0.019, seal, a, e, d, c, a)
      pipe(b, 0.006, chrome, a.add(offset), e.add(offset), d.add(offset), c.add(offset))
    }
  }
  // Painted door tops and narrow sill finish the lower edge of the glazing.
  const a = sideWindow(-2.304, 0, s),
    c = sideWindow(1.388, 0, s)
  const sill = v(0, 0, 0.053 * s)
  for (const [x1, x2] of [
    [rear(0), -2.304],
    [-2.304, 1.388],
    [1.388, front(0)],
  ]) {
    const left = sideWindow(x1, 0, s),
      right = sideWindow(x2, 0, s)
    paint.quad(left, right, right.clone().add(sill), left.clone().add(sill), color(enamel), color(light))
  }
  pipe(b, 0.015, chrome, a.add(sill), c.add(sill))
  for (const start of [0.42, 0.64]) {
    const vent = (t: number, dx: number) => sideWindow(rear(t) + dx, t, s).add(offset)
    const end = start + 0.184
    b.quad(vent(start, 0.132), vent(start, 0.212), vent(end, 0.212), vent(end, 0.132), color(seal))
    pipe(
      b,
      0.005,
      hub,
      vent(start, 0.132),
      vent(start, 0.212),
      vent(end, 0.212),
      vent(end, 0.132),
      vent(start, 0.132),
    )
  }
}

function glazing(paint: Structure, b: Structure, glass: Batch, near: boolean) {
  const end = near ? front : rear
  const start = near ? 0.022 : 0.295
  const at = (t: number, u: number) => {
    const q = sideWindow(end(t), t, u)
    q.y += 0.036 * (1 - u * u)
    return q
  }
  for (const s of sides) {
    pipe(paint, 0.032, enamel, at(0, s), at(1, s))
    pipe(b, 0.022, seal, at(start, 0.977 * s), at(0.971, 0.977 * s))
    pipe(b, 0.007, chrome, at(start, 0.977 * s).add(v(0, 0.038, 0)), at(0.971, 0.977 * s).add(v(0, 0.038, 0)))
    pipe(paint, 0.031, enamel, sideWindow(rear(1), 1, s), sideWindow(front(1), 1, s))
    paint.quad(
      sideWindow(rear(1), 1, s),
      sideWindow(front(1), 1, s),
      v(front(1), 2.45, 0.93 * s),
      v(rear(1), 2.447, 0.93 * s),
      color(enamel),
      color(light),
    )
  }
  for (let i = -10; i < 10; i++) {
    const u = i / 10,
      k = (i + 1) / 10
    paint.quad(at(0, u), at(0, k), at(start, k), at(start, u), color(enamel), color(light))
    glass.quad(at(start, u), at(start, k), at(0.975, k), at(0.975, u), color('#142527'), color('#3a4f52'))
    for (const t of [start, 0.971]) {
      pipe(b, 0.025, seal, at(t, u), at(t, k))
      pipe(b, 0.006, chrome, at(t, u).add(v(0, 0.04, 0)), at(t, k).add(v(0, 0.04, 0)))
    }
    // The header, gasket and roof meet without a slit at grazing angles.
    paint.quad(at(0.974, u), at(0.974, k), at(1, k), at(1, u), color(enamel), color(enamel))
    if (near) {
      for (const anchor of [-0.85, 0.09]) {
        const blade = (j: number) => {
          const a = (j + 10) / 20
          return at(0.093 + 0.041 * a + 0.013 * Math.sin(Math.PI * a), anchor + a * 0.744).add(
            v(0.016, 0.021, 0),
          )
        }
        pipe(b, 0.009, seal, blade(i), blade(i + 1))
        if (!i) {
          const hinge = at(0.027, anchor + 0.096).add(v(0.038, 0.018, 0))
          pipe(b, 0.009, seal, hinge, blade(-3), blade(3))
          b.ellipsoid(hinge, 0.023, 0.015, 0.021, color(rubber), 9, 5)
        }
      }
    } else {
      for (let j = 1; j < 8; j++) {
        const t = start + j * 0.082
        pipe(b, 0.0017, '#79644d', at(t, u), at(t, k))
      }
    }
  }
}

function panels(paint: Structure, b: Structure) {
  const hood = (x: number, z: number) => {
    const edge = Math.abs(z)
    const crown = 0.036 * (1 - (edge / 1.221) ** 2)
    const ridge = Math.max(0, 1 - Math.abs(edge - 0.916) / 0.076) * 0.016
    const t = (x - front(0)) / (3.147 - front(0))
    return v(x, belt(x) + crown * (1 - 0.47 * t) + ridge * (1 - t), z)
  }
  const spans = [0, 0.24, 0.51, 0.76, 0.842, 0.916, 0.936, 0.994, 1.096, 1.14, 1.193, 1.221]
  for (const s of sides) {
    for (let i = 1; i < spans.length; i++) {
      const a = spans[i - 1] * s,
        c = spans[i] * s
      const bright = i === 6 || i === 10
      const nose = (u: number) => v(3.147, 1.695, u)
      paint.quad(
        hood(front(0), a),
        hood(front(0), c),
        hood(3.147, c),
        hood(3.147, a),
        color(bright ? light : enamel, 0.88),
        color(bright ? light : enamel, 1.1),
      )
      paint.quad(hood(3.147, a), hood(3.147, c), nose(c), nose(a), color(light), color(enamel))
      if (i === 9) {
        pipe(b, 0.006, shade, hood(front(0), a), hood(3.147, a), nose(a))
      }
    }
    for (let i = 0; i < 18; i++) {
      const p = hood(1.563, s * (0.113 + i * 0.037))
      pipe(b, 0.007, seal, p, p.clone().add(v(0.111, -0.01, 0)))
    }
  }
  // Roll the roof into the header rather than leaving a black top edge.
  for (let i = -12; i < 12; i++) {
    const a = i / 12,
      c = (i + 1) / 12
    const top = (x: number, u: number, rise: number) => v(x, 2.412 + rise + 0.036 * (1 - u * u), 0.93 * u)
    const sections = [
      [rear(1) - 0.036, -0.018],
      [rear(1), 0.034],
      [-0.54, 0.047],
      [front(1), 0.036],
      [front(1) + 0.038, -0.021],
    ]
    for (let j = 1; j < sections.length; j++) {
      const [x, h] = sections[j - 1]
      const [u, k] = sections[j]
      paint.quad(
        top(x, a, h),
        top(x, c, h),
        top(u, c, k),
        top(u, a, k),
        color(enamel),
        color(j === 4 ? enamel : light),
      )
    }
    const deck = (x: number, u: number) => v(x, belt(x) + 0.036 * (1 - u * u), 1.222 * u)
    const wall = (u: number) => v(-3.154, 1.772, u * 1.24)
    paint.quad(
      deck(-3.154, a),
      deck(-3.154, c),
      deck(rear(0), c),
      deck(rear(0), a),
      color(enamel),
      color(light),
    )
    paint.quad(deck(-3.154, a), deck(-3.154, c), wall(c), wall(a), color(light), color(enamel))
  }
}

function mirrors(b: Structure) {
  // The orange car in the advertisement has one left door mirror.
  pipe(b, 0.019, seal, v(1.296, 1.747, -1.199), v(1.285, 1.814, -1.292), v(1.283, 1.918, -1.337))
  b.box(1.293, 1.763, -1.236, 0.127, 0.056, 0.055, rubber)
  const mirror = (x: number, y: number, z: number, w: number) => {
    b.box(x, y, z, 0.037, 0.086, w - 0.036, rubber)
    frame(b, x, y, z, w, 0.127, 0.025, [
      [-0.049, 0, seal],
      [-0.01, 0.001, '#424743'],
      [0.028, 0.01, '#272a29'],
      [0.041, 0.023, '#3b3f3d'],
      [0.049, 0.06, rubber],
    ])
    b.box(x - 0.049, y, z, 0.008, 0.101, w - 0.023, '#b2c7c8')
  }
  mirror(1.295, 1.905, -1.305, 0.202)
  mirror(0.636, 2.274, 0, 0.353)
  pipe(b, 0.018, seal, v(0.542, 2.428, 0), v(0.612, 2.361, 0), v(0.617, 2.286, 0))
}

export function cabin(paint: Structure, b: Structure, glass: Batch) {
  for (const s of sides) sidePanels(paint, b, glass, s)
  glazing(paint, b, glass, true)
  glazing(paint, b, glass, false)
  panels(paint, b)
  mirrors(b)
}

// Elliptical sections with flattened flanks keep the stitched cushions
// rounded in front and in profile. Dimensions are relative to the turntable.
export function interior(b: Structure) {
  const cloth = '#382e29'
  const cushion = (x: number, z: number, w: number, depth: number, bottom: number, height: number) => {
    const rect = (k: number) => Math.sign(k) * Math.pow(Math.abs(k), 0.57)
    const offsets = [0.55, 0.88, 0.98, 1, 0.94, 0.775, 0]
    b.rings(6, 20, (k, a) => {
      const t = [0, 0.07, 0.19, 0.65, 0.86, 0.957, 1][k]
      const r = offsets[k]
      return [
        v(
          x + depth * r * rect(Math.cos(a)) - 0.174 * t * height,
          bottom + height * t,
          z + w * r * rect(Math.sin(a)),
        ),
        color(cloth, 0.54 + 0.45 * t + Math.sin(a) * 0.24),
      ]
    })
  }
  b.box(-0.65, 1.07, 0, 3.93, 0.36, 2.333, '#191c1d')
  b.box(-1.93, 1.71, 0, 1.442, 0.183, 2.215, seal)
  // Black parcel shelf lining behind the rear bench and the headliner.
  b.box(-2.38, 1.892, 0, 0.063, 0.325, 2.124, seal)
  b.box(-0.261, 2.411, 0, 1.804, 0.051, 1.843, '#383737')
  cushion(-1.368, 0, 1.116, 0.171, 1.229, 0.598)
  b.box(1.089, 1.658, 0, 0.72, 0.22, 2.322, rubber)
  b.box(1.064, 1.766, 0, 0.774, 0.044, 2.281, seal)
  for (const s of sides) {
    const z = s * 0.583
    b.box(-0.48, 1.51, s * 1.151, 3.816, 0.51, 0.081, cloth)
    cushion(0.114, z, 0.426, 0.44, 1.141, 0.237)
    cushion(-0.21, z, 0.424, 0.136, 1.178, 0.676)
    for (const k of sides) {
      const t = z + k * 0.113
      pipe(b, 0.014, hub, v(-0.307, 1.79, t), v(-0.341, 1.936, t))
    }
    cushion(-0.318, z, 0.237, 0.108, 1.855, 0.277)
    for (let j = -4; j <= 4; j++) {
      const u = z + 0.064 * j
      pipe(b, 0.005, seal, v(-0.103, 1.368, u), v(-0.186, 1.788, u))
    }
  }
  b.ellipsoid(v(0.987, 1.776, -0.554), 0.29, 0.113, 0.335, color(rubber), 16, 8)
  const hubPoint = v(0.554, 1.747, -0.526)
  b.pole(hubPoint, v(0.947, 1.573, -0.526), 0.071, 0.082, seal, 12)
  const rim = (a: number) =>
    hubPoint.clone().add(v(0.091 * Math.cos(a), 0.222 * Math.cos(a), 0.244 * Math.sin(a)))
  for (let i = 0; i < 36; i++) {
    pipe(b, 0.017, seal, rim((i * tau) / 36), rim(((i + 1) * tau) / 36))
  }
  for (const a of [1.523, 3.142, -1.523]) b.pole(hubPoint, rim(a), 0.038, 0.015, rubber, 7)
}
