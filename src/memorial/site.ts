import type { Scene } from 'three'
import { sheet } from '../canvas.ts'
import { color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { p, random } from '../world.ts'
import { bank, crossings, hill, island, railEdge, shore, stream, tower } from './plan.ts'

const paper = '#f4efdf'
const steel = '#435e60'
const bronze = '#a5673c'
export function plaque(
  body: Structure,
  title: string,
  note: string,
  x: number,
  y: number,
  z: number,
  w: number,
  yaw = 0,
) {
  const c = sheet(768, 244)
  c.fillStyle = '#183f3d'
  c.fillRect(0, 0, 768, 244)
  c.strokeStyle = '#d4b475'
  c.lineWidth = 4
  c.strokeRect(11, 11, 746, 222)
  c.fillStyle = '#f9d89c'
  c.textAlign = 'center'
  c.font = '600 37px GardenSans, sans-serif'
  c.fillText(note, 384, 78, 698)
  c.fillStyle = '#fffbea'
  c.font = '700 76px GardenSans, sans-serif'
  c.fillText(title, 384, 180, 691)
  body.panel(c.canvas, x, y, z, w, (w * 244) / 768, yaw)
}

function lookout(scene: Scene) {
  const b = new Structure()
  const h = hill(tower.x, tower.z)
  const at = (a: number, r: number, y: number) => v(r * Math.sin(a), y, r * Math.cos(a))
  b.pole(v(0, -2, 0), v(0, 5, 0), 0.83, 0.46, paper, 23)
  for (let i = 0; i < 44; i++) {
    const a = (tau * i) / 44,
      next = (tau * (i + 1)) / 44
    for (const [y, r, tone] of [
      [0, 2.87, '#9f7959'],
      [4.95, 2.94, '#f4ead8'],
      [5.22, 2.95, '#eee1d2'],
      [7.08, 2.8, '#ffffee'],
    ] as const) {
      b.quad(
        at(a, r, y - 0.18),
        at(next, r, y - 0.18),
        at(next, r, y),
        at(a, r, y),
        color(tone, 0.6),
        color(tone),
      )
      b.quad(at(a, r, y), at(next, r, y), at(next, 0, y), at(a, 0, y), color(tone))
    }
    b.quad(
      at(a, 2.15, 5.18),
      at(next, 2.15, 5.18),
      at(next, 2.15, 6.93),
      at(a, 2.15, 6.93),
      color('#274854'),
      color('#6e98a2'),
    )
    b.pole(at(a, 2.16, 5.18), at(a, 2.16, 7.02), 0.04, 0.04, steel, 4)
    b.pole(at(a, 2.92, 5.21), at(a, 2.92, 6.05), 0.024, 0.024, paper, 4)
    b.pole(at(a, 2.92, 6.05), at(next, 2.92, 6.05), 0.05, 0.05, bronze, 4)
    if (i % 4 === 0) b.pole(at(a, 1.01, 0), at(a + 0.4, 2.42, 4.88), 0.078, 0.13, paper)
  }
  b.show(scene, tower, 0, 0)
  b.root.position.y = h
}

function waterCrossings(scene: Scene) {
  const b = new Structure()
  for (const z of crossings) {
    const x = stream(z),
      d = bank(z) + 1.87
    b.box(x, -0.12, z, 2 * d, 0.37, 3.9, steel)
    const n = Math.ceil(d * 8)
    for (let j = 0; j < n; j++)
      b.box(
        x - d + (2 * d * (j + 0.5)) / n,
        0.079,
        z,
        (2 * d) / n - 0.014,
        0.04,
        3.82,
        j % 2 ? '#b68a60' : '#c09569',
      )
    for (const s of [-1, 1]) {
      const edge = z + s * 1.945
      for (let j = 0; j <= 10; j++) {
        const u = x - d + (2 * d * j) / 10
        b.box(u, 0.48, edge, 0.07, 1.09, 0.08, paper)
      }
      for (const y of [0.33, 0.57, 0.79, 1]) b.box(x, y, edge, 2 * d, 0.045, 0.045, steel)
      b.box(x, 1.06, edge, 2 * d + 0.24, 0.1, 0.16, bronze)
    }
  }
  b.show(scene, p(0, 0), 0, 0)
}

function waterfront(scene: Scene) {
  const b = new Structure()
  for (let i = -9; i < 116; i++) {
    const z = shore(i) - 1.32
    b.box(i, 0.052, z, 1.008, 0.1, 2.41, '#b18e73')
    b.box(i, 0.28, z + 1.25, 1.07, 0.32, 0.28, steel)
    b.box(i, 0.84, z + 1.25, 1.06, 0.075, 0.084, bronze)
    if (i % 2 === 0) b.box(i, 0.6, z + 1.25, 0.082, 0.52, 0.08, steel)
  }
  // The road stays at the edge of the water, with an open channel beneath.
  for (let i = 0; i < 29; i++) {
    const x = -13 + i * 5
    const z = 86.8 + 0.03 * (x - 55)
    b.box(x, 0.15, z, 5.03, 0.65, 3.25, '#676966')
    b.box(x, 0.48, z, 5.02, 0.035, 0.041, '#e7c471')
    b.box(x, 0.5, z + 1.49, 5.02, 0.21, 0.2, '#afaaa1')
    b.box(x, 0.5, z - 1.49, 5.02, 0.21, 0.2, '#afaaa1')
    b.box(x, -0.59, z, 0.94, 1.26, 1.9, '#7c7a6d')
    if (i % 3 === 0) {
      b.pole(v(x, 0.56, z + 1.5), v(x, 3.17, z + 1.5), 0.055, 0.034, steel)
      b.pole(v(x, 3.17, z + 1.5), v(x, 3.41, z + 0.62), 0.034, 0.049, steel)
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = 10 + i * 2.55
    b.box(x, 0.02, 91, 0.95, 0.35, 7.1, bronze)
  }
  b.box(15.2, 0.024, 94.6, 13.9, 0.41, 1.67, '#ae7350')
  b.show(scene, p(0, 0), 0, 0)
}

export function isle(scene: Scene) {
  const b = new Structure()
  const rand = random(311)
  b.ellipsoid(v(0, -1.8, 0), 12.3, 2.25, 9.7, color('#576241'), 56, 12)
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96,
      r = 10.2 + rand()
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r * 0.78
    const s = 0.71 + 0.87 * rand()
    b.ellipsoid(v(x, -0.47, z), s, s * 0.69, s * 0.82, color('#605f53', 0.66 + rand() * 0.58), 6, 4)
    if (Math.cos(a) < 0.55) {
      b.ellipsoid(v(x * 0.9, 0.34, z * 0.9), s * 1.27, s, s, color('#4b6b42', 0.75 + rand() * 0.39))
      if (i % 3 === 0) {
        const h = 2.4 + rand() * 2
        b.pole(v(x, 0, z), v(x - 0.28, h, z), 0.13, 0.077, '#71492e')
        for (let j = 0; j < 5; j++)
          b.ellipsoid(
            v(x + Math.sin(j * 2.4), h - j * 0.21, z + Math.cos(j * 2.4)),
            1.65,
            0.56,
            1.19,
            color('#486040', 0.72 + rand() * 0.46),
          )
      }
    }
  }
  b.pole(v(0, 0.39, 0), v(0, 0.57, 0), 7.36, 7.36, '#886345', 64)
  b.ellipsoid(v(0, 0.56, 0), 7.36, 0.04, 7.36, color('#b38058'), 64, 4)
  for (const x of [-6.2, 6.2])
    for (const z of [-3.1, 1.5]) {
      b.box(x, 1.87, z, 0.14, 2.66, 0.14, '#99472d')
      b.ellipsoid(v(x, 2.92, z), 0.33, 0.53, 0.33, color('#fc862d'))
      b.box(x, 3.39, z, 0.49, 0.095, 0.49, steel)
    }
  b.show(scene, island, Math.PI, 0)
}

function sidings(scene: Scene) {
  const rand = random(749)
  const b = new Structure()
  b.box(56, -0.42, -30, 210, 0.75, 61, '#677657')
  b.box(-25, -0.43, 39, 50, 0.78, 81, '#687651')
  b.box(146, -0.43, 39, 72, 0.78, 81, '#808266')
  for (const lane of [0, 3.1]) {
    const line = (dx: number, y: number) =>
      Array.from({ length: 94 }, (_, i) => v(railEdge(i) + 3.7 + lane + dx, y, i))
    b.girder(line(0, 0.012), v(1, 0, 0), 2.83, 0.06, '#9d907e')
    for (const side of [-1, 1]) b.girder(line(side * 0.69, 0.13), v(1, 0, 0), 0.083, 0.097, '#635d51')
    for (let i = 0; i < 141; i++) {
      const z = i * 0.6
      b.box(railEdge(z) + 3.7 + lane, 0.085, z, 2.34, 0.065, 0.17, '#594e44')
    }
  }
  for (let z = 1; z < 82; z += 4) {
    const x = railEdge(z) - 0.9
    b.box(x, 0.69, z, 0.072, 1.38, 0.072, steel)
    for (const h of [0.33, 0.77, 1.24])
      b.pole(v(x, h, z), v(railEdge(z + 4) - 0.9, h, z + 4), 0.027, 0.027, steel)
  }
  for (let i = 0; i < 115; i++) {
    const north = i < 51
    const x = north ? -36 + rand() * 179 : i % 2 ? -6 - rand() * 35 : 118 + rand() * 35
    const z = north ? -8 - rand() * 44 : rand() * 80
    const h = 3 + rand() ** 2 * (north ? 24 : 11)
    const w = 4 + rand() * 8
    b.box(x, h / 2, z, w, h, 6, '#d0d1c8')
    b.box(x, h + 0.09, z, w + 0.28, 0.22, 6.31, i % 5 ? '#839499' : '#406376')
    b.box(x - w * 0.21, h + 0.54, z, 2.1, 1, 1.77, '#a2ada9')
    for (let y = 1.4; y < h - 0.42; y += 1.12) {
      b.box(x, y, z + 3.01, w * 0.91, 0.54, 0.08, '#62797e')
      if (!north) b.box(x + ((x < 0 ? 1 : -1) * w) / 2, y, z, 0.05, 0.52, 5, '#71888f')
    }
    for (let k = 1; k <= 4; k++) b.box(x + w * (k / 5 - 0.5), h / 2, z + 3.1, 0.32, h, 0.28, '#c8d0c9')
  }
  b.show(scene, p(0, 0), 0, 0)
}

export function site(scene: Scene) {
  sidings(scene)
  lookout(scene)
  waterfront(scene)
  waterCrossings(scene)
  isle(scene)
  const old = new Structure()
  for (let i = 0; i < 26; i++) {
    const x = i % 2 ? 45 : 65,
      z = 73 - Math.floor(i / 2) * 3.3
    old.box(x, 0.31, z, 0.083, 0.89, 0.083, '#765038')
    old.box(x, 0.71, z, 0.087, 0.12, 0.087, '#df6833')
    if (i > 1) for (const y of [0.34, 0.58]) old.box(x, y, z + 1.65, 0.025, 0.021, 3.3, '#d4b15d')
  }
  for (const x of [49.58, 51.52]) old.box(x, 0.81, 71.18, 0.105, 1.62, 0.105, '#684931')
  old.box(50.55, 1.48, 71.21, 2.97, 0.993, 0.12, '#59432c')
  plaque(old, '삼산·여천매립장', '기억의 땅', 50.55, 1.48, 71.281, 2.87)
  old.show(scene, p(0, 0), 0, 0)
  return old.root
}
