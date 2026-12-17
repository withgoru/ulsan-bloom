import { color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { drum, rail } from './craft.ts'
import { fittings, handrail, pipe, sides, tubing } from './steel.ts'
import { plaque } from './site.ts'

const chalk = '#f9f6df',
  steel = '#778b92',
  deep = '#193c4c',
  red = '#d13e27',
  amber = '#ecb348'
export function amphitheatre(b: Structure) {
  drum(b, 0, 0.04, 0, 6.64, 0.21, '#cabeb0', 68)
  drum(b, 0, 0.25, 0, 5.6, 0.06, '#e7dfca', 66)
  drum(b, 0, 0.31, 0, 3.8, 0.03, '#4d979c', 66)
  const trim = new Structure()
  drum(b, 0, 0.33, 0, 3.831, 0.058, '#93a9a1', 72)
  const rim = [
    [3.807, 0.386],
    [3.807, 0.483],
    [3.573, 0.483],
    [3.573, 0.387],
  ]
  b.rings(3, 72, (j, a) => {
    const [r, y] = rim[j]
    return [v(r * Math.sin(a), y, r * Math.cos(a)), color('#f1ecda', j === 1 || j === 2 ? 1 : 0.672)]
  })
  // Broad concentric ripples break up the colour of the shallow pool.
  b.rings(24, 72, (j, a) => {
    const radius = j * 0.15
    const pulse = Math.cos(1.88 * j + 0.63 * Math.sin(a * 5))
    const tone = 0.975 + pulse * 0.082 + 0.082 * Math.cos(a * 11 + j)
    return [
      v(radius * Math.sin(a), 0.443 + pulse * 0.009, radius * Math.cos(a)),
      color(j < 6 ? '#7ad1cc' : j > 21 ? '#8abfc0' : '#398b99', tone),
    ]
  })
  for (let j = 0; j < 6; j++) {
    const r = 4.1 + j * 0.44,
      h = 0.44 + j * 0.25
    for (let i = 0; i < 62; i++) {
      const at = (n: number, rad: number, y: number) => {
        const a = (n / 62 - 0.5) * 3.41
        return v(rad * Math.sin(a), y, -rad * Math.cos(a))
      }
      if (i % 16 === 15) {
        // Two lower risers through each break in the curved seating.
        for (let q = 0; q < 2; q++) {
          const d = r + q * 0.22
          const high = h - 0.124 + q * 0.124
          b.quad(at(i, d, 0.247), at(i + 1, d, 0.247), at(i + 1, d, high), at(i, d, high), color('#8c8378'))
          b.quad(
            at(i, d, high),
            at(i + 1, d, high),
            at(i + 1, d + 0.22, high),
            at(i, d + 0.22, high),
            color('#cbbda4'),
          )
        }
        if (j < 5) {
          const start = at(i, r, h + 0.571)
          trim.pole(at(i, r, h - 0.082), start, 0.019, 0.019, steel, 5)
          pipe(trim, 0.025, steel, start, at(i, r + 0.44, h + 0.821))
        } else trim.pole(at(i, r, h - 0.08), at(i, r, h + 0.571), 0.019, 0.019, steel, 5)
        continue
      }
      b.quad(
        at(i, r, 0.25),
        at(i + 1, r, 0.25),
        at(i + 1, r, h),
        at(i, r, h),
        color('#897d75'),
        color('#d0cdc4'),
      )
      b.quad(at(i, r, h), at(i + 1, r, h), at(i + 1, r + 0.44, h), at(i, r + 0.44, h), color(chalk))
      b.quad(
        at(i, r + 0.44, 0.25),
        at(i + 1, r + 0.44, 0.25),
        at(i + 1, r + 0.44, h),
        at(i, r + 0.44, h),
        color(steel),
      )
      if (i % 16 !== 0 && i % 16 !== 14) {
        for (const tile of [0, 0.153]) {
          const d = r + 0.065 + tile
          trim.quad(
            at(i + 0.019, d, h + 0.017),
            at(i + 0.981, d, h + 0.017),
            at(i + 0.981, d + 0.143, h + 0.017),
            at(i + 0.019, d + 0.143, h + 0.017),
            color(i % 5 === 2 ? '#b67a48' : '#ab7044'),
            color('#d8a472'),
          )
        }
      }
      for (const n of [i, i + 1]) {
        if (n === 0 || n === 62 || n % 16 === 15 || n % 16 === 0)
          b.quad(at(n, r, 0.25), at(n, r + 0.44, 0.25), at(n, r + 0.44, h), at(n, r, h), color('#bcb7af'))
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    const jet = (t: number) =>
      v(
        Math.sin(a) * (2.66 - t * 2.3),
        0.455 + Math.sin(t * Math.PI) * (0.85 + (i % 4) * 0.28),
        Math.cos(a) * (2.66 - t * 2.3),
      )
    const foot = jet(0)
    drum(trim, foot.x, 0.421, foot.z, 0.071, 0.078, '#a48753', 7, 0.051)
    for (const j of [0.46, 0.763, 0.844, 0.96]) {
      const p = jet(j)
      p.x += 0.061 * Math.sin(i * 3 + j * 19)
      p.y -= 0.21 * Math.abs(Math.cos(i * 13 + 17 * j))
      trim.ellipsoid(p, 0.018, 0.031, 0.018, color('#eefffe'), 4, 2)
    }
    for (let j = 0; j < 13; j++)
      b.pole(
        jet(j / 13),
        jet((j + 1) / 13),
        0.023 - j * 0.0009,
        0.022 - j * 0.0009,
        i % 2 ? '#9cd7d5' : '#e3fff4',
        4,
      )
  }
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14,
      h = 1.14 + (1.11 * (i % 5)) / 4
    const point = (t: number) =>
      v(
        (0.061 + 0.493 * t * t) * Math.sin(a),
        0.418 + h * (1 - (t * 2 - 1) ** 2),
        (0.061 + 0.493 * t * t) * Math.cos(a),
      )
    for (let j = 0; j < 11; j++)
      b.pole(
        point(j / 11),
        point((j + 1) / 11),
        0.047 - 0.0026 * j,
        0.042 - 0.0026 * j,
        i % 2 ? '#eefefa' : '#ace8e3',
        4,
      )
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32,
      r = 0.225 + (0.336 * (i % 5)) / 4
    trim.ellipsoid(
      v(r * Math.sin(a), 0.462 + 0.129 * Math.cos(a * 6) ** 2, r * Math.cos(a)),
      0.158,
      0.091,
      0.13,
      color('#ccf7f6'),
      6,
      3,
    )
  }
  b.root.add(fittings(trim))
}

// Fractionating columns, inspection platforms and a common pipe rack.
function tower(b: Structure, detail: Structure, x: number, z: number, h: number, r: number, feed: number) {
  const alloy = '#a7b1b6'
  drum(b, x, 0.19, z, r + 0.102, 0.49, deep, 22)
  drum(b, x, 0.63, z, r, h - 0.63, alloy, 26)
  b.ellipsoid(v(x, h, z), r, 0.416, r, color('#cfd6d3'), 22, 7)
  for (let y = 0.818; y < h; y += 0.633) {
    drum(detail, x, y, z, r + 0.012, 0.027, '#87939a', 20)
  }
  const access = z + r + 0.224
  // The ladder is caged between platforms. Leave an opening at every landing.
  for (let y = 1.16; y < h - 0.19; y += 1.536) {
    drum(b, x, y, z, r + 0.22, 0.082, '#56656f', 20)
    for (let i = 1; i < 19; i++) {
      const pt = (j: number, t: number) =>
        v(
          x + (r + 0.194) * Math.sin((tau * j) / 20),
          y + 0.08 + t,
          z + (r + 0.194) * Math.cos((tau * j) / 20),
        )
      for (const t of [0.206, 0.369]) pipe(detail, 0.012, amber, pt(i, t), pt(i + 1, t))
      if (i % 2 === 1) pipe(detail, 0.017, amber, pt(i, 0), pt(i, 0.37))
    }
    for (const s of sides) {
      const a = v(x + s * r * 0.708, y - 0.29, z + r * 0.698)
      const c = v(x + s * (r + 0.211) * 0.708, y, z + (r + 0.211) * 0.698)
      pipe(detail, 0.028, steel, a, c)
    }
    if (y > 1.2) {
      const ring = (j: number, dy: number) =>
        v(x + 0.214 * Math.cos((Math.PI * j) / 6), y + dy, access + 0.227 * Math.sin((Math.PI * j) / 6))
      for (const t of [-0.93, -0.354])
        for (let j = 0; j < 6; j++) pipe(detail, 0.011, amber, ring(j, t), ring(j + 1, t))
      for (const n of [1, 3, 5]) pipe(detail, 0.009, steel, ring(n, -1.43), ring(n, 0.04))
    }
  }
  for (let y = 0.432; y < h + 0.232; y += 0.151) detail.box(x, y, access, 0.288, 0.021, 0.029, steel)
  for (const s of sides) b.box(x + s * 0.152, h / 2 + 0.254, access, 0.034, h + 0.118, 0.035, amber)
  const out = x - r - 0.368
  tubing(b, 0.092, '#d6dace', [
    v(x, h + 0.292, z),
    v(x, h + 1.042, z),
    v(out, h + 1.042, z),
    v(out, 1.63, z),
    v(out, 1.63, feed),
  ])
  for (let y = 1.929; y < h + 0.742; y += 1.516) {
    for (const k of [0, 0.066]) drum(detail, out, y + k, z, 0.134, 0.028, steel, 10)
    detail.box(out + 0.156, y - 0.06, z, 0.38, 0.049, 0.142, steel)
  }
  const east = x + r + 0.218
  tubing(detail, 0.043, '#518899', [
    v(x + r * 0.76, h - 0.612, z),
    v(east, h - 0.612, z),
    v(east, 0.776, z),
    v(x + r * 0.76, 0.776, z),
  ])
  for (let y = 2.162; y < h - 0.41; y += 1.55) {
    const a = v(x + r * 0.43, y, z + r * 0.78)
    const c = a.clone().add(v(0.09, 0, 0.196))
    detail.pole(a, c, 0.088, 0.099, steel, 8)
    detail.pole(c, c.clone().add(v(0.021, 0, 0.04)), 0.122, 0.122, deep, 8)
  }
}

function storageTank(b: Structure, trim: Structure, x: number) {
  const z = 2.64
  drum(b, x, 0.194, z, 0.914, 0.131, '#796e64', 32)
  drum(b, x, 0.321, z, 0.832, 1.075, '#dddcd6', 32)
  drum(b, x, 0.736, z, 0.84, 0.14, '#226b79', 32)
  for (const y of [0.352, 1.064, 1.39]) drum(trim, x, y, z, 0.851, 0.032, '#9ba2a2', 32)
  drum(b, x, 1.415, z, 0.867, 0.126, '#c8cbd0', 32, 0.229)
  drum(trim, x, 1.532, z, 0.209, 0.073, steel, 16)
  rail(trim, x, 1.41, z, 0.809, 0.275, steel, 18)
  for (const s of sides) trim.box(x + 0.152 * s, 0.999, z + 0.867, 0.034, 1.54, 0.037, amber)
  for (let j = 0; j < 10; j++) trim.box(x, 0.317 + 0.148 * j, z + 0.868, 0.306, 0.029, 0.035, steel)
  const k = Math.sign(x)
  tubing(trim, 0.056, '#648682', [
    v(x + 0.516 * k, 0.654, z + 0.483),
    v(x + 0.84 * k, 0.654, z + 0.762),
    v(x + 0.84 * k, 0.264, z + 0.762),
  ])
  const tap = x + 0.84 * k
  drum(trim, tap, 0.624, z + 0.762, 0.071, 0.182, steel, 8)
  for (let j = 0; j < 10; j++) {
    const at = (i: number) =>
      v(tap + 0.144 * Math.sin((i * tau) / 10), 0.816, z + 0.762 + 0.144 * Math.cos((i * tau) / 10))
    pipe(trim, 0.018, red, at(j), at(j + 1))
    if (j % 3 === 1) pipe(trim, 0.012, red, at(j), v(tap, 0.807, z + 0.762))
  }
}

export function refinery(b: Structure) {
  const trim = new Structure()
  drum(b, 0, 0, 0, 4.37, 0.186, '#536270', 56)
  drum(b, 0, 0.186, 0, 4.34, 0.039, '#b0aca0', 56)
  const columns = [
    [-2.302, -0.61, 5.826, 0.623],
    [-0.203, -1.382, 8.372, 0.715],
    [2.4, -1.593, 4.72, 0.498],
    [1.412, 0.127, 6.485, 0.381],
  ]
  for (const [i, [x, z, h, r]] of columns.entries()) {
    const feed = 1.215 + i * 0.264
    tower(b, trim, x, z, h, r, feed)
    tubing(b, 0.102, [steel, amber, '#94aebb', '#b9462e'][i], [
      v(-3.486, 0.235, feed),
      v(-3.486, 1.63, feed),
      v(3.102, 1.63, feed),
      v(3.102, 0.224, feed),
    ])
    for (const end of [-3.486, 3.102]) {
      drum(trim, end, 0.249, feed, 0.158, 0.091, deep, 9)
      for (const y of [0.733, 0.814]) drum(trim, end, y, feed, 0.144, 0.036, steel, 10)
    }
  }
  for (const x of [-2.871, -0.084, 2.682]) {
    b.box(x, 1.461, 1.681, 0.106, 0.112, 1.307, deep)
    for (const z of [1.121, 1.805]) b.box(x, 0.827, z, 0.089, 1.302, 0.081, deep)
  }
  for (const x of [-1.613, 1.472]) storageTank(b, trim, x)
  // An elevated crossover and a smaller line returning to the tanks.
  b.box(-0.291, 4.258, -1.225, 4.427, 0.096, 0.476, steel)
  handrail(trim, v(-2.496, 4.296, -1.421), v(1.938, 4.296, -1.421), 0.402, amber, 0.013)
  tubing(trim, 0.068, '#a55c34', [
    v(-2.317, 4.875, -0.926),
    v(-2.317, 4.875, -1.047),
    v(-1.879, 4.875, -1.047),
    v(-1.879, 4.571, -1.046),
    v(-0.345, 4.571, -1.046),
  ])
  for (const s of sides) b.box(-0.08 + s * 0.522, 0.47, 2.684, 0.05, 0.524, 0.04, deep)
  b.box(-0.08, 0.767, 2.691, 1.363, 0.449, 0.094, deep)
  plaque(b, '울산', '석유화학', -0.08, 0.767, 2.744, 1.343)
  b.root.add(fittings(trim))
}
