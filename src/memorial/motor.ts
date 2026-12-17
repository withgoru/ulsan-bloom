import { color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { drum } from './craft.ts'
import { pipe, sides } from './steel.ts'

// A small four-door fastback, recalling the first cars exported from Ulsan.
// The front points along +x. The sheet metal stops at each wheel opening.
const enamel = '#df641d'
const light = '#fa9135'
const shade = '#a03e17'
const seal = '#161f26'
const chrome = '#dbe4e6'
const rubber = '#242730'
const hub = '#78818a'
const width = 1.272
const axles = [-1.935, 1.895]
const yHub = 0.754
const belt = (x: number) => 1.55 - 0.026 * x

function wheel(b: Structure, x: number, s: number) {
  const face = (r: number, z: number, a: number) => v(x + r * Math.sin(a), yHub + r * Math.cos(a), s * z)
  // A turned wheel with tyre shoulders, recessed rim and a dished hubcap.
  const profile: [number, number, string][] = [
    [0.25, 0.934, seal],
    [0.41, 0.934, seal],
    [0.47, 0.975, rubber],
    [0.476, 1.056, rubber],
    [0.476, 1.176, rubber],
    [0.446, 1.23, '#303540'],
    [0.409, 1.249, rubber],
    [0.329, 1.252, seal],
    [0.32, 1.257, chrome],
    [0.307, 1.259, hub],
    [0.282, 1.231, seal],
    [0.268, 1.212, hub],
    [0.23, 1.247, chrome],
    [0.173, 1.262, chrome],
    [0.14, 1.247, hub],
    [0.113, 1.274, chrome],
    [0.097, 1.289, '#bfc4c5'],
    [0, 1.3, hub],
  ]
  b.rings(profile.length - 1, 32, (i, a) => {
    const [r, z, c] = profile[i]
    return [face(r, z, a), color(c, 0.82 + 0.26 * Math.cos(a) - 0.2 * Math.sin(a))]
  })
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    b.ellipsoid(face(0.211, 1.256, a), 0.03, 0.03, 0.01, color(seal), 6, 3)
    if (j % 3 === 0) b.ellipsoid(face(0.138, 1.267, a), 0.017, 0.017, 0.013, color(chrome), 5, 3)
  }
  for (let j = 0; j < 32; j++) {
    const a = (tau * j) / 32
    b.quad(
      face(0.477, 0.98, a),
      face(0.477, 1.074, a + 0.046),
      face(0.477, 1.181, a),
      face(0.477, 1.181, a - 0.032),
      color(seal),
    )
  }
}

