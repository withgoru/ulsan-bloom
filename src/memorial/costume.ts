import { Group } from 'three'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { cable } from './craft.ts'
import { black, gold, jade, lacquer, pearl, scarlet } from './mask.ts'
import type { Silk } from './plan.ts'

const cloth: Record<Silk, string> = {
  yellow: '#fab12b',
  white: '#f5eee0',
  blue: '#216ddb',
  red: '#de3231',
  black: '#242338',
}
export const order: Silk[] = ['blue', 'red', 'yellow', 'black', 'white']

// Embroidered blossoms sit nearly flush with the fabric. A shaded, split
// petal reads as two threads even when the dancer raises the cuff.
function rosette(b: Batch, x: number, y: number, z: number, r: number, tone: string) {
  const front = z > 0 ? 1 : -1
  const axis = (angle: number, len: number, lift: number) =>
    v(x + r * len * Math.sin(angle), y + r * len * Math.cos(angle), z + front * r * lift)
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10
    const root = axis(a, 0.21, 0.06),
      tip = axis(a, 1, 0.07)
    const l = axis(a - 0.27, 0.72, 0.05),
      h = axis(a + 0.27, 0.72, 0.05)
    const spine = axis(a, 0.68, 0.156)
    b.quad(root, l, axis(a - 0.17, 0.91, 0.06), spine, color(tone, 0.42), color(tone, 1.15))
    b.quad(root, h, axis(a + 0.17, 0.91, 0.06), spine, color(tone, 0.58), color(pearl, 0.92))
    b.quad(
      spine,
      axis(a - 0.17, 0.91, 0.06),
      tip,
      axis(a + 0.17, 0.91, 0.06),
      color(tone, 0.81),
      color(tone, 0.6),
    )
  }
  b.ellipsoid(axis(0, 0, 0.11), 0.29 * r, 0.29 * r, 0.09 * r, color('#87282c'), 10, 4)
  b.ellipsoid(axis(0, 0, 0.18), 0.149 * r, 0.149 * r, 0.052 * r, color(pearl), 9, 3)
}

// Pleats use a many-sided cross section so the pattern and the folds stay
// aligned as the dancer bends, advances and turns.
function dress(b: Batch, rows: [number, number, number, string][], pleats: number) {
  for (let i = 1; i < rows.length; i++) {
    const tone = rows[i - 1][3]
    b.rings(1, 64, (j, a) => {
      const [y, x, z] = rows[i - 1 + j]
      const fold = Math.cos(16 * a + 0.32 * y)
      const r = 1 + pleats * fold
      const amount =
        0.82 + 0.2 * Math.cos(a + 0.45) + pleats * (fold * 1.7 + 2.8 * Math.sin(16 * a + 0.32 * y))
      return [v(Math.sin(a) * x * r, y, Math.cos(a) * z * r), color(tone, amount * (0.94 + j * 0.06))]
    })
  }
}
export function skirt(silk: Silk) {
  const b = new Batch(),
    tone = cloth[silk]
  const lining = silk === 'yellow' ? '#253266' : silk === 'blue' || silk === 'black' ? scarlet : black
  dress(
    b,
    [
      [0.1, 0.293, 0.235, gold],
      [0.134, 0.292, 0.231, lining],
      [0.28, 0.282, 0.22, gold],
      [0.31, 0.282, 0.221, tone],
      [0.82, 0.207, 0.15, tone],
      [1.03, 0.166, 0.128, tone],
    ],
    0.085,
  )
  for (const s of [-1, 1]) {
    const pt = (a: number, r: number, y: number) =>
      v(s * r * (0.175 + 0.17 * (1 - y)) * Math.sin(a), y, (0.14 + 0.136 * (1 - y)) * Math.cos(a))
    for (let j = 0; j < 8; j++) {
      const a = j * 0.084
      b.quad(
        pt(a, 1, 0.34),
        pt(a + 0.084, 1, 0.34),
        pt(a + 0.084, 1, 0.99),
        pt(a, 1, 0.99),
        color(j === 7 ? gold : tone, 0.84),
        color(j === 7 ? gold : tone),
      )
    }
    b.pole(v(s * 0.008, 0.33, 0.24), v(s * 0.008, 1, 0.147), 0.008, 0.008, gold)
    for (let j = 0; j < 4; j++) {
      const y = 0.384 + 0.13 * j
      rosette(b, s * (0.115 - 0.011 * j), y, 0.262 - 0.134 * (y - 0.34), 0.028, j % 2 ? gold : jade)
    }
    const end = v(s * 0.21, 0.43, 0.192)
    const a = v(s * 0.107, 0.988, 0.141)
    b.quad(
      a,
      a.clone().add(v(0.047, 0, 0)),
      end.clone().add(v(0.064, 0, 0)),
      end,
      color(jade),
      color('#2b927a'),
    )
    b.pole(a, end, 0.006, 0.006, gold)
  }
  return b.build(lacquer)
}

