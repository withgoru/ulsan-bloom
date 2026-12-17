import { DoubleSide, Group, MeshBasicMaterial } from 'three'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { random } from '../world.ts'
import { cable, drum, rail } from './craft.ts'
import { plaque } from './site.ts'

const chalk = '#fcf9ee',
  steel = '#889da1',
  deep = '#193d50',
  teal = '#04a297',
  sky = '#5cbee4',
  ice = '#99fff5'
export function dataHall(b: Structure) {
  const rand = random(1608)
  drum(b, 0, 0, 0, 4.62, 0.21, '#84999c', 52)
  b.box(0, 1.97, 0, 6.85, 3.43, 4.21, deep)
  for (let i = 0; i < 10; i++) {
    const x = i * 0.65 - 2.89
    b.box(x, 2.12, 2.18, 0.618, 3.1, 0.18, '#205263')
    for (let j = 0; j < 14; j++) {
      b.box(x, 0.76 + j * 0.205, 2.3, 0.54, 0.169, 0.15, '#132e46')
      for (const k of [-1, 1])
        b.box(x + k * 0.173, 0.76 + j * 0.205, 2.39, 0.092, 0.056, 0.022, rand() > 0.4 ? ice : sky)
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++)
      b.box(s * 3.46, 2.36, -2.02 + i * 0.27, 0.34, 3.69, 0.106, i % 3 ? steel : sky)
    b.box(0, 4.02, s * 2.26, 7.41, 0.52, 0.44, chalk)
    b.box(0, 0.52, s * 2.28, 7.41, 0.24, 0.42, sky)
    b.box(s * 3.19, 2.28, 2.43, 0.32, 3.58, 0.17, chalk)
  }
  b.box(0, 4.01, 0, 7.52, 0.57, 4.63, chalk)
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const x = -2.49 + i * 1.67
      drum(b, x, 4.3, s * 1.1, 0.71, 0.44, steel)
      drum(b, x, 4.75, s * 1.1, 0.58, 0.04, deep)
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6
        b.pole(
          v(x, 4.83, s * 1.1),
          v(x + 0.49 * Math.cos(a), 4.83, s * 1.1 + 0.49 * Math.sin(a)),
          0.04,
          0.09,
          steel,
          4,
        )
      }
    }
  plaque(b, 'AI 데이터센터', 'ULSAN', 0, 3.95, 2.502, 2.81)
}

export function cells(b: Structure) {
  drum(b, 0, 0, 0, 3.82, 0.3, deep, 56)
  drum(b, 0, 0.28, 0, 3.69, 0.063, ice, 56)
  drum(b, 0, 0.32, 0, 3.64, 0.15, steel, 56)
  for (const [x, z, h] of [
    [0, -1.22, 6.72],
    [-2, -0.74, 5.29],
    [2, -0.77, 4.69],
    [-1, 1.03, 3.68],
    [1, 1.09, 2.57],
  ]) {
    drum(b, x, 0.45, z, 0.944, h - 0.4, '#2c6065')
    for (let y = 0.88; y < h - 0.41; y += 0.45)
      drum(b, x, y, z, 0.96, 0.34, y < h * 0.71 ? '#53cfae' : '#78aa9f')
    for (let j = 0; j < 8; j++) {
      const a = (tau * j) / 8
      b.box(x + 0.96 * Math.sin(a), h * 0.5 + 0.24, z + 0.96 * Math.cos(a), 0.085, h - 0.59, 0.08, steel)
    }
    drum(b, x, h - 0.34, z, 0.98, 0.41, '#c1d3d1')
    drum(b, x, h + 0.07, z, 0.84, 0.044, deep)
    drum(b, x, h + 0.1, z, 0.55, 0.18, '#d5ebdf')
    b.box(x, h + 0.31, z, 0.53, 0.044, 0.12, deep)
    b.box(x, h + 0.31, z, 0.12, 0.044, 0.53, deep)
  }
  const bolt = [
    [0.15, 3.08],
    [-0.43, 2.27],
    [-0.11, 2.27],
    [-0.28, 1.55],
    [0.42, 2.48],
    [0.02, 2.48],
  ]
  for (let i = 0; i < bolt.length; i++) {
    const a = bolt[i],
      k = bolt[(i + 1) % bolt.length]
    b.quad(v(a[0], a[1], 2.26), v(k[0], k[1], 2.26), v(0, 2.36, 2.26), v(0, 2.36, 2.26), color('#fffabe'))
  }
}

