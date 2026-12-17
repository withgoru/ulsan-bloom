import { color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { cable, drum, rail } from './craft.ts'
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
  drum(b, 0, 0.34, 0, 3.6, 0.02, '#63bfc0', 66)
  for (let j = 0; j < 6; j++) {
    const r = 4.1 + j * 0.44,
      h = 0.44 + j * 0.25
    for (let i = 0; i < 62; i++) {
      if (i % 16 === 15) continue
      const at = (n: number, rad: number, y: number) => {
        const a = (n / 62 - 0.5) * 3.41
        return v(rad * Math.sin(a), y, -rad * Math.cos(a))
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
      if (i % 16 === 0)
        b.quad(at(i, r, 0.25), at(i, r + 0.44, 0.25), at(i, r + 0.44, h), at(i, r, h), color('#bcb7af'))
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    const jet = (t: number) =>
      v(
        Math.sin(a) * (2.66 - t * 2.3),
        0.38 + Math.sin(t * Math.PI) * (0.85 + (i % 4) * 0.28),
        Math.cos(a) * (2.66 - t * 2.3),
      )
    for (let j = 0; j < 13; j++)
      b.pole(jet(j / 13), jet((j + 1) / 13), 0.029, 0.022, i % 2 ? '#c9f2ed' : '#e3fff4', 4)
  }
  drum(b, 0, 0.35, 0, 0.37, 2.19, '#c9f2ed', 12, 0.028)
  for (let k = 0; k < 3; k++) {
    const y = 1.3 + 0.43 * k
    b.ellipsoid(v(0, y, 0), 0.58 - k * 0.15, 0.14, 0.58 - k * 0.15, color('#92e2de'), 19, 4)
  }
}

export function shipyard(b: Structure) {
  drum(b, 0, 0, 0, 5.12, 0.18, '#64767a', 52)
  drum(b, 0, 0.18, 0, 4.81, 0.03, '#478b91', 52)
  // A block-assembly gantry straddles the hull. Each leg splays out
  // towards two sets of rails, leaving a clear opening over the ship.
  for (const side of [-1, 1]) {
    const x = side * 3.82
    b.box(x, 0.3, -0.96, 0.69, 0.21, 4.23, '#42535e')
    for (const s of [-1, 1]) {
      const z = -0.98 + s * 1.69
      b.box(x, 0.59, z, 1.02, 0.46, 0.89, red)
      const a = v(x, 0.69, z),
        c = v(side * 3.47, 6.22, -0.98 + s * 0.34)
      b.girder([a, c], v(1, 0, 0), 0.47, 0.38, red)
      for (let j = 0; j < 5; j++) {
        const u = a.clone().lerp(c, j * 0.2),
          w = a.clone().lerp(c, (j + 1) * 0.2)
        b.pole(u.clone().add(v(-0.23, 0, 0)), w.clone().add(v(-0.23, 0, 0)), 0.037, 0.037, amber)
      }
    }
    for (const y of [1.55, 3.1, 4.82])
      b.box(side * (3.85 - y * 0.06), y, -0.98, 0.43, 0.15, 3.6 - y * 0.41, red)
  }
  b.box(0, 6.17, -1, 9.08, 0.83, 1.14, red)
  b.box(0, 6.65, -1, 9.35, 0.11, 1.28, amber)
  for (let i = -14; i <= 14; i++) {
    b.box(i * 0.31, 6.17, -0.42, 0.042, 0.84, 0.063, '#f55a3f')
    b.box(i * 0.31, 6.86, -0.47, 0.023, 0.43, 0.023, amber)
  }
  b.box(0, 7.05, -0.47, 9.16, 0.042, 0.042, amber)
  b.box(-0.9, 5.72, -0.84, 1.54, 0.32, 1.19, steel)
  b.box(-2.65, 5.55, -0.49, 0.76, 0.81, 0.74, chalk)
  b.box(-2.65, 5.62, -0.102, 0.68, 0.39, 0.02, deep)
  for (const x of [-1.29, -0.63]) b.box(x, 4.62, -0.37, 0.034, 2.24, 0.037, deep)
  b.box(-0.96, 3.6, -0.37, 1.07, 0.19, 0.42, amber)
  const stations = [
    [-4, 0.41],
    [-3.6, 0.85],
    [-1.8, 0.95],
    [1.7, 0.95],
    [2.89, 0.67],
    [3.54, 0.43],
    [4.35, 0.014],
  ]
  for (let j = 1; j < stations.length; j++) {
    const hull = (i: number, y: number, s: number) => {
      const [x, w] = stations[i]
      return v(
        x + (i > 3 ? 0.36 : -0.08) * (y - 1),
        y + 0.075 * Math.max(i - 4, 0),
        1.07 + w * s * (0.67 + 0.23 * y),
      )
    }
    for (const s of [-1, 1]) {
      for (const [y, h, tone] of [
        [0.2, 0.43, '#ad321f'],
        [0.43, 1.21, deep],
        [1.21, 1.28, chalk],
      ] as const)
        b.quad(
          hull(j - 1, y, s),
          hull(j, y, s),
          hull(j, h, s),
          hull(j - 1, h, s),
          color(tone, 0.72),
          color(tone),
        )
      b.pole(hull(j - 1, 1.47, s), hull(j, 1.47, s), 0.022, 0.022, chalk)
      b.pole(hull(j, 1.25, s), hull(j, 1.47, s), 0.019, 0.019, chalk)
    }
    b.quad(hull(j - 1, 1.28, -1), hull(j, 1.28, -1), hull(j, 1.28, 1), hull(j - 1, 1.28, 1), color('#98836a'))
  }
  b.box(-2.85, 1.93, 1, 1.25, 1.36, 1.58, chalk)
  b.box(-2.82, 2.56, 1, 1.41, 0.31, 1.79, deep)
  b.box(-2.81, 2.75, 1, 1.51, 0.12, 1.91, chalk)
  for (let i = 0; i < 5; i++) b.box(-3.39 + 0.28 * i, 2.55, 1.9, 0.034, 0.36, 0.038, chalk)
  b.box(-3.16, 3.08, 1, 0.44, 0.67, 0.49, red)
  b.box(-2.5, 3.24, 1, 0.045, 1.04, 0.051, steel)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < (i === 4 ? 1 : 2); j++) {
      const x = -1.72 + i * 0.93,
        y = 1.57 + j * 0.57
      b.box(x, y, 1, 0.896, 0.54, 1.38, [red, amber, '#29616b', chalk, '#5c8996'][(i + j) % 5])
      for (let k = 0; k < 5; k++) b.box(x + k * 0.153 - 0.31, y, 1.7, 0.023, 0.49, 0.032, '#567179')
    }
}

export function sedan(b: Structure) {
  drum(b, 0, 0, 0, 3.89, 0.22, '#85745d', 56)
  drum(b, 0, 0.22, 0, 3.73, 0.075, '#d1c1a6', 56)
  const paint = '#ebaa41',
    trim = '#e3dcbc',
    rubber = '#252c33',
    glass = '#344f5b'
  b.ellipsoid(v(0, 0.304, 0), 3.52, 0.035, 1.68, color('#685c48'), 32, 6)
  b.box(0, 0.93, 0, 6.45, 0.63, 2.39, paint)
  b.box(0, 1.31, 0, 6.47, 0.27, 2.38, paint)
  b.box(-0.04, 0.67, 0, 6.21, 0.17, 2.34, rubber)
  const roof = [
    [-2.63, 1.44, 1.14],
    [-1.34, 2.32, 0.99],
    [0.77, 2.33, 0.98],
    [1.87, 1.44, 1.14],
  ]
  const corner = (i: number, s: number) => v(roof[i][0], roof[i][1], s * roof[i][2])
  for (let i = 0; i < 3; i++) {
    b.quad(
      corner(i, -1),
      corner(i, 1),
      corner(i + 1, 1),
      corner(i + 1, -1),
      color(i === 1 ? paint : glass),
      color(i === 1 ? paint : '#6c8f99'),
    )
    for (const s of [-1, 1]) b.pole(corner(i, s), corner(i + 1, s), 0.073, 0.073, paint)
  }
  for (const s of [-1, 1]) {
    const z = s * 1.203
    b.quad(corner(0, s), corner(1, s), corner(2, s), corner(3, s), color(glass), color('#4d7084'))
    b.box(-0.24, 1.42, s * 1.188, 4.64, 0.048, 0.043, trim)
    for (const x of [-1.47, -0.48]) b.pole(v(x, 1.405, 1.15 * s), v(x, 2.32, 0.99 * s), 0.055, 0.055, rubber)
    for (const x of [-1.64, -0.47, 1.45]) b.box(x, 1.045, z, 0.021, 0.725, 0.03, '#a67834')
    for (const x of [-1.28, -0.09]) b.box(x, 1.24, z, 0.31, 0.049, 0.066, trim)
    b.box(0, 0.93, z, 6.37, 0.05, 0.044, rubber)
    b.box(1.17, 1.61, s * 1.36, 0.24, 0.14, 0.36, paint)
    b.box(s * 3.21, 0.69, 0, 0.25, 0.22, 2.57, trim)
    for (const x of [-2.01, 2.06]) {
      const y = 0.823
      b.pole(v(x, y, s * 1.02), v(x, y, s * 1.32), 0.536, 0.538, rubber, 36)
      for (const [r, t, k] of [
        [0.54, rubber, 1.32],
        [0.345, trim, 1.34],
        [0.278, '#56616a', 1.35],
        [0.16, trim, 1.37],
      ] as const) {
        b.ellipsoid(v(x, y, s * k), r, r, 0.031, color(t), 27, 14)
      }
      for (let i = 0; i < 10; i++)
        b.pole(
          v(x, y, s * 1.39),
          v(x + 0.29 * Math.sin((tau * i) / 10), y + 0.29 * Math.cos((tau * i) / 10), s * 1.39),
          0.025,
          0.017,
          trim,
        )
    }
    b.box(3.25, 1.15, s * 0.884, 0.09, 0.31, 0.51, '#fffae1')
    b.box(-3.25, 1.15, s * 0.811, 0.09, 0.28, 0.64, '#b53522')
  }
  b.box(3.25, 1.12, 0, 0.062, 0.45, 1.19, rubber)
  for (let i = 0; i < 6; i++) b.box(3.291, 0.943 + i * 0.07, 0, 0.028, 0.022, 1.18, trim)
  b.box(3.322, 0.77, 0, 0.031, 0.18, 0.5, '#175445')
}

export function refinery(b: Structure) {
  drum(b, 0, 0, 0, 4.37, 0.18, '#877e70', 56)
  for (const [i, [x, z, h, r]] of [
    [-2.32, -0.4, 5.81, 0.62],
    [-0.23, -1.32, 8.37, 0.73],
    [2.11, -1.7, 4.74, 0.55],
    [1.44, 0.2, 6.49, 0.38],
  ].entries()) {
    drum(b, x, 0.1, z, r + 0.11, 0.46, deep)
    drum(b, x, 0.5, z, r, h - 0.5, '#aab9b9')
    b.ellipsoid(v(x, h, z), r, 0.44, r, color('#e0e3d9'), 19, 6)
    for (let y = 1.15; y < h; y += 1.55) {
      drum(b, x, y, z, r + 0.23, 0.093, steel)
      rail(b, x, y + 0.07, z, r + 0.21, 0.39, amber, 13)
    }
    for (let y = 0.69; y < h + 0.24; y += 0.23) b.box(x, y, z + r + 0.25, 0.31, 0.021, 0.022, steel)
    for (const side of [-1, 1]) b.box(x + side * 0.15, h / 2, z + r + 0.24, 0.034, h, 0.039, amber)
    cable(
      b,
      [
        [x, h + 0.27, z],
        [x, h + 1, z],
        [x - 0.9, h + 1, z],
        [x - 0.9, 1.47, z],
        [x - 0.9, 1.47, 1.28 + i * 0.24],
      ],
      0.097,
      '#d6d5bd',
    )
  }
  for (let i = 0; i < 4; i++) {
    const z = 1.28 + i * 0.24
    cable(
      b,
      [
        [-3.49, 0.24, z],
        [-3.49, 1.47, z],
        [2.79, 1.47, z],
        [2.79, 0.22, z],
      ],
      0.108,
      i % 2 ? red : amber,
    )
  }
  for (const x of [-1.78, 1.44]) {
    drum(b, x, 0, 2.59, 0.84, 1.28, '#d8d6c8')
    drum(b, x, 0.84, 2.59, 0.855, 0.12, '#367483')
    rail(b, x, 1.33, 2.59, 0.77, 0.29, steel)
  }
  b.box(-0.16, 0.83, 2.38, 1.47, 0.49, 0.09, deep)
  plaque(b, '울산', '석유화학', -0.16, 0.83, 2.431, 1.45)
}
