import { color, v } from '../../scene/mesh.ts'
import type { Structure } from '../../scene/structure.ts'
import { pipe, sides } from '../steel.ts'
import { belt } from './cabin.ts'
import { Inserts } from './badges.ts'
import { brightBand, chrome, enamel, frame, hub, light, rubber, seal, shade } from './finish.ts'

// The front of the four-door Pony faces +X. In the supplied photograph the
// four lamps occupy roughly a quarter of the width on either side of the grille.
function headlights(b: Structure, trim: Inserts) {
  const y = 1.48
  b.box(3.153, y, 0, 0.067, 0.35, 2.476, seal)
  frame(b, 3.154, y, 0, 2.525, 0.39, 0.055, [
    [0, 0, seal],
    [0.047, 0.009, hub],
    [0.057, 0.014, '#ffffff'],
    [0.057, 0.024, chrome],
    [0.046, 0.031, '#33383a'],
    [0.034, 0.051, seal],
  ])
  for (const s of sides) {
    for (const d of [0.759, 1.057]) {
      const z = d * s
      // Each circular lamp sits back in its own squarish silver recess.
      frame(b, 3.188, y, z, 0.282, 0.28, 0.021, [
        [0, 0, seal],
        [0.016, 0.005, hub],
        [0.023, 0.01, '#ffffff'],
        [0.021, 0.019, chrome],
        [0.017, 0.065, '#e2e2da'],
        [0.011, 0.137, '#a3aca9'],
      ])
      const rim: [number, number, string][] = [
        [0.126, 3.213, '#747b76'],
        [0.122, 3.219, seal],
        [0.116, 3.224, '#232c2b'],
        [0.114, 3.232, '#d8e0de'],
        [0.111, 3.237, '#ffffff'],
        [0.107, 3.235, '#585e5a'],
        [0.103, 3.231, '#34403b'],
        [0.099, 3.229, '#c1c5b4'],
      ]
      b.rings(rim.length - 1, 40, (i, a) => {
        const [r, x, tint] = rim[i]
        const glint = 0.84 + 0.27 * Math.sin(a) + 0.33 * Math.cos(3 * a)
        return [v(x, y + r * Math.sin(a), z + r * Math.cos(a)), color(tint, glint)]
      })
      trim.panel('lens', 3.23, y, z, 0.207, 0.207)
    }
    b.box(3.206, y, s * 0.605, 0.039, 0.284, 0.019, '#15191a')
    b.box(3.204, y + s * 0.11, 0, 0.036, 0.012, 1.194, hub)
    pipe(b, 0.0036, chrome, v(3.223, y + s * 0.11, -0.588), v(3.223, y + s * 0.11, 0.588))
  }
  trim.panel('grille', 3.194, y, 0, 1.194, 0.218)
  b.box(3.206, y, 0, 0.029, 0.103, 0.181, seal)
  trim.panel('hd', 3.222, y, 0, 0.162, 0.085)
}

function bumper(b: Structure, trim: Inserts, front: boolean) {
  const s = front ? 1 : -1
  const y = front ? 1.208 : 0.942
  // Bright top and lower lips wrap a dark rubber strip. The black corner
  // blocks continue around the fenders and cover both ends of the pressing.
  b.box(3.208 * s, y, 0, 0.183, 0.163, 2.505, hub)
  b.box(3.286 * s, y, 0, 0.043, 0.133, 2.438, front ? rubber : chrome)
  for (const a of sides) {
    const at = (x: number, h: number, z: number) => v(x * s, y + h, z * a)
    pipe(
      b,
      0.014,
      chrome,
      at(3.096, 0.081, 1.249),
      at(3.279, 0.081, 1.247),
      at(3.304, 0.081, 1.182),
      at(3.304, 0.081, 0),
    )
    pipe(b, 0.012, '#bcc4c0', at(3.301, -0.076, 1.215), at(3.301, -0.076, 0))
    b.box(3.161 * s, y, a * 1.26, 0.268, 0.188, 0.099, seal)
    frame(b, 3.254 * s, y, a * 1.238, 0.143, 0.213, 0.031, [
      [0, 0, rubber],
      [0.053, 0.004, '#3a3d3b'],
      [0.079, 0.014, rubber],
      [0.084, 0.025, '#171b20'],
      [0.084, 0.072, seal],
    ])
    if (front) {
      const z = a * 0.993
      brightBand(b, 3.31, y + 0.011, z, 0.354, 0.126)
      trim.panel('indicator', 3.325, y + 0.011, z, 0.314, 0.091, -a)
      b.box(3.32, y + 0.006, a * 0.536, 0.038, 0.091, 0.535, '#141719')
      pipe(b, 0.006, '#505354', at(3.34, 0.048, 0.237), at(3.34, 0.048, 0.786))
    } else {
      b.box(-3.308, y, a * 0.569, 0.142, 0.235, 0.106, seal)
      b.ellipsoid(at(3.313, 0.004, 0.805), 0.012, 0.014, 0.014, color(hub), 7, 4)
    }
  }
  b.box(3.337 * s, y - 0.026, 0, 0.042, 0.231, 0.612, seal)
  b.box(3.357 * s, y - 0.026, 0, 0.019, 0.217, 0.601, chrome)
  trim.panel('plate', 3.368 * s, y - 0.026, 0, 0.581, 0.2, s)
}

