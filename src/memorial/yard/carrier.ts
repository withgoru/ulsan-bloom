import { color, tau, v } from '../../scene/mesh.ts'
import { Structure } from '../../scene/structure.ts'
import { drum } from '../craft.ts'
import { hull } from './hull.ts'
import {
  assembly,
  fittings,
  coal,
  edge,
  glass,
  handrail,
  iron,
  pipe,
  sides,
  signal,
  skin,
  steel,
  tubing,
  white,
} from '../steel.ts'

const cloud = '#c4cfe0'
const enamel = '#a3b3c7'

// The white trunk is continuous over the hold. Fold the front corners back
// to the narrow forecastle and taper the aft shoulders into the accommodation.
function trunk(b: Structure) {
  const rows = [
    [-3.18, 0.43, 0.353, 0.873],
    [-3.045, 0.496, 0.422, 0.963],
    [-2.834, 0.648, 0.458, 0.966],
    [-2.092, 0.759, 0.458, 0.966],
    [2.526, 0.759, 0.458, 0.966],
    [2.966, 0.734, 0.458, 0.966],
    [3.125, 0.619, 0.447, 0.964],
  ]
  const cross = ([x, w, cap, h]: number[]) => [v(x, 0.641, -w), v(x, h, -cap), v(x, h, cap), v(x, 0.641, w)]
  for (let i = 1; i < rows.length; i++)
    skin(b, cross(rows[i - 1]), cross(rows[i]), [
      cloud,
      edge,
      [cloud, edge, '#d4deef', white, white, cloud][i - 1],
    ])
  const end = cross(rows[0])
  b.quad(end[0], end[1], end[2], end[3], color('#8593a9'), color('#c6d1e3'))
  for (const s of sides) {
    // The oblique breakwater ahead of the central white shoulders.
    const foot = v(-3.425, 0.653, s * 0.44),
      tip = v(-2.84, 0.966, s * 0.458)
    const chine = v(-2.68, 0.647, s * 0.668)
    b.quad(foot, tip, chine, chine, color(cloud), color(edge))
    b.quad(foot, v(-3.045, 0.963, s * 0.422), tip, foot, color('#dce4f1'))
    b.pole(v(-2.83, 0.966, s * 0.458), v(2.94, 0.966, s * 0.458), 0.006, 0.006, edge)
    for (let j = 0; j < 7; j++) b.box(-1.91 + j * 0.698, 0.722, s * 0.692, 0.022, 0.024, 0.032, steel)
  }
}

