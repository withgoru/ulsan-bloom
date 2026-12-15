import { MeshBasicMaterial, DoubleSide, type Scene } from 'three'
import { walkwayPiers } from '../places.ts'
import { type Pen } from '../canvas.ts'
import { tower, random } from '../world.ts'
import { Batch, color, tau, v } from './mesh.ts'
import { Structure } from './structure.ts'
import { shadow } from './terrain.ts'

export const terrace = { x: tower.x - 0.48, z: tower.z - 1.58, y: 11.24 }
const ivory = '#f6efda',
  sand = '#c4a87b',
  steel = '#b4c1bc',
  navy = '#214760'
const circle = (a: number, h: number, r: number) => v(Math.cos(a) * r, h, Math.sin(a) * r)

export function lookout(scene: Scene, floor: Pen) {
  const m = new Structure(),
    railing = new Batch(),
    rng = random(245)
  // Radius and height change independently at wall bands, slab edges and
  // soffits. Glazing alternates sky highlights and reflections of the bank.
  const n = 56
  function ring(low: number, high: number, r: number, R: number, paint: string, windows = false) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      const facing = 0.86 - 0.31 * Math.cos(a) + 0.11 * Math.sin(a)
      const tint = color(
        paint,
        (Math.abs(r - R) > 1 ? (r < R ? 0.51 : 0.96) : facing) * (windows ? 0.58 + rng() * 0.58 : 1),
      )
      m.quad(
        circle(a, low, r),
        circle(b, low, r),
        circle(b, high, R),
        circle(a, high, R),
        color(tint, windows ? 0.55 : 0.89),
        color(tint, windows ? 1.33 : 1),
      )
      if (windows) m.pole(circle(a, low, r), circle(a, high, R), 0.021, 0.021, steel, 5)
    }
  }
  function slab(y: number, h: number, r: number, paint: string, inner = 0) {
    ring(y, y, inner, r, paint)
    ring(y, y + h, r, r, paint)
    ring(y + h, y + h, r, inner, paint)
  }
  function balcony(y: number, r: number) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n
      if (i % 2 === 0) m.pole(circle(a, y, r), circle(a, y + 1, r), 0.027, 0.027, steel, 7)
      for (const h of [0.16, 0.81, 1])
        m.pole(circle(a, y + h, r), circle(b, y + h, r), 0.024, 0.024, steel, 6)
      railing.quad(
        circle(a, y + 0.11, r),
        circle(b, y + 0.11, r),
        circle(b, y + 0.84, r),
        circle(a, y + 0.84, r),
        color('#468388'),
        color('#a4dedb'),
      )
    }
  }

  ring(-0.52, 3.47, 1.21, 1.07, '#e3d8bc')
  ring(-0.38, 0.17, 1.27, 1.27, '#978b70')
  ring(2.88, 3.44, 1.08, 1.36, '#c0ae91')
  slab(3.4, 0.63, 2.47, ivory)
  slab(4.03, 0.05, 2.46, sand)
  ring(4.03, 5.44, 1.47, 1.52, '#4a8883', true)
  balcony(4.08, 2.36)
  slab(5.35, 0.65, 2.12, ivory)
  ring(6, 6.63, 2.08, 2.08, '#548b93', true)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    m.pole(circle(a, 5.98, 2.06), circle(a, 6.66, 2.06), 0.085, 0.085, ivory, 8)
  }
  slab(6.63, 0.77, 2.16, ivory)
  ring(7.4, 8.53, 2.12, 2.31, '#287977', true)
  ring(8.53, 8.98, 2.31, 2.38, '#68b4a1', true)
  ring(8.98, 9.61, 2.38, 2.45, '#408e9a', true)
  for (const [y, r] of [
    [7.42, 2.14],
    [8.53, 2.32],
    [8.99, 2.395],
    [9.55, 2.46],
  ])
    slab(y, 0.048, r, '#abc8bc', r - 0.09)
  slab(9.61, 0.15, 2.52, '#c9d5c9')
  slab(9.76, 0.04, 2.45, '#af8059')
  balcony(9.8, 2.421)
  for (let i = 0; i < 6; i++) {
    const p = circle(((i + 0.5) * tau) / 6, 10.84, 2)
    m.box(p.x, p.y, p.z, 0.166, 2.18, 0.166, ivory)
  }
  slab(11.91, 0.16, 2.59, navy)
  slab(12.07, 0.05, 2.55, '#367596')
  // The swept vertical fin with three circular windows and a tilted coping.
  for (const s of [-1, 1]) {
    const fin = (t: number, outer: boolean) =>
      v(0.55 * s, 3.48 + t * (outer ? 8.99 : 8.15), outer ? 3.11 + 0.62 * Math.sin(t * Math.PI) : 1.69)
    for (let i = 0; i < 19; i++) {
      const t = i / 19,
        u = (i + 1) / 19
      const a = fin(t, true),
        b = fin(u, true)
      m.quad(a, fin(t, false), fin(u, false), b, color(ivory, 0.97), color(ivory, 1.02))
      if (s > 0) m.quad(a, v(-a.x, a.y, a.z), v(-b.x, b.y, b.z), b, color('#d6d0bc'), color('#eee0c2'))
      m.pole(a, b, 0.045, 0.045, navy)
    }
    m.girder([fin(1, false), fin(1, true)], v(1, 0, 0), 0.12, 0.18, '#d9a94d')
    for (const y of [6.98, 8.64, 10.3]) {
      const z = 3.06 - (y - 8.5) ** 2 * 0.036
      for (const [r, h, c] of [
        [0.181, 0.565, sand],
        [0.141, 0.58, navy],
      ] as const) {
        m.pole(v(0.55 * s, y, z), v(h * s, y, z), r, r, c, 18)
        m.ellipsoid(v(h * s, y, z), 0.012, r, r, color(c), 20, 12)
      }
    }
    // Flared metal cladding follows one side of the old intake tower.
    for (let i = 0; i < 16; i++) {
      const edge = (u: number, top: boolean) => {
        const theta = top ? 0.17 + u * 1.22 : 0.61 + u * 0.77
        const r = top ? 2.47 : 2.29
        return v(s * Math.cos(theta) * r, top ? 7.45 : 4.09, Math.sin(theta) * r)
      }
      const a = edge(i / 16, false),
        b = edge(i / 16, true)
      m.quad(
        a,
        edge((i + 1) / 16, false),
        edge((i + 1) / 16, true),
        b,
        color(sand, 0.61 + i * 0.023),
        color(sand, 1.22 - i * 0.019),
      )
      if (!i)
        m.quad(
          a,
          b,
          b.clone().add(v(-0.42 * s, -0.13, 0)),
          a.clone().add(v(-0.42 * s, 0, 0)),
          color(sand, 0.53),
        )
      m.quad(
        b,
        edge((i + 1) / 16, true),
        edge((i + 1) / 16, true).multiply(v(0.84, 1, 0.84)),
        b.clone().multiply(v(0.84, 1, 0.84)),
        color(sand),
      )
      m.pole(a, b, 0.009, 0.009, '#d8bf8d', 4)
    }
  }
  m.box(0, 11.03, 1.44, 1.06, 2.44, 1.13, ivory)
  m.box(0, 10.72, 0.862, 0.81, 1.87, 0.042, navy)

  // Elevated passage back to Namsan-ro.
  m.box(0, 3.735, 7.21, 2.08, 0.62, 10.54, ivory)
  for (const s of [-1, 1]) {
    m.box(0.98 * s, 4.95, 7.3, 0.061, 0.088, 10.33, steel)
    for (let i = 0; i < 11; i++) m.box(0.98 * s, 4.51, 2.23 + i, 0.04, 0.93, 0.04, steel)
  }
  for (const { x, z } of walkwayPiers) {
    m.box(x, 1.67, z, 0.25, 3.63, 0.31, '#d0cbb8')
    m.box(x, 3.25, z, 0.37, 0.42, 0.59, '#dad6bf')
  }
  for (let i = 0; i < 24; i++) m.box(0, 3.95 - i * 0.17, 12.65 + 0.31 * i, 2.07, 0.218, 0.33, '#c6c0ae')
  m.root.add(
    railing.build(
      new MeshBasicMaterial({
        vertexColors: true,
        side: DoubleSide,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    ),
  )
  shadow(floor, tower.x, tower.z, 6, 0.75)
  for (let j = 2; j < 13; j += 2) shadow(floor, tower.x + 0.93, tower.z + j, 2.89, 0.36)
  m.show(scene, tower)
}