function apron(paint: Structure, b: Structure) {
  // The apron folds back under the car. The air intake runs behind the plate.
  const lip = [
    [3.147, 1.696, 1.221, light],
    [3.162, 1.68, 1.236, enamel],
    [3.164, 1.551, 1.268, enamel],
    [3.157, 1.309, 1.261, enamel],
    [3.154, 1.106, 1.261, shade],
    [3.119, 1.032, 1.228, enamel],
    [3.081, 1.01, 1.197, light],
    [3.053, 0.989, 1.189, enamel],
    [2.972, 0.865, 1.088, '#d03c18'],
    [2.869, 0.824, 1.048, shade],
  ] as const
  for (let k = 1; k < lip.length; k++) {
    const at = (i: number, s: number) => v(lip[i][0], lip[i][1], lip[i][2] * s)
    paint.quad(at(k, 1), at(k, -1), at(k - 1, -1), at(k - 1, 1), color(lip[k][3]), color(lip[k - 1][3]))
    for (const s of sides) {
      const back = (i: number) => {
        const [, y] = lip[i]
        const top = belt(2.76)
        if (i === 0) return v(2.76, top, 1.221 * s)
        if (i === 1) return v(2.76, top - 0.043, 1.234 * s)
        if (i === 2) return v(2.76, top - 0.17, 1.272 * s)
        const lower = Math.max(0, (1.094 - y) / 0.27)
        return v(2.76, y, (1.261 + (y - 1.08) * 0.021 - lower * 0.105) * s)
      }
      // Round each corner into the front wing. Share its edge with the
      // apron rather than leave a square joint beside the indicator.
      const arc = (i: number, t: number) => {
        const a = at(i, s),
          c = back(i)
        return v(a.x + (c.x - a.x) * t * t, a.y + (c.y - a.y) * t, a.z + (c.z - a.z) * t * (2 - t))
      }
      for (let j = 0; j < 5; j++) {
        const u = j / 5,
          w = (j + 1) / 5
        paint.quad(arc(k, u), arc(k, w), arc(k - 1, w), arc(k - 1, u), color(lip[k][3]), color(lip[k - 1][3]))
      }
    }
  }
  paint.quad(
    v(2.76, 0.824, 1.158),
    v(2.76, 0.824, -1.158),
    v(2.869, 0.824, -1.052),
    v(2.869, 0.824, 1.052),
    color(shade),
  )
  b.quad(
    v(3.147, 1.013, -0.661),
    v(3.147, 1.013, 0.661),
    v(3.172, 1.148, 0.732),
    v(3.172, 1.148, -0.732),
    color('#282524'),
    color('#080c10'),
  )
  pipe(b, 0.007, shade, v(3.155, 1.684, -1.102), v(3.155, 1.684, 1.102))
}

function tail(paint: Structure, b: Structure, trim: Inserts) {
  paint.box(-3.094, 1.247, 0, 0.12, 1.102, 2.481, enamel)
  b.box(-3.158, 1.194, 0, 0.028, 0.346, 2.472, seal)
  b.box(-3.181, 1.188, 0, 0.028, 0.277, 1.114, '#1b1c1e')
  trim.panel('name', -3.197, 1.208, 0, 0.388, 0.061, -1)
  trim.panel('script', -3.161, 1.552, 0.985, 0.284, 0.106, -1)
  b.ellipsoid(v(-3.165, 1.532, 0), 0.022, 0.026, 0.023, color(chrome), 9, 5)
  pipe(b, 0.008, shade, v(-3.161, 1.36, -1.146), v(-3.161, 1.36, 1.146))
  for (const a of sides) {
    const z = 0.911 * a
    brightBand(b, -3.18, 1.194, z, 0.703, 0.293)
    trim.panel('rear', -3.195, 1.194, z, 0.663, 0.253, a)
    b.box(-3.082, 1.194, a * 1.267, 0.15, 0.268, 0.028, '#df6514')
  }
  pipe(b, 0.052, hub, v(-2.778, 0.624, 0.81), v(-3.29, 0.586, 0.81))
  b.ellipsoid(v(-3.292, 0.586, 0.81), 0.002, 0.045, 0.045, color(seal), 12, 4)
}

export function ends(paint: Structure, b: Structure) {
  const trim = new Inserts()
  apron(paint, b)
  headlights(b, trim)
  tail(paint, b, trim)
  bumper(b, trim, true)
  bumper(b, trim, false)
  b.root.add(trim.build())
}