function flanks(b: Structure, s: number) {
  const at = (x: number, y: number, offset = 0) => v(x, y, s * (width + offset))
  const panel = (x: number, u: number, y: number, h: number) => {
    // Slightly inset rocker panel and a high shoulder crease.
    b.quad(
      at(x, y, -0.019),
      at(u, h, -0.019),
      at(u, belt(u) - 0.17),
      at(x, belt(x) - 0.17),
      color(shade),
      color(enamel),
    )
    b.quad(
      at(x, belt(x) - 0.17),
      at(u, belt(u) - 0.17),
      at(u, belt(u), -0.052),
      at(x, belt(x), -0.052),
      color(enamel),
      color(light),
    )
  }
  let from = -3.15
  for (const cx of axles) {
    panel(from, cx - 0.565, 0.59, 0.59)
    const lip = (i: number, w: number) => {
      const a = (i / 18 - 0.5) * Math.PI
      return at(cx + (0.551 + w) * Math.sin(a), yHub + (0.551 + w) * Math.cos(a), w > 0 ? -0.012 : 0.007)
    }
    for (let i = 0; i < 18; i++) {
      const a = lip(i, 0),
        c = lip(i + 1, 0)
      panel(a.x, c.x, a.y, c.y)
      b.quad(lip(i, 0.041), lip(i + 1, 0.041), c, a, color(light), color(enamel))
      b.quad(a, c, v(c.x, c.y, s * 0.917), v(a.x, a.y, s * 0.917), color(shade), color(seal))
      b.quad(
        v(cx, yHub, s * 0.914),
        v(a.x, a.y, s * 0.914),
        v(c.x, c.y, s * 0.914),
        v(cx, yHub, s * 0.914),
        color(seal),
      )
      b.pole(a, c, 0.009, 0.009, chrome, 4)
    }
    for (const sign of sides) {
      const p = lip(sign < 0 ? 0 : 18, 0)
      const x = cx + sign * 0.565
      b.quad(at(x, 0.59, -0.019), at(p.x, 0.59), p, at(x, yHub), color(shade), color(enamel))
      b.quad(at(x, yHub), p, at(p.x, belt(p.x), -0.046), at(x, belt(x), -0.046), color(enamel))
    }
    from = cx + 0.565
    wheel(b, cx, s)
  }
  panel(from, 3.15, 0.59, 0.59)
  // Chrome belt, handles and door shut lines follow the taper of the body.
  pipe(b, 0.016, chrome, at(-3.15, belt(-3.15) - 0.168), at(3.15, belt(3.15) - 0.168))
  pipe(b, 0.025, seal, at(-2.48, belt(-2.48), -0.047), at(1.565, belt(1.565), -0.047))
  pipe(b, 0.022, chrome, at(-2.43, belt(-2.43), -0.026), at(1.568, belt(1.568), -0.026))
  for (const x of [-0.412, 1.262]) {
    pipe(b, 0.009, shade, at(x, 0.614, -0.01), at(x, belt(x) - 0.17, 0.005), at(x, belt(x), -0.043))
  }
  pipe(b, 0.011, shade, at(-1.744, belt(-1.744), -0.04), at(-1.695, 1.432, 0.002), at(-1.566, 1.226, 0.003))
  for (const x of [-1.439, -0.189]) {
    const y = belt(x) - 0.277
    b.box(x, y, s * 1.27, 0.245, 0.093, 0.027, shade)
    b.box(x, y + 0.018, s * 1.292, 0.25, 0.038, 0.056, chrome)
    b.ellipsoid(at(x - 0.092, y - 0.062, 0.016), 0.023, 0.023, 0.014, color(hub), 6, 3)
  }
  b.box(-0.018, 0.609, s * 1.232, 2.743, 0.055, 0.059, seal)
  b.box(-0.018, 0.654, s * 1.257, 2.746, 0.021, 0.029, chrome)
  b.box(2.85, 1.16, s * 1.272, 0.193, 0.093, 0.021, seal)
  b.box(2.85, 1.16, s * 1.289, 0.161, 0.061, 0.02, '#ffab21')
}