function cargoGear(b: Structure) {
  // Loading arms connect to a midships pipe bank on either side. Each
  // crossover has its own insulation, downcomer, flanges and valve face.
  for (const s of sides) {
    const x = 0.174
    b.box(x, 0.763, 0.78 * s, 0.96, 0.034, 0.265, '#738090')
    b.box(x, 0.787, 0.783 * s, 0.97, 0.016, 0.274, white)
    handrail(b, v(-0.31, 0.795, 0.912 * s), v(0.656, 0.795, 0.912 * s))
    for (const dz of [-0.48, 0.48]) handrail(b, v(x + dz, 0.795, 0.685 * s), v(x + dz, 0.795, 0.911 * s))
    for (let i = 0; i < 6; i++) {
      const p = x + 0.134 * (i - 2.5)
      const h = 1.033 + (i % 3) * 0.029
      b.girder([v(p, 0.674, 0.728 * s), v(p, 0.761, 0.899 * s)], v(1, 0, 0), 0.021, 0.021, enamel)
      const tint = ['#c4522a', '#11747c', '#e3ad26'][i % 3]
      tubing(
        b,
        0.017,
        i % 2 ? '#93a0ae' : '#adbaca',
        [
          v(p, 0.972, s * 0.032),
          v(p, h, s * 0.032),
          v(p, h, s * 0.495),
          v(p, 0.857, s * 0.735),
          v(p, 0.857, s * 0.874),
        ],
        10,
      )
      for (const z of [0.269, 0.424]) {
        b.pole(v(p, h, s * z), v(p, h, s * (z + 0.016)), 0.0185, 0.0185, z > 0.3 ? tint : iron, 10)
        b.box(p, 0.5 * (h + 0.966), s * z, 0.026, h - 0.972, 0.012, steel)
      }
      for (const z of [0.786, 0.872])
        b.pole(v(p, 0.857, s * z), v(p, 0.857, s * (z + 0.012)), 0.03, 0.03, iron, 10)
      b.box(p, 0.812, s * 0.812, 0.055, 0.05, 0.065, white)
      b.ellipsoid(v(p, 0.857, s * 0.883), 0.024, 0.024, 0.007, color(i === 2 ? signal : coal), 10, 4)
      drum(b, p, 0.865, s * 0.796, 0.0056, 0.049, iron, 6)
      const wheel = (k: number) =>
        v(p + 0.022 * Math.sin((tau * k) / 10), 0.915, s * 0.796 + 0.022 * Math.cos((tau * k) / 10))
      for (let j = 0; j < 10; j++) {
        b.pole(wheel(j), wheel(j + 1), 0.0035, 0.0035, tint, 4)
        if (j % 3 === 0) b.pole(v(p, 0.915, s * 0.796), wheel(j), 0.0025, 0.0025, tint, 3)
        b.ellipsoid(
          v(p + 0.026 * Math.sin((tau * j) / 10), 0.857 + 0.026 * Math.cos((tau * j) / 10), s * 0.884),
          0.0026,
          0.0026,
          0.0026,
          color(white),
          4,
          2,
        )
      }
    }
    for (const [l, r] of [
      [-2.793, -0.26],
      [0.616, 2.932],
    ])
      handrail(b, v(l, 0.969, 0.451 * s), v(r, 0.969, 0.451 * s), 0.035, enamel, 0.0018)
    for (let i = 0; i < 24; i++) b.box(-0.298 + i * 0.041, 0.797, 0.817 * s, 0.006, 0.005, 0.165, steel)
    for (const p of [-1.95, -0.694, 0.93, 2.31]) {
      b.box(p, 0.989, 0.332 * s, 0.139, 0.042, 0.15, cloud)
      b.box(p, 1.017, 0.332 * s, 0.151, 0.014, 0.161, edge)
    }
  }
  for (let j = 0; j < 7; j++) {
    const z = (j - 3) * 0.049
    const h = 1.013 + 0.03 * (j % 2)
    // Expansion loops prevent thermal movement from bearing on the manifolds.
    for (const [end, sign] of [
      [-2.794, -1],
      [2.984, 1],
    ]) {
      tubing(b, 0.009, steel, [v(end, h, z), v(end + 0.049 * sign, h, z), v(end + 0.049 * sign, 0.966, z)])
    }
    for (const l of [-2.794, -1.348, 0.095, 1.537]) {
      const k = l + 0.797
      tubing(
        b,
        0.008 + (j % 2) * 0.003,
        j % 3 === 0 ? white : steel,
        [
          v(l, h, z),
          v(k, h, z),
          v(k + 0.044, h + 0.075, z),
          v(k + 0.21, h + 0.075, z),
          v(k + 0.255, h, z),
          v(l + 1.447, h, z),
        ],
        6,
      )
    }
  }
  for (let i = 0; i <= 20; i++) {
    const x = -2.79 + 0.288 * i
    b.box(x, 0.99, 0, 0.028, 0.049, 0.365, enamel)
    if (i % 5 === 0) {
      b.box(x, 1.032, 0, 0.084, 0.118, 0.22, steel)
      b.box(x, 1.095, 0, 0.094, 0.012, 0.24, white)
    }
  }
  for (const [i, x] of [-2.232, -0.813, 0.76, 2.196].entries()) {
    const h = 1.536 + i * 0.013
    drum(b, x, 0.963, -0.061, 0.062, 0.128, enamel, 12, 0.039)
    drum(b, x, 1.091, -0.061, 0.022, h - 1.091, steel, 10, 0.012)
    drum(b, x, h, -0.061, 0.026, 0.023, iron, 12)
    b.box(x, h - 0.074, -0.061, 0.058, 0.006, 0.034, white)
    for (let j = 0; j < 7; j++) b.box(x, 1.122 + j * 0.047, -0.042, 0.027, 0.004, 0.005, iron)
    pipe(b, 0.017, enamel, v(x, 1.036, 0), v(x, 1.148, -0.076), v(x, 1.148, -0.061))
  }
  for (const s of sides) {
    const x = 0.694
    drum(b, x, 0.961, 0.38 * s, 0.064, 0.23, enamel, 12, 0.045)
    b.girder([v(x, 1.173, s * 0.38), v(x - 0.592, 1.212, s * 0.38)], v(0, 0, 1), 0.057, 0.054, white)
    pipe(b, 0.005, steel, v(x, 1.175, s * 0.38), v(x, 1.308, s * 0.38), v(x - 0.588, 1.234, s * 0.38))
    b.box(x - 0.599, 1.16, s * 0.38, 0.009, 0.103, 0.008, iron)
    b.box(x - 0.599, 1.112, s * 0.38, 0.024, 0.016, 0.023, signal)
    b.box(x - 0.025, 1.256, s * 0.38, 0.066, 0.045, 0.059, enamel)
    b.box(x - 0.025, 1.26, s * 0.38, 0.068, 0.022, 0.062, glass)
  }
}

