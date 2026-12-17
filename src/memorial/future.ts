import { DoubleSide, Group, MeshBasicMaterial } from 'three'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { Structure } from '../scene/structure.ts'
import { random } from '../world.ts'
import { drum, rail } from './craft.ts'
import { fittings, handrail, pipe, sides, tubing } from './steel.ts'
import { plaque } from './site.ts'

const chalk = '#fcf9ee',
  steel = '#889da1',
  deep = '#193d50',
  teal = '#04a297',
  sky = '#5cbee4',
  ice = '#99fff5'

// A cutaway at the front of the hall exposes one aisle. Red and blue
// headers on the service wall return to the fan banks above the racks.
function fan(b: Structure, trim: Structure, x: number, z: number) {
  drum(b, x, 4.183, z, 0.727, 0.419, '#8e9da6', 22)
  drum(b, x, 4.574, z, 0.752, 0.086, '#dce5e9', 22)
  drum(b, x, 4.656, z, 0.661, 0.017, '#273746', 22)
  drum(b, x, 4.66, z, 0.135, 0.126, '#9db8b9', 12)
  for (let j = 0; j < 7; j++) {
    const pt = (r: number, a: number, h: number) => {
      const k = (tau * j) / 7 + a
      return v(x + Math.cos(k) * r, 4.702 + h, z + Math.sin(k) * r)
    }
    b.quad(
      pt(0.088, -0.21, 0),
      pt(0.161, 0.29, 0.059),
      pt(0.581, 0.437, 0.061),
      pt(0.635, 0.149, -0.008),
      color('#668187'),
      color('#abbbbb'),
    )
  }
  const grill = (r: number, i: number) =>
    v(x + r * Math.sin((i * tau) / 20), 4.789, z + r * Math.cos((i * tau) / 20))
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) pipe(trim, 0.01, steel, grill(0, i), grill(0.691, i))
    for (const r of [0.376, 0.616]) pipe(trim, 0.012, steel, grill(r, i), grill(r, i + 1))
  }
}