function cabin(b: Structure) {
  // The glazing and pillars are sampled on the same two inclined side planes.
  const rear = (t: number) => -2.964 + t * 1.767
  const front = (t: number) => 1.483 - t * 0.849
  const sideWindow = (x: number, t: number, s: number) =>
    v(x, belt(x) * (1 - t) + 2.418 * t, s * (1.184 - 0.216 * t))
  for (const s of sides) {
    for (const [a, c, d, e] of [
      [-2.944, -2.34, -1.017, -1.204],
      [-2.34, -1.67, -0.969, -1.017],
      [-1.67, -0.457, -0.475, -0.969],
      [-0.457, -0.35, -0.366, -0.475],
      [-0.35, 1.35, 0.561, -0.366],
      [1.35, 1.47, 0.635, 0.561],
    ]) {
      const pa = sideWindow(a, 0, s),
        pc = sideWindow(c, 0, s),
        pd = sideWindow(d, 1, s),
        pe = sideWindow(e, 1, s)
      const pillar = a === -0.457
      const painted = a === -2.944 || a === 1.35
      b.quad(
        pa,
        pc,
        pd,
        pe,
        color(painted ? enamel : pillar ? seal : '#152938'),
        color(painted ? light : pillar ? rubber : '#5a7983'),
      )
      pipe(b, 0.016, seal, pa, pe, pd, pc)
      if (!pillar && !painted) pipe(b, 0.008, chrome, pa, pe, pd, pc)
    }
    for (const x of [-1.67, -0.457, -0.35]) {
      const y = x === -1.67 ? -0.969 : x === -0.457 ? -0.475 : -0.366
      pipe(
        b,
        0.012,
        chrome,
        sideWindow(x, 0, s).add(v(0, 0, s * 0.019)),
        sideWindow(y, 1, s).add(v(0, 0, s * 0.019)),
      )
    }
    // Rear quarter ventilation slots.
    for (let j = 0; j < 3; j++) {
      const u = 0.4 + j * 0.119
      const out = v(0, 0.012, 0.014 * s)
      pipe(
        b,
        0.021,
        seal,
        sideWindow(rear(u) + 0.109, u, s).add(out),
        sideWindow(rear(u) + 0.304, u, s).add(out),
      )
    }
    for (const a of [rear, front]) {
      const start = sideWindow(a(0), 0, s),
        end = sideWindow(a(1), 1, s)
      pipe(b, 0.054, enamel, start, end)
      pipe(b, 0.014, chrome, start.clone().add(v(0, 0.042, 0)), end.clone().add(v(0, 0.042, 0)))
    }
    pipe(b, 0.034, enamel, sideWindow(rear(1), 1, s), sideWindow(front(1), 1, s))
  }
  for (const a of [rear, front]) {
    const at = (t: number, u: number) => {
      const p = sideWindow(a(t), t, u)
      p.y += 0.034 * (1 - u * u)
      return p
    }
    for (let j = 0; j < 10; j++) {
      const u = j / 5 - 1,
        k = u + 0.2
      const near = a === front
      const start = near ? 0.008 : 0.235
      if (!near) b.quad(at(0, u), at(0, k), at(start, k), at(start, u), color(enamel), color(light))
      b.quad(
        at(start, u),
        at(start, k),
        at(1, k),
        at(1, u),
        color(near ? '#243849' : '#24343a'),
        color('#8ea6aa', 0.94 - u * 0.23),
      )
      for (const i of [1, start]) pipe(b, 0.022, seal, at(i, u), at(i, k))
      if (near)
        b.quad(at(0.57, u), at(0.57, k), at(0.614, k), at(0.614, u), color('#708894'), color('#889fa9'))
    }
    if (a === front) {
      for (const s of [-0.042, 0.904]) {
        const offset = v(0.042, 0.02, 0)
        const arm = (u: number, t: number) => at(t, s + u).add(offset)
        pipe(b, 0.014, seal, arm(-0.04, 0.018), arm(-0.36, 0.12))
        pipe(b, 0.019, seal, arm(-0.691, 0.147), arm(-0.31, 0.116), arm(0.008, 0.09))
      }
    } else {
      for (let j = 0; j < 7; j++) {
        const t = 0.32 + j * 0.087
        for (let i = -5; i < 5; i++) pipe(b, 0.003, '#726e62', at(t, i / 5), at(t, (i + 1) / 5))
      }
    }
  }
  for (const [a, c] of [
    [-3.15, rear(0)],
    [front(0), 3.15],
    [rear(1), front(1)],
  ]) {
    const roof = a === rear(1)
    const point = (x: number, u: number) => {
      const h = roof ? 2.423 : belt(x)
      return v(x, h + 0.044 * (1 - u * u), u * (roof ? 0.972 : 1.221))
    }
    for (let i = -6; i < 6; i++) {
      const u = i / 6,
        k = u + 1 / 6
      b.quad(
        point(a, u),
        point(c, u),
        point(c, k),
        point(a, k),
        color(light, 0.97 - u * 0.08),
        color(light, 1.02 - k * 0.06),
      )
    }
    if (a === front(0)) {
      for (const s of sides) {
        pipe(b, 0.011, shade, point(1.47, s * 0.951), point(3.104, s * 0.928))
        pipe(b, 0.019, light, point(1.47, s * 0.712), point(3.104, s * 0.67))
        const stem = point(2.51, s * 0.912)
        pipe(b, 0.028, seal, stem, v(2.46, 1.696, s * 1.218), v(2.441, 1.742, s * 1.344))
        b.ellipsoid(v(2.427, 1.772, s * 1.353), 0.079, 0.108, 0.173, color(seal), 10, 7)
        b.ellipsoid(v(2.371, 1.772, s * 1.353), 0.027, 0.083, 0.14, color('#69808c'), 10, 6)
        for (let j = 1; j <= 15; j++) {
          const at = point(1.665, s * j * 0.041)
          b.box(at.x, at.y, at.z, 0.118, 0.016, 0.027, seal)
        }
      }
    }
  }
}