export function coat(silk: Silk) {
  const b = new Batch(),
    tone = cloth[silk]
  dress(
    b,
    [
      [-0.065, 0.207, 0.17, gold],
      [-0.035, 0.2, 0.173, '#991932'],
      [0.058, 0.207, 0.168, gold],
      [0.078, 0.201, 0.161, tone],
      [0.31, 0.23, 0.174, tone],
      [0.43, 0.27, 0.156, tone],
      [0.505, 0.14, 0.108, black],
      [0.55, 0.122, 0.098, black],
      [0.663, 0.103, 0.091, black],
    ],
    0.033,
  )
  for (const s of [-1, 1]) {
    const shoulder = v(s * 0.236, 0.451, 0.117),
      waist = v(s * 0.128, 0.074, 0.164)
    const outside = v(s * 0.076, 0.015, 0)
    b.quad(
      shoulder,
      shoulder.clone().add(outside),
      waist.clone().add(outside),
      waist,
      color(jade),
      color('#185546'),
    )
    b.pole(shoulder, waist, 0.009, 0.009, gold)
    const a = v(s * 0.087, 0.513, 0.101),
      k = v(-s * 0.094, 0.165, 0.17)
    b.pole(a, k, 0.032, 0.023, pearl, 8)
    b.pole(a.add(v(s * 0.027, 0, 0.015)), k.add(v(s * 0.027, 0, 0.015)), 0.029, 0.025, scarlet)
    for (let j = 0; j < 5; j++) rosette(b, s * (0.173 - 0.013 * j), 0.372 - j * 0.07, 0.163, 0.021, gold)
  }
  b.ellipsoid(v(0, 0.009, 0.178), 0.06, 0.045, 0.023, color(gold), 14, 6)
  b.ellipsoid(v(0, 0.009, 0.195), 0.022, 0.022, 0.012, color(jade))
  rosette(b, 0, 0.181, 0.192, 0.058, jade)
  // The hem and sleeves can be seen from above during the formation change.
  for (let i = -1; i <= 1; i++) rosette(b, 0.105 * i, 0.221, -0.178, 0.05, gold)
  return b.build(lacquer)
}
export function sleeve(silk: Silk, s: number, lower: boolean) {
  const b = new Batch(),
    tone = cloth[silk]
  const sections = lower
    ? ([
        [-0.062, 0.11, 0.11, tone],
        [0.076, 0.14, 0.136, tone],
        [0.19, 0.181, 0.16, gold],
        [0.212, 0.186, 0.165, jade],
        [0.251, 0.19, 0.16, gold],
        [0.268, 0.191, 0.164, scarlet],
        [0.315, 0.19, 0.166, pearl],
        [0.329, 0.171, 0.147, black],
        [0.332, 0.03, 0.023, pearl],
      ] as const)
    : ([
        [-0.087, 0.109, 0.109, tone],
        [0.044, 0.139, 0.14, tone],
        [0.281, 0.134, 0.12, tone],
        [0.374, 0.124, 0.11, tone],
      ] as const)
  for (let i = 1; i < sections.length; i++) {
    b.rings(1, 24, (j, a) => {
      const [x, r, d] = sections[i - 1 + j]
      const value = 0.85 + 0.21 * Math.cos(a) + 0.23 * Math.sin(a) + 0.135 * Math.sin(7 * a - 3 * x)
      const fold = 1 + 0.069 * Math.cos(7 * a - 3 * x)
      return [
        v(s * x, r * Math.sin(a) * fold - (lower ? x * 0.29 : 0), d * Math.cos(a) * fold),
        color(sections[i - 1][3], value),
      ]
    })
  }
  if (!lower) rosette(b, s * 0.132, 0.001, 0.143, 0.053, gold)
  else {
    b.ellipsoid(v(s * 0.35, -0.064, 0.005), 0.078, 0.065, 0.062, color('#fff9e5'))
    for (const dy of [-0.106, -0.035, 0.036]) rosette(b, s * 0.119, dy, 0.149, 0.029, gold)
  }
  return b.build(lacquer)
}
export function shoe() {
  const b = new Batch()
  b.ellipsoid(v(0, 0.062, 0.051), 0.081, 0.057, 0.156, color(pearl), 15, 6)
  b.ellipsoid(v(0, 0.166, 0), 0.094, 0.151, 0.084, color('#f2e5d3'), 12, 8)
  cable(
    b,
    [
      [-0.065, 0.065, 0.091],
      [0, 0.127, 0.078],
      [0.065, 0.062, 0.099],
    ],
    0.009,
    black,
  )
  const foot = new Group()
  foot.add(b.build(lacquer))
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