export function dataHall(b: Structure) {
  const trim = new Structure(),
    rand = random(1608)
  drum(b, 0, 0, 0, 4.62, 0.14, '#435c71', 64)
  drum(b, 0, 0.14, 0, 4.569, 0.082, '#9eaeac', 64)
  b.box(0, 0.389, 0, 7.332, 0.386, 4.516, '#899297')
  b.box(0, 0.583, 0, 7.369, 0.086, 4.508, '#dde4e4')
  b.box(0, 2.164, -0.588, 6.798, 3.261, 3.083, '#21405a')
  b.box(0, 2.163, 1.016, 6.39, 3.234, 0.179, '#0d1726')
  // Air intake grilles and a service passage along the back.
  for (let j = 0; j < 7; j++) {
    const x = j * 0.905 - 2.734
    b.box(x, 2.173, -2.144, 0.851, 2.749, 0.058, '#718998')
    for (let i = 0; i < 16; i++) trim.box(x, 0.891 + i * 0.172, -2.181, 0.797, 0.071, 0.041, '#2b465b')
  }
  for (const s of sides) {
    for (let i = 0; i < 11; i++) {
      const z = -2.01 + i * 0.405
      b.box(s * 3.423, 2.229, z, 0.101, 3.2, 0.382, '#506d81')
      b.box(s * 3.502, 2.325, z - 0.197, 0.146, 3.11, 0.047, '#ced4d8')
    }
    for (const sign of sides) {
      b.box(s * 3.359, 2.271, 2.061 * sign, 0.358, 3.449, 0.358, '#d0d8dc')
      b.box(s * 3.34, 2.179, 2.255 * sign, 0.077, 2.55, 0.041, teal)
    }
    for (const [i, c] of ['#258bc6', '#d96a48'].entries()) {
      const x = s * (3.759 + i * 0.024),
        z = 1.478 - i * 0.351
      tubing(
        b,
        0.11,
        c,
        [
          v(x, 4.244, z),
          v(x, 1.149 + 0.259 * i, z),
          v(x, 1.149 + 0.259 * i, -1.546),
          v(s * 3.389, 1.149 + 0.259 * i, -1.546),
        ],
        9,
      )
      for (let y = 1.852; y < 4.108; y += 0.604) drum(trim, x, y, z, 0.145, 0.06, '#9faeb2', 8)
      if (i === 0) for (const sign of sides) trim.box(x, 1.238, sign * 0.996, 0.269, 0.811, 0.094, '#b5c1c4')
    }
    b.box(0, 3.744, s * 2.079, 6.987, 0.057, 0.196, ice)
  }
  for (let i = 0; i < 7; i++) {
    const x = -2.857 + i * 0.679 + (i >= 4 ? 0.201 : 0)
    b.box(x, 2.018, 1.521, 0.649, 2.772, 1.078, '#101c29')
    for (const s of sides) b.box(x + s * 0.304, 2.015, 2.062, 0.034, 2.792, 0.061, '#5a6b71')
    for (let j = 0; j < 13; j++) {
      const y = 0.768 + j * 0.202
      b.box(x, y, 2.078, 0.554, 0.172, 0.058, j % 6 ? '#263848' : '#475369')
      for (const k of sides) {
        trim.box(x + k * 0.204, y, 2.114, 0.117, 0.088, 0.023, '#101925')
        trim.box(
          x + k * 0.209,
          y + 0.005,
          2.131,
          0.045,
          0.019,
          0.012,
          rand() > 0.82 ? '#f8b954' : rand() > 0.53 ? ice : sky,
        )
      }
      if (j % 3 === 0) trim.box(x, y, 2.117, 0.186, 0.035, 0.012, '#adbcc3')
    }
    b.box(x, 3.47, 1.9, 0.578, 0.061, 0.321, '#424e57')
    trim.box(x, 3.432, 2.083, 0.501, 0.031, 0.042, ice)
    for (const n of sides) {
      const start = x + n * 0.178
      tubing(
        trim,
        0.026,
        n === 1 ? sky : teal,
        [
          v(start, 3.394, 1.732),
          v(start, 3.633, 1.732),
          v(start + n * 0.088, 3.633, 1.48),
          v(start + n * 0.088, 3.397, 1.456),
        ],
        5,
      )
    }
  }
  b.box(2.512, 2.156, 1.617, 1.482, 3.144, 1.051, '#879ead')
  b.box(2.52, 1.741, 2.163, 1.244, 2.267, 0.116, '#092440')
  for (const s of sides) {
    b.box(2.52 + s * 0.296, 1.721, 2.237, 0.56, 2.171, 0.071, '#497387')
    trim.box(2.52 + s * 0.075, 1.505, 2.294, 0.024, 0.466, 0.048, chalk)
  }
  b.box(2.52, 2.957, 2.36, 1.477, 0.117, 0.551, '#c9d3d7')
  b.box(2.52, 2.893, 2.321, 0.859, 0.025, 0.298, ice)
  for (let j = 0; j < 4; j++)
    b.box(2.502, 0.269 + j * 0.094, 2.962 - j * 0.205, 1.369, 0.107, 0.257, '#c1cece')
  for (const s of sides) {
    const x = 2.512 + s * 0.664
    handrail(trim, v(x, 0.328, 3.026), v(x, 0.626, 2.306), 0.474, steel, 0.019)
  }
  b.box(0, 3.997, 0, 7.586, 0.449, 4.661, chalk)
  b.box(0, 4.227, 0, 7.212, 0.04, 4.279, '#9db6bf')
  b.box(0, 3.801, 2.348, 7.478, 0.043, 0.032, teal)
  for (let i = 0; i < 4; i++) for (const s of sides) fan(b, trim, -2.525 + i * 1.685, s * 0.978)
  for (const [i, c] of ['#258bc6', '#d96a48'].entries()) {
    const z = 1.478 - i * 0.351
    tubing(b, 0.091, c, [
      v(-3.759 - i * 0.024, 4.134, z),
      v(-3.759 - i * 0.024, 4.379, z),
      v(-3.759 - i * 0.024, 4.379, 0.126 - i * 0.278),
      v(3.759 + i * 0.024, 4.379, 0.126 - i * 0.278),
      v(3.759 + i * 0.024, 4.379, z),
      v(3.759 + i * 0.024, 4.134, z),
    ])
  }
  plaque(b, 'AI 데이터센터', 'ULSAN', -0.365, 3.997, 2.361, 2.217)
  b.root.add(fittings(trim))
}