function ends(b: Structure) {
  for (const s of sides) {
    b.box(s * 3.11, 0.988, 0, 0.095, 0.79, 2.482, enamel)
    b.box(s * 3.11, (belt(3.15 * s) + 1.348) * 0.5, 0, 0.084, belt(3.15 * s) - 1.34, 2.436, enamel)
    b.box(s * 3.166, s > 0 ? 1.15 : 1.091, 0, 0.056, s > 0 ? 0.45 : 0.36, 2.462, seal)
    b.box(s * 3.208, 0.827, 0, 0.215, 0.169, 2.495, chrome)
    b.box(s * 3.217, 0.776, 0, 0.218, 0.045, 2.48, hub)
    b.box(s * 3.081, 0.627, 0, 0.089, 0.072, 2.28, shade)
    for (const z of sides) {
      b.box(s * 3.221, 0.843, z * 1.212, 0.24, 0.208, 0.184, seal)
      b.box(s * 3.129, 0.849, z * 1.265, 0.25, 0.184, 0.066, seal)
      // Four round glass headlamps in individual polished bezels.
      const center = z * (s === -1 ? 0.743 : 1.066)
      b.box(3.194, 1.148, center, 0.034, 0.382, 0.304, hub)
      for (const [r, x, c] of [
        [0.153, 3.211, seal],
        [0.142, 3.226, chrome],
        [0.122, 3.246, hub],
        [0.112, 3.26, '#f6f4d9'],
      ] as const)
        b.ellipsoid(v(x, 1.151, center), 0.031, r, r, color(c), 16, 9)
      for (let j = -3; j <= 3; j++) b.box(3.289, 1.154, center + j * 0.024, 0.005, 0.123, 0.007, '#cbd7d7')
    }
    b.box(3.315, 0.84, s * 0.902, 0.055, 0.118, 0.356, seal)
    b.box(3.341, 0.84, s * 0.934, 0.028, 0.09, 0.233, '#ed932b')
    b.box(3.342, 0.84, s * 0.773, 0.029, 0.087, 0.083, '#fffaea')
    b.box(-3.191, 1.098, s * 0.91, 0.041, 0.309, 0.654, chrome)
    b.box(-3.212, 1.098, s * 0.91, 0.022, 0.272, 0.615, '#b20c13')
    b.box(-3.231, 1.1, s * 1.15, 0.019, 0.269, 0.145, '#ff9828')
    b.box(-3.231, 1.1, s * 0.639, 0.019, 0.267, 0.083, chrome)
    b.box(-3.322, 0.839, s * 0.604, 0.166, 0.273, 0.109, seal)
  }
  for (let i = 0; i < 7; i++) b.box(3.209, 0.968 + i * 0.06, 0, 0.038, 0.014, 1.137, hub)
  b.box(3.219, 1.149, 0, 0.042, 0.111, 0.251, chrome)
  b.box(3.246, 1.149, 0, 0.024, 0.071, 0.204, seal)
  b.box(3.34, 0.828, 0, 0.076, 0.242, 0.681, '#f6f2d7')
  b.box(-3.207, 1.111, 0, 0.064, 0.219, 0.727, '#225341')
  pipe(b, 0.048, hub, v(-2.778, 0.571, 0.777), v(-3.29, 0.542, 0.777))
}
export function sedan(b: Structure) {
  drum(b, 0, 0, 0, 3.89, 0.143, '#3c5057', 56)
  drum(b, 0, 0.143, 0, 3.864, 0.032, '#c2a069', 56)
  drum(b, 0, 0.175, 0, 3.861, 0.089, '#aaa597', 56, 3.813)
  drum(b, 0, 0.264, 0, 3.694, 0.018, '#bdb9aa', 56)
  b.rings(1, 48, (row, a) => [
    v((row ? 2.84 : 3.674) * Math.sin(a), 0.286, (row ? 1.072 : 1.707) * Math.cos(a)),
    color(row ? '#3c3833' : '#bdb9aa'),
  ])
  b.ellipsoid(v(0, 0.285, 0), 2.842, 0.014, 1.074, color('#3c3833'), 32, 4)
  b.box(0, 0.766, 0, 6.171, 0.439, 1.837, seal)
  b.box(0, 1.103, 0, 3.076, 0.754, 2.343, seal)
  for (const s of sides) flanks(b, s)
  cabin(b)
  ends(b)
}