export function hydrogen(b: Structure) {
  drum(b, 0, 0, 0, 4.31, 0.23, steel, 52)
  for (const s of [-1, 1]) {
    b.box(0, 0.29, 1.24 + s * 0.63, 7.71, 0.13, 0.086, deep)
    for (const x of [-2.5, -1.81, 1.81, 2.5])
      b.pole(v(x, 0.58, 1.24 + s * 0.64), v(x, 0.58, 1.24 + s * 0.86), 0.31, 0.31, deep, 18)
    const x = s * 1.16
    b.pole(v(x, 0.22, -1.31), v(x, 3.9, -1.31), 0.085, 0.068, steel)
    b.ellipsoid(v(x, 4.57 + s * 0.45, -1.31), 1.16, 1.16, 1.16, color(s > 0 ? sky : '#3ebdb8'), 30, 18)
    for (let j = 0; j < 42; j++) {
      const at = (i: number) =>
        v(
          x + Math.sin((tau * i) / 42) * 1.49,
          4.57 + s * 0.45 + Math.cos((tau * i) / 42) * 0.95,
          -1.31 + Math.cos((tau * i) / 42) * 1.08,
        )
      b.pole(at(j), at(j + 1), 0.039, 0.039, ice, 4)
    }
  }
  b.pole(v(-1.14, 4.12, -1.31), v(1.14, 5, -1.31), 0.177, 0.177, chalk)
  b.box(0, 1.29, 1.21, 6.59, 1.61, 1.74, chalk)
  b.box(0, 1.05, 1.21, 6.67, 0.57, 1.81, teal)
  b.box(0, 1.62, 1.21, 6.71, 0.8, 1.82, deep)
  b.box(0, 2.071, 1.21, 6.69, 0.17, 1.83, '#a8dfda')
  for (let j = -4; j <= 4; j++) b.box(0.68 * j, 1.65, 2.14, 0.072, 0.84, 0.06, steel)
  for (const s of [-1, 1]) {
    b.box(s * 2.18, 1.34, 2.16, 0.67, 1.43, 0.078, deep)
    b.box(s * 2.18, 1.32, 2.217, 0.034, 1.33, 0.036, steel)
    cable(
      b,
      [
        [s * 1.04, 2.21, 1.19],
        [s * 0.33, 2.78, 1.19],
        [s * 0.78, 3.12, 1.19],
      ],
      0.039,
      steel,
    )
  }
  plaque(b, '수소전기트램', 'H₂', 0, 1.079, 2.22, 1.72)
}

export function floating(b: Structure) {
  const amber = '#f0ac21'
  const base = (i: number, y: number) => v(3.41 * Math.sin((tau * i) / 3), y, 3.41 * Math.cos((tau * i) / 3))
  for (let i = 0; i < 3; i++) {
    const pt = base(i, -0.9)
    drum(b, pt.x, -1.12, pt.z, 1.15, 2.48, amber)
    drum(b, pt.x, 1.33, pt.z, 1.18, 0.207, chalk)
    rail(b, pt.x, 1.54, pt.z, 1.12, 0.45, amber)
    for (const y of [0.25, 1.12]) {
      b.pole(base(i, y), base(i + 1, y), 0.166, 0.166, amber)
      b.pole(base(i, y), v(0, y, 0), 0.25, 0.25, amber)
    }
    b.pole(base(i, 0.24), base(i + 1, 1.1), 0.076, 0.076, amber)
  }
  drum(b, 0, -0.55, 0, 1.13, 3.48, amber, 26, 0.82)
  drum(b, 0, 2.88, 0, 0.82, 12.71, chalk, 26, 0.368)
  b.box(0, 15.67, -0.54, 1.19, 1.22, 2.76, '#eeeae0')
  const blades = new Batch()
  blades.ellipsoid(v(0, 0, 0), 0.813, 0.816, 0.933, color('#fdf7e8'), 22, 11)
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3
    const point = (r: number, s: number) =>
      v(r * Math.sin(a) + s * Math.cos(a), r * Math.cos(a) - s * Math.sin(a), 0.16 - r * 0.04)
    blades.pole(point(0.4, 0), point(2, 0), 0.27, 0.32, chalk, 10)
    const profile = [
      [1, -0.25, 0.26],
      [2.35, -0.23, 0.71],
      [6.42, 0.04, 0.6],
      [8.07, 0.15, 0.52],
      [9.21, 0.37, 0.46],
    ]
    for (let k = 0; k < 4; k++) {
      const [r, x, w] = profile[k],
        [t, f, g] = profile[k + 1]
      blades.quad(
        point(r, x),
        point(r, w),
        point(t, g),
        point(t, f),
        color(k === 3 ? '#f67548' : '#e4ebef'),
        color(k === 3 ? '#e75535' : chalk),
      )
    }
  }
  const rotor = new Group()
  rotor.add(blades.build(new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })))
  rotor.position.set(0, 15.68, 1.1)
  b.root.add(rotor)
  return rotor
}