const can = '#a7b7bb'
const copper = '#d38748'
const insulation = '#e7f5e7'
function terminal(b: Structure, trim: Structure, x: number, z: number, h: number, r: number) {
  drum(b, x, h - 0.139, z, r + 0.011, 0.127, can, 36, r - 0.061)
  drum(b, x, h - 0.016, z, r - 0.054, 0.027, '#dce2e2', 36)
  drum(b, x, h + 0.008, z, r * 0.772, 0.029, deep, 28)
  drum(b, x, h + 0.036, z, r * 0.643, 0.048, can, 28)
  drum(b, x, h + 0.081, z, r * 0.414, 0.105, '#bac5c8', 28, r * 0.365)
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6
    const rim = (angle: number, rho: number) =>
      v(x + rho * r * Math.sin(angle), h + 0.088, z + rho * r * Math.cos(angle))
    trim.quad(rim(a, 0.447), rim(a + 0.447, 0.447), rim(a + 0.49, 0.574), rim(a, 0.574), color('#2a4653'))
  }
  b.box(x, h + 0.19, z, r * 0.399, 0.013, 0.079, deep)
  b.box(x, h + 0.19, z, 0.079, 0.013, r * 0.399, deep)
}

// Show a sector cut through the cylindrical can. The alternating copper,
// graphite and separator sheets continue around the central mandrel.
function winding(b: Structure, trim: Structure) {
  const z = 1.237,
    y = 0.628,
    h = 4.458,
    r = 1.072
  const position = (radius: number, a: number, t: number) =>
    v(radius * Math.sin(a), t, z + radius * Math.cos(a))
  const start = -0.672,
    end = 1.041
  const band = (
    lo: number,
    hi: number,
    ro: number,
    ri: number,
    paint: string,
    from = start,
    to = end,
    n = 17,
  ) => {
    for (let j = 0; j < n; j++) {
      const a = from + ((to - from) * j) / n,
        k = from + ((to - from) * (j + 1)) / n
      b.quad(
        position(ro, a, lo),
        position(ro, k, lo),
        position(ri, k, hi),
        position(ri, a, hi),
        color(paint, 0.74 + 0.128 * Math.cos(2 * a)),
        color(paint, 0.96 + 0.131 * Math.cos(k * 2)),
      )
    }
  }
  drum(b, 0, 0.414, z, r + 0.019, y - 0.41, can, 36)
  drum(b, 0, y, z, 0.188, h - y - 0.214, '#514f4d', 14)
  band(y, h - 0.418, r, r, '#0b8479', end, start + tau, 39)
  band(y, h - 0.418, r - 0.042, r - 0.042, '#889aa3', end, start + tau, 39)
  band(h - 0.418, h - 0.128, r, r, '#0e7b75', 0, tau, 48)
  const stripes = ['#263e50', insulation, '#979fa7', '#e09549']
  for (let j = 0; j < 12; j++) {
    const rad = 0.245 + j * 0.069
    const tint = stripes[j % 4],
      top = h - 0.448 - 0.116 * j
    const edge = start + 0.106 * j
    band(y, top, rad, rad, tint, edge, end)
    band(top, top + 0.004, rad, rad - 0.069, tint, edge, end)
    for (const [a, d] of [
      [edge, -0.01],
      [end, 0.01],
    ]) {
      b.quad(
        position(rad, a, y),
        position(rad - 0.069, a + d, y),
        position(rad - 0.069, a + d, top),
        position(rad, a, top),
        color(tint, 0.61),
        color(tint, 1.24),
      )
    }
  }
  for (const angle of [start, end]) {
    const c = position(r - 0.012, angle, 0)
    b.box(c.x, (y + h - 0.41) * 0.5, c.z, 0.054, h - 0.41 - y, 0.06, can)
  }
  // Conducting tabs terminate under the positive cap.
  for (const offset of [-0.31, 0.31]) {
    trim.box(offset, h - 0.832, z + 0.666, 0.161, 1.077, 0.037, offset < 0 ? copper : can)
    trim.box(offset, h - 0.343, z + 0.53, 0.161, 0.058, 0.446, offset < 0 ? copper : can)
  }
  terminal(b, trim, 0, z, h, r)
}
export function cells(b: Structure) {
  const trim = new Structure()
  drum(b, 0, 0, 0, 3.821, 0.302, deep, 56)
  drum(b, 0, 0.302, 0, 3.794, 0.038, ice, 56)
  drum(b, 0, 0.34, 0, 3.746, 0.094, '#7a8b90', 56)
  for (const [x, z, h, r] of [
    [-1.12, -1.092, 6.41, 1.054],
    [1.12, -1.092, 6.41, 1.054],
    [-2.01, 0.731, 3.62, 0.864],
    [2.01, 0.731, 3.62, 0.864],
  ]) {
    drum(b, x, 0.427, z, r + 0.041, 0.181, can, 36, r)
    drum(b, x, 0.608, z, r, h - 0.736, '#108a79', 36)
    drum(b, x, h - 0.361, z, r + 0.004, 0.043, ice, 36)
    for (let k = 0; k < 3; k++) {
      const y = 0.758 + k * 0.094
      drum(trim, x, y, z, r + 0.009, 0.023, '#47d5aa', 32)
    }
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * tau
      const at = (offset: number, y: number) =>
        v(x + Math.sin(a + offset) * (r + 0.016), y, z + Math.cos(a + offset) * (r + 0.016))
      const plus = (t: number, w: number, y: number) =>
        trim.quad(at(-t, y - w), at(t, y - w), at(t, y + w), at(-t, y + w), color(insulation))
      plus(0.137, 0.025, h - 0.769)
      plus(0.027, 0.128, h - 0.769)
      plus(0.131, 0.021, 1.323)
      for (let i = 0; i < 5; i++) {
        const y = (1.89 + h - 0.81) * 0.5 + (i - 2) * 0.174
        trim.quad(
          at(-0.179, y),
          at(0.179, y),
          at(0.179, y + 0.101),
          at(-0.179, y + 0.101),
          color(i >= 4 ? '#086058' : ice),
        )
      }
    }
    terminal(b, trim, x, z, h, r)
    for (const k of sides) b.box(x + 0.414 * k, 0.611, z, 0.065, 0.417, 2.005, deep)
  }
  winding(b, trim)
  // Copper conductors retained by two insulating blocks between each pair.
  for (const s of sides) {
    const out = s * 1.56
    tubing(
      b,
      0.055,
      copper,
      [v(out, 5.992, -0.139), v(out, 4.474, 0.212), v(2.004 * s, 4.474, 0.284), v(2.004 * s, 3.681, 0.284)],
      7,
    )
    b.box(2.011 * s, 3.706, 0.361, 0.146, 0.057, 0.527, copper)
    for (let j = 0; j < 3; j++) {
      const x = (1.22 + j * 0.166) * s
      tubing(
        trim,
        0.031,
        j === 1 ? copper : deep,
        [v(x, 0.441, -2.876), v(x, 0.611, -2.876), v(x, 0.612, -1.573)],
        6,
      )
    }
  }
  b.box(0, 6.484, -1.426, 2.379, 0.067, 0.256, copper)
  for (const x of [-0.481, 0.481]) b.box(x, 6.422, -1.426, 0.164, 0.112, 0.325, deep)
  b.root.add(fittings(trim))
}