function forecastle(b: Structure) {
  b.box(-3.213, 0.713, 0, 0.112, 0.11, 0.124, cloud)
  drum(b, -3.213, 0.76, 0, 0.026, 0.513, cloud, 10, 0.007)
  for (const y of [0.882, 1.073, 1.148]) {
    b.box(-3.213, y, 0, 0.044, 0.013, 0.181, white)
    for (const s of sides) b.box(-3.213, y + 0.022, 0.083 * s, 0.009, 0.036, 0.009, iron)
  }
  for (const s of sides) {
    for (const x of [-3.966, -3.687, -3.437]) {
      b.box(x, 0.678, s * 0.145, 0.177, 0.031, 0.18, coal)
      b.pole(v(x, 0.723, 0.075 * s), v(x, 0.723, 0.204 * s), 0.034, 0.034, iron, 12)
      for (const z of [0.084, 0.146, 0.204])
        b.pole(v(x, 0.723, z * s), v(x, 0.723, (z + 0.007) * s), 0.039, 0.039, coal, 12)
      for (const z of [0.084, 0.204])
        b.ellipsoid(v(x, 0.723, s * z), 0.038, 0.038, 0.009, color(iron, 0.66), 10, 4)
    }
    for (const [x, z] of [
      [-4.32, 0.076],
      [-4.158, 0.128],
      [-3.786, 0.299],
      [-3.613, 0.347],
    ]) {
      drum(b, x, 0.66, s * z, 0.023, 0.083, coal, 8)
      drum(b, x, 0.741, s * z, 0.03, 0.007, steel, 8)
    }
    const p = v(-4.09, 0.526, s * 0.218)
    b.ellipsoid(p, 0.07, 0.052, 0.026, color('#0d131f'), 12, 6)
    b.pole(p, v(-4.067, 0.419, s * 0.221), 0.012, 0.012, iron, 6)
    for (const d of sides)
      b.pole(
        v(-4.067, 0.419, s * 0.221),
        v(-4.067 + d * 0.057, 0.442, s * (0.221 + d * 0.018)),
        0.013,
        0.016,
        coal,
      )
  }
}

