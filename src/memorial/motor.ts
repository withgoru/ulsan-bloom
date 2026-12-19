import { Batch, color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { drum } from './craft.ts'
import { assembly, fittings, pipe, sides } from './steel.ts'
import { chrome, enamel, hub, light, rubber, seal, shade, skinMesh } from './pony/finish.ts'
import { cabin, interior, belt } from './pony/cabin.ts'
import { ends } from './pony/ends.ts'

// A small four-door fastback, recalling the first cars exported from Ulsan.
// The front points along +x. The sheet metal stops at each wheel opening.
const width = 1.272
const axles = [-1.935, 1.895]
const yHub = 0.754

function wheel(b: Structure, x: number, s: number) {
  const face = (r: number, z: number, a: number) => v(x + r * Math.sin(a), yHub + r * Math.cos(a), s * z)
  // A turned wheel with tyre shoulders, recessed rim and a dished hubcap.
  const profile: [number, number, string][] = [
    [0, 0.934, seal],
    [0.41, 0.934, seal],
    [0.47, 0.975, rubber],
    [0.475, 1.018, rubber],
    [0.468, 1.027, seal],
    [0.477, 1.035, rubber],
    [0.477, 1.084, rubber],
    [0.464, 1.093, seal],
    [0.477, 1.103, rubber],
    [0.477, 1.156, rubber],
    [0.468, 1.164, seal],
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
  b.rings(profile.length - 1, 48, (i, a) => {
    const [r, z, c] = profile[i]
    return [face(r, z, a), color(c, 0.81 + 0.29 * Math.cos(a) - 0.21 * Math.sin(a))]
  })
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    b.ellipsoid(face(0.211, 1.256, a), 0.03, 0.03, 0.01, color(seal), 6, 3)
    if (j % 3 === 0) b.ellipsoid(face(0.138, 1.267, a), 0.017, 0.017, 0.013, color(chrome), 5, 3)
  }
  for (let j = 0; j < 48; j++) {
    const a = (tau * j) / 48
    for (const [z, dz, offset] of [
      [0.977, 0.05, 0.046],
      [1.018, 0.144, -0.039],
      [1.164, 0.044, 0.046],
    ]) {
      b.quad(
        face(0.478, z, a),
        face(0.478, z + dz, a + offset),
        face(0.478, z + dz, a + offset + 0.021),
        face(0.478, z, a + 0.021),
        color(seal),
      )
    }
  }
}

function flanks(paint: Structure, b: Structure, s: number) {
  const at = (x: number, y: number, offset = 0) => v(x, y, s * (width + offset))
  const panel = (x: number, u: number, y: number, h: number) => {
    // Slightly inset rocker panel and a high shoulder crease.
    paint.quad(
      at(x, y, -0.019),
      at(u, h, -0.019),
      at(u, belt(u) - 0.17),
      at(x, belt(x) - 0.17),
      color(shade),
      color(enamel),
    )
    paint.quad(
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
    panel(from, cx - 0.565, cx < 0 ? 0.693 : 0.614, cx < 0 ? 0.666 : 0.614)
    const lip = (i: number, w: number) => {
      const a = (i / 18 - 0.5) * Math.PI
      return at(cx + (0.551 + w) * Math.sin(a), yHub + (0.551 + w) * Math.cos(a), w > 0 ? -0.012 : 0.007)
    }
    for (let i = 0; i < 18; i++) {
      const a = lip(i, 0),
        c = lip(i + 1, 0)
      panel(a.x, c.x, a.y, c.y)
      paint.quad(lip(i, 0.041), lip(i + 1, 0.041), c, a, color(light), color(enamel))
      paint.quad(a, c, v(c.x, c.y, s * 0.917), v(a.x, a.y, s * 0.917), color(shade), color(seal))
      paint.quad(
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
      const low = cx * sign < 0 ? 0.614 : cx > 0 ? 0.745 : 0.666
      paint.quad(at(x, low, -0.019), at(p.x, low, -0.019), p, at(x, yHub), color(shade), color(enamel))
      paint.quad(at(x, yHub), p, at(p.x, belt(p.x), -0.046), at(x, belt(x), -0.046), color(enamel))
    }
    from = cx + 0.565
    wheel(b, cx, s)
  }
  // Tuck the lower front corners in toward the valance.
  const edge = at(2.76, 0.824, -0.116)
  const fold = at(2.76, 1.094, -0.011)
  const start = at(from, 0.824, -0.106)
  const seam = at(from, 1.094, -0.015)
  paint.quad(start, edge, fold, seam, color(shade), color(enamel))
  paint.quad(start, seam, at(from, 0.745, -0.019), start, color(shade), color(enamel))
  panel(from, 2.76, 1.094, 1.094)
  // Chrome belt, handles and door shut lines follow the taper of the body.
  pipe(
    b,
    0.009,
    light,
    at(-3.15, belt(-3.15) - 0.168),
    at(1.486, belt(1.486) - 0.168),
    at(3.15, belt(3.15) - 0.168),
  )

  for (const x of [-0.412, 1.262]) {
    pipe(b, 0.009, shade, at(x, 0.641, -0.015), at(x, belt(x) - 0.17, 0.005), at(x, belt(x), -0.043))
  }
  pipe(
    b,
    0.008,
    shade,
    at(-1.719, belt(-1.719), -0.052),
    at(-1.687, belt(-1.687) - 0.17, 0.002),
    at(-1.635, 1.442, -0.004),
    at(-1.566, 1.226, 0.003),
  )
  for (const x of [-1.439, -0.189]) {
    const y = belt(x) - 0.277
    b.box(x, y, s * 1.27, 0.245, 0.093, 0.027, shade)
    b.box(x, y + 0.018, s * 1.292, 0.25, 0.038, 0.056, chrome)
    b.ellipsoid(at(x - 0.092, y - 0.062, 0.016), 0.023, 0.023, 0.014, color(hub), 6, 3)
  }
  b.box(-0.018, 0.609, s * 1.232, 2.743, 0.055, 0.059, seal)
  b.box(-0.018, 0.654, s * 1.257, 2.746, 0.021, 0.029, chrome)
  b.box(2.85, 1.396, s * 1.264, 0.193, 0.093, 0.021, seal)
  b.box(2.85, 1.396, s * 1.277, 0.161, 0.061, 0.02, '#ffab21')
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
  const car = new Structure()
  const paint = new Structure()
  car.box(0, 0.906, 0, 5.735, 0.215, 2.014, seal)
  car.box(0, 1.103, 0, 3.076, 0.754, 2.343, seal)
  const glass = new Batch()
  const seats = new Structure()
  for (const s of sides) flanks(paint, car, s)
  cabin(paint, car, glass)
  interior(seats)
  car.root.add(skinMesh(glass, true), fittings(seats))
  ends(paint, car)
  car.root.add(skinMesh(paint))
  b.root.add(assembly(car, 'pony'))
}