// Two articulated low-floor cars. Each tapered cab wraps the dark window
// band around to a raked windscreen and a pair of recessed headlights.
const trackZ = 0.974
const shell = '#e8f1f2'
const windowGlass = '#173346'
const gasket = '#14212d'

function tram(b: Structure, trim: Structure, s: number) {
  const z = trackZ
  const section = [
    [0.166, 0.764],
    [2.727, 0.764],
    [3.139, 0.738],
    [3.411, 0.614],
    [3.576, 0.43],
    [3.681, 0.228],
    [3.716, 0],
  ]
  const levels = [0.557, 0.683, 0.801, 1.064, 1.178, 1.231, 1.982, 2.124, 2.207, 2.284]
  const cut = [0.043, 0.013, 0, 0, 0, 0.006, 0.087, 0.112, 0.145, 0.201]
  const colours = [gasket, '#276873', teal, '#58cdb3', shell, windowGlass, gasket, shell, '#becfd7']
  const point = (i: number, j: number, k: number) => {
    const [x, r] = section[i]
    const front = Math.max(0, x - 2.727)
    return v(
      s * (x - (0.05 + front * 0.38) * cut[j] - front * Math.max(0, levels[j] - 1.267) * 0.284),
      levels[j],
      z + k * r * (1 - cut[j] * 0.734),
    )
  }
  for (const side of sides) {
    for (let i = 0; i < section.length - 1; i++) {
      for (let j = 0; j < levels.length - 1; j++) {
        const paint = j === 2 && i >= 3 ? shell : colours[j]
        const tone = j === 5 ? '#456578' : paint
        b.quad(
          point(i, j, side),
          point(i + 1, j, side),
          point(i + 1, j + 1, side),
          point(i, j + 1, side),
          color(paint, 0.78),
          color(tone),
        )
      }
      if (side === 1)
        b.quad(point(i, 9, -1), point(i, 9, 1), point(i + 1, 9, 1), point(i + 1, 9, -1), color(shell))
    }
    const window = (x: number, t: number) => v(s * x, 1.226 + 0.868 * t, z + side * (0.776 - 0.058 * t))
    for (const x of [0.199, 0.748, 1.298, 2.235, 2.727]) {
      pipe(trim, 0.026, gasket, window(x, 0), window(x, 1))
      pipe(trim, 0.009, '#a0b1bd', window(x + 0.019, 0), window(x + 0.019, 1))
    }
    pipe(trim, 0.011, '#78959f', window(0.188, 0.736), window(2.71, 0.736))
    // Sliding doors with a step, window seals and pushbuttons.
    const f = z + side * 0.753
    b.box(s * 1.779, 1.381, f, 0.838, 1.53, 0.101, gasket)
    for (const n of sides) {
      const x = s * (1.779 + 0.199 * n)
      b.box(x, 1.391, f + side * 0.062, 0.354, 1.458, 0.037, shell)
      b.box(x, 1.611, f + side * 0.086, 0.289, 0.916, 0.019, '#284d60')
      b.box(x, 0.866, f + side * 0.087, 0.352, 0.213, 0.017, teal)
    }
    trim.box(s * 1.779, 0.607, f, 0.858, 0.054, 0.177, '#fdd867')
    trim.ellipsoid(v(s * 2.264, 1.085, f + 0.029 * side), 0.033, 0.033, 0.024, color('#f4ba35'), 6, 3)
    // Lamps sit proud of the curved nose instead of penetrating the sides.
    for (const [a, d, c] of [
      [0.04, 0.92, gasket],
      [0.14, 0.58, s > 0 ? '#fff7d4' : '#ff5429'],
    ] as const) {
      const start = point(4, 3, side).lerp(point(4, 2, side), a + 0.172)
      const end = point(5, 3, side).lerp(point(5, 2, side), a)
      const delta = v(s * (d > 0.7 ? 0.01 : 0.021), 0, 0.016 * side)
      pipe(trim, 0.063 * d, c, start.add(delta), end.add(delta))
    }
    for (const x of [0.426, 2.411, 2.886]) {
      const pt = v(s * x, 0.536, z + side * 0.49)
      b.pole(pt, pt.clone().add(v(0, 0, side * 0.174)), 0.211, 0.211, gasket, 16)
      trim.ellipsoid(pt.clone().add(v(0, 0, side * 0.17)), 0.149, 0.151, 0.042, color(steel), 12, 5)
    }
    b.box(s * 2.665, 0.719, z + side * 0.737, 1.02, 0.297, 0.042, teal)
    for (let j = 0; j < 11; j++)
      trim.box(s * (2.32 + j * 0.052), 0.758, z + 0.772 * side, 0.015, 0.183, 0.018, '#205967')
    trim.box(s * 1.455, 2.226, z + side * 0.636, 2.491, 0.039, 0.044, teal)
    b.box(s * 0.754, 2.361, z + side * 0.326, 0.954, 0.18, 0.21, '#98afb7')
    trim.box(s * 2.681, 1.989, z + 0.699 * side, 0.425, 0.116, 0.031, deep)
    trim.box(s * 2.684, 1.979, z + 0.72 * side, 0.286, 0.026, 0.022, '#fdcb67')
    if (s === side)
      plaque(trim, '수소전기트램', 'H₂', s * 0.766, 0.937, z + side * 0.792, 0.861, side < 0 ? Math.PI : 0)
  }
  b.box(s * 1.655, 0.661, z, 2.966, 0.227, 1.242, gasket)
  b.box(s * 1.873, 2.325, z, 1.151, 0.26, 1.067, '#b0bfc7')
  for (let j = 0; j < 14; j++) trim.box(s * (1.367 + j * 0.075), 2.455, z, 0.041, 0.011, 0.909, '#647781')
  trim.box(s * 3.712, 1.104, z, 0.043, 0.06, 0.327, ice)
  for (const j of [-1, 1]) {
    const p = point(5, 5, j)
    pipe(
      trim,
      0.015,
      gasket,
      p.clone().add(v(s * 0.016, 0.046, 0)),
      p.clone().add(v(-s * 0.13, 0.483, -j * 0.079)),
    )
  }
}