function bridge(b: Structure, trim: Structure) {
  b.box(3.674, 0.9, 0, 1.111, 0.529, 0.974, white)
  b.box(3.343, 1.172, 0, 0.64, 0.246, 0.916, white)
  for (let i = 0; i < 4; i++) {
    const y = 0.783 + i * 0.132
    b.box(3.658, y, 0, 1.153, 0.018, 1.041, edge)
    for (const s of sides) {
      const z = s * 0.516
      handrail(trim, v(3.101, y + 0.01, z), v(4.225, y + 0.01, z))
      for (let j = 0; j < 7; j++) trim.box(3.194 + 0.14 * j, y + 0.062, s * 0.488, 0.055, 0.042, 0.008, glass)
      if (i > 0) {
        const a = v(3.271 + 0.2 * (i % 2), y, s * 0.544)
        const c = v(3.271 + 0.2 * ((i + 1) % 2), y - 0.129, s * 0.544)
        trim.girder([a, c], v(0, 0, 1), 0.052, 0.012, steel)
        handrail(trim, a, c, 0.034, edge)
      }
    }
  }
  for (const y of [1.019, 1.155, 1.245])
    for (let i = -4; i <= 4; i++) trim.box(y > 1.05 ? 3.021 : 3.116, y, i * 0.088, 0.01, 0.039, 0.047, glass)
  // The bridge windows incline out below a white, wing-to-wing visor.
  b.box(3.22, 1.279, 0, 0.579, 0.043, 1.568, edge)
  b.box(3.211, 1.328, 0, 0.552, 0.071, 1.501, glass)
  b.box(3.204, 1.376, 0, 0.612, 0.026, 1.572, edge)
  for (let i = -10; i <= 10; i++) {
    const z = i * 0.074
    trim.box(2.929, 1.328, z, 0.03, 0.074, 0.015, white)
    trim.box(3.489, 1.328, z, 0.016, 0.077, 0.015, white)
  }
  for (const s of sides) {
    for (let i = 0; i < 7; i++) trim.box(2.95 + i * 0.088, 1.332, s * 0.753, 0.018, 0.083, 0.021, white)
    b.girder([v(3.298, 1.093, 0.462 * s), v(3.184, 1.278, s * 0.728)], v(1, 0, 0), 0.09, 0.03, white)
    handrail(trim, v(3.1, 1.389, s * 0.75), v(3.46, 1.389, s * 0.75))
    for (const x of [3.041, 3.442]) {
      drum(trim, x, 1.388, s * 0.652, 0.011, 0.132, steel, 6, 0.003)
      trim.box(x, 1.543, s * 0.652, 0.014, 0.034, 0.015, white)
    }
    // Enclosed rescue boat on its davits.
    const z = s * 0.615
    b.ellipsoid(v(3.784, 0.83, z), 0.155, 0.064, 0.064, color('#e36416'), 16, 7)
    b.ellipsoid(v(3.746, 0.877, z), 0.082, 0.039, 0.048, color('#ff8f28'), 12, 4)
    trim.box(3.75, 0.884, z + 0.045 * s, 0.098, 0.013, 0.008, coal)
    for (const x of [3.685, 3.891]) {
      trim.girder([v(x, 0.803, s * 0.491), v(x, 0.965, z)], v(1, 0, 0), 0.022, 0.021, white)
      trim.box(x, 0.923, z, 0.004, 0.074, 0.004, coal)
    }
  }
  for (let i = -4; i <= 4; i++)
    for (const y of [0.73, 0.851, 0.978, 1.109]) trim.box(4.23, y, i * 0.092, 0.009, 0.033, 0.042, glass)
  for (const s of sides) {
    const x = 4.329
    for (const z of [0.225, 0.376]) {
      trim.box(x, 0.663, z * s, 0.098, 0.041, 0.09, iron)
      drum(trim, x, 0.668, z * s, 0.038, 0.061, coal, 10)
      drum(trim, x, 0.729, z * s, 0.043, 0.006, enamel, 10)
    }
  }
  b.box(3.923, 1.22, 0, 0.528, 0.318, 0.49, cloud)
  const stack = (y: number, x: number, r: number) => [
    v(x - r, y, -0.206),
    v(x + r, y, -0.206),
    v(x + r, y, 0.206),
    v(x - r, y, 0.206),
  ]
  const cap = stack(1.591, 3.989, 0.197)
  skin(b, stack(1.367, 3.933, 0.274), cap, [coal, '#121723', coal, iron])
  b.quad(cap[0], cap[1], cap[2], cap[3], color('#121620'))
  for (let j = 0; j < 3; j++)
    for (const s of sides) {
      const x = 3.86 + j * 0.119
      drum(b, x, 1.588, s * 0.097, 0.042, j === 2 ? 0.106 : 0.069, '#151921', 10)
      if (j === 0)
        for (let i = 0; i < 7; i++) trim.box(3.915, 1.211 + i * 0.019, s * 0.247, 0.339, 0.009, 0.007, iron)
    }
  drum(b, 3.392, 1.383, 0, 0.024, 0.457, white, 8, 0.006)
  for (const y of [1.475, 1.63, 1.727]) {
    trim.box(3.392, y, 0, 0.044, 0.018, 0.294, white)
    for (const s of sides) trim.box(3.392, y + 0.037, 0.128 * s, 0.009, 0.068, 0.009, steel)
  }
  for (const s of sides) {
    drum(trim, 3.292, 1.39, 0.311 * s, 0.016, 0.097, steel, 7)
    trim.ellipsoid(v(3.292, 1.493, 0.311 * s), 0.043, 0.043, 0.043, color(edge), 10, 6)
  }
}

export function carrier() {
  const body = new Structure(),
    details = new Structure()
  hull(body)
  trunk(body)
  forecastle(details)
  cargoGear(details)
  bridge(body, details)
  body.root.add(fittings(details))
  return assembly(body, 'carrier')
}