export function hydrogen(b: Structure) {
  const trim = new Structure()
  drum(b, 0, 0, 0, 4.31, 0.173, '#5a7075', 60)
  drum(b, 0, 0.173, 0, 4.257, 0.064, '#a8b8b5', 60)
  b.box(0, 0.236, trackZ, 7.735, 0.058, 1.562, '#61716d')
  for (let j = -15; j <= 15; j++) b.box(j * 0.246, 0.267, trackZ, 0.104, 0.043, 1.486, '#b6bcaf')
  for (const s of sides) {
    b.box(0, 0.303, trackZ + s * 0.538, 7.907, 0.059, 0.068, '#555d60')
    b.box(0, 0.339, trackZ + s * 0.538, 7.907, 0.016, 0.092, '#c5cace')
    tram(b, trim, s)
    // Two shells share a bond, supported independently behind the track.
    const x = s * 1.169,
      h = 4.393 + s * 0.407,
      z = -1.41
    drum(b, x, 0.228, z, 0.767, 0.174, deep, 28, 0.541)
    drum(b, x, 0.403, z, 0.151, h - 0.931, steel, 14, 0.071)
    for (let j = 0; j < 3; j++)
      drum(b, x, 0.408 + j * 0.197, z, 0.427 - 0.094 * j, 0.195, teal, 16, 0.312 - 0.072 * j)
    b.rings(16, 32, (i, a) => {
      const u = (i / 16 - 0.5) * Math.PI,
        y = Math.sin(u),
        rad = Math.cos(u),
        nx = rad * Math.sin(a),
        nz = rad * Math.cos(a)
      const lum = Math.max(0, -0.42 * nx + 0.744 * y + 0.52 * nz)
      const tint = color(s > 0 ? '#2f9cd0' : '#0a9c91', 0.479 + 0.426 * lum).lerp(
        color('#c4fbfd'),
        Math.min(1, 0.696 * lum ** 21 + 0.178 * (1 - Math.abs(nz)) ** 2),
      )
      return [v(x + nx * 1.104, h + 1.104 * y, z + 1.104 * nz), tint]
    })
    const at = (j: number) =>
      v(
        x + Math.sin((tau * j) / 42) * 1.354,
        h + 0.649 * Math.cos((tau * j) / 42),
        z + 1.18 * Math.cos((tau * j) / 42),
      )
    for (let j = 0; j < 42; j++) pipe(b, 0.024, ice, at(j), at(j + 1))
  }
  b.pole(v(-1.169, 3.986, -1.41), v(1.169, 4.8, -1.41), 0.176, 0.176, chalk, 10)
  for (let i = -3; i <= 3; i++)
    b.box(0.047 * i, 1.435, trackZ, 0.047, 1.65, i % 2 ? 1.468 : 1.511, i % 2 ? '#345661' : '#142432')
  b.root.add(fittings(trim))
}

function rotorBlade(blade: Batch, direction: number) {
  const axis = (r: number, x: number, z: number) =>
    v(r * Math.sin(direction) + x * Math.cos(direction), r * Math.cos(direction) - x * Math.sin(direction), z)
  // radius, chord, sweep, twist and relative thickness. The cylindrical
  // root transitions into a closed foil, feathering towards the swept tip.
  const shape = [
    [0.47, 0.484, 0, 0.44, 0.85],
    [0.86, 0.527, 0, 0.46, 0.78],
    [1.31, 0.558, 0.016, 0.464, 0.58],
    [1.95, 0.762, 0.151, 0.41, 0.32],
    [2.62, 1.028, 0.193, 0.322, 0.24],
    [3.33, 0.99, 0.172, 0.248, 0.19],
    [4.33, 0.881, 0.149, 0.196, 0.17],
    [5.8, 0.715, 0.137, 0.146, 0.156],
    [6.671, 0.591, 0.159, 0.101, 0.139],
    [7.712, 0.469, 0.211, 0.074, 0.124],
    [8.183, 0.386, 0.244, 0.061, 0.117],
    [8.187, 0.386, 0.244, 0.061, 0.117],
    [8.762, 0.254, 0.325, 0.058, 0.118],
    [9.084, 0.174, 0.386, 0.047, 0.115],
    [9.22, 0.024, 0.452, 0.042, 0.11],
  ]
  blade.rings(shape.length - 1, 16, (i, a) => {
    const [r, chord, offset, twist, thick] = shape[i]
    const u = 0.5 - 0.5 * Math.cos(a)
    const l = (u - 0.5) * chord
    const height =
      chord *
      thick *
      5 *
      (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1036 * u ** 4)
    const core = Math.max(0, 1 - i / 3)
    const t =
      height * Math.sign(Math.sin(a)) * (1 - core) +
      chord * 0.5 * Math.sin(a) * core +
      0.067 * chord * Math.sin(Math.PI * u)
    const x = offset + l * Math.cos(twist) - t * Math.sin(twist)
    const z = r * 0.019 + l * Math.sin(twist) + t * Math.cos(twist)
    return [
      axis(r, x, z),
      color(i >= 11 ? '#ed562d' : '#eff5fa', 0.798 + 0.229 * Math.sin(a) + 0.104 * Math.cos(a)),
    ]
  })
  blade.pole(axis(0.512, 0, 0), axis(0.823, 0, 0), 0.285, 0.273, '#b1b9bb', 14)
  blade.pole(axis(0.804, 0, 0), axis(0.843, 0, 0), 0.281, 0.28, '#59646a', 14)
}

export function floating(b: Structure) {
  const amber = '#f1ae24',
    navy = '#35465b'
  const trim = new Structure()
  const base = (i: number, y: number) => v(3.41 * Math.sin((tau * i) / 3), y, 3.41 * Math.cos((tau * i) / 3))
  for (let i = 0; i < 3; i++) {
    const p = base(i, 0),
      u = p.clone().normalize(),
      n = v(u.z, 0, -u.x)
    const at = (d: number, y: number, w = 0) =>
      u
        .clone()
        .multiplyScalar(d)
        .add(v(0, y, 0))
        .addScaledVector(n, w)
    drum(b, p.x, -1.12, p.z, 1.159, 2.491, amber)
    drum(b, p.x, -0.623, p.z, 1.167, 0.641, '#5e3731')
    drum(b, p.x, 0.272, p.z, 1.17, 0.178, '#373e47')
    drum(b, p.x, 1.301, p.z, 1.192, 0.258, '#d9d6c1')
    drum(b, p.x, 1.558, p.z, 1.172, 0.058, steel)
    drum(trim, p.x, 1.612, p.z, 0.412, 0.117, navy, 15)
    drum(trim, p.x, 1.727, p.z, 0.367, 0.059, chalk, 15)
    rail(trim, p.x, 1.613, p.z, 1.126, 0.428, amber)
    for (const off of [-1, 1]) {
      // Landing ladders and fenders on the outboard faces.
      pipe(
        trim,
        0.035,
        amber,
        at(4.616, -0.23, 0.171 * off),
        at(4.616, 1.991, 0.171 * off),
        at(4.447, 1.991, 0.171 * off),
      )
      pipe(b, 0.084, navy, at(4.476, -0.131, 0.537 * off), at(4.476, 1.126, 0.537 * off))
      handrail(trim, at(1.231, 1.653, 0.241 * off), at(2.612, 1.653, 0.241 * off), 0.395, amber, 0.015)
    }
    for (let j = 0; j <= 11; j++)
      pipe(trim, 0.019, steel, at(4.616, j * 0.166, 0.17), at(4.616, j * 0.166, -0.17))
    b.girder([at(0.94, 1.587), at(2.844, 1.587)], n, 0.524, 0.129, steel)
    for (const y of [0.192, 1.12]) {
      b.pole(base(i, y), base(i + 1, y), 0.18, 0.18, amber)
      b.pole(base(i, y), v(0, y, 0), 0.25, 0.25, amber)
    }
    b.pole(base(i, 0.192), base(i + 1, 1.12), 0.085, 0.085, amber)
    b.pole(at(4.414, 0.161), at(8.719, -2.76), 0.061, 0.051, navy)
    const light = at(3.51, 1.612, 0.693)
    drum(trim, light.x, 1.611, light.z, 0.055, 0.683, navy, 9)
    drum(trim, light.x, 2.291, light.z, 0.094, 0.159, '#fc5525', 9)
    drum(trim, light.x, 2.446, light.z, 0.097, 0.035, chalk, 9)
  }
  drum(b, 0, -0.571, 0, 1.139, 3.455, amber, 28, 0.871)
  drum(b, 0, 1.441, 0, 1.344, 0.237, steel, 32)
  rail(trim, 0, 1.678, 0, 1.302, 0.412, amber, 24)
  drum(b, 0, 2.882, 0, 0.872, 12.796, chalk, 34, 0.377)
  trim.box(0, 2.238, 0.968, 0.391, 1.028, 0.136, navy)
  trim.box(0, 2.239, 1.043, 0.342, 0.95, 0.062, '#f2f2de')
  trim.box(0.112, 2.171, 1.091, 0.073, 0.046, 0.053, deep)
  for (let j = 0; j < 5; j++) {
    const y = 2.884 + 2.476 * j
    const radius = 0.887 - 0.0959 * j
    drum(b, 0, y, 0, radius, j === 0 ? 0.173 : 0.041, j === 0 ? steel : '#c3c8ca', 32)
  }
  // Rounded nacelle, rear air grille, service hatch and wind sensor.
  const caps = [
    [-2.088, 0.31, 0.37],
    [-1.934, 0.531, 0.539],
    [-1.592, 0.637, 0.646],
    [-0.56, 0.662, 0.689],
    [0.128, 0.582, 0.568],
    [0.36, 0.434, 0.423],
  ]
  b.rings(caps.length - 1, 20, (i, a) => {
    const [z, w, h] = caps[i],
      rounded = (t: number) => Math.sign(t) * Math.abs(t) ** 0.457
    return [
      v(w * rounded(Math.sin(a)), 15.68 + h * rounded(Math.cos(a)), z),
      color(chalk, 0.882 + 0.145 * Math.cos(a)),
    ]
  })
  b.box(0, 15.681, -2.083, 0.586, 0.742, 0.03, navy)
  b.box(0, 16.349, -1.117, 0.857, 0.077, 1.064, steel)
  for (let i = 0; i < 7; i++) trim.box(0, 15.392 + i * 0.094, -2.106, 0.555, 0.03, 0.032, steel)
  pipe(trim, 0.029, navy, v(0, 16.383, -1.517), v(0, 16.913, -1.517))
  pipe(trim, 0.014, navy, v(-0.238, 16.876, -1.517), v(0.238, 16.876, -1.517))
  for (const side of sides)
    trim.ellipsoid(v(0.224 * side, 16.88, -1.517), 0.071, 0.046, 0.07, color(chalk), 7, 4)
  b.pole(v(0, 15.68, 0.214), v(0, 15.68, 0.83), 0.41, 0.391, steel, 20)
  drum(trim, 0, 16.388, -0.73, 0.087, 0.117, '#f35a37', 8)
  const blades = new Batch()
  blades.ellipsoid(v(0, 0, 0), 0.721, 0.721, 0.866, color(chalk), 22, 12)
  for (let i = 0; i < 3; i++) rotorBlade(blades, (tau * i) / 3)
  const rotor = new Group()
  rotor.add(blades.build(new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })))
  rotor.position.set(0, 15.68, 1.107)
  b.root.add(rotor, fittings(trim))
  return rotor
}
