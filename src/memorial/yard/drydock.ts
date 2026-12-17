import { color, tau, v } from '../../scene/mesh.ts'
import { Structure } from '../../scene/structure.ts'
import { drum } from '../craft.ts'
import { carrier } from './carrier.ts'
import { gauge, goliath, railTop } from './goliath.ts'
import { coal, edge, iron, sides, steel } from '../steel.ts'

const concrete = '#bbb9b3'
const ochre = '#e8ad31'

// Split the quays to keep the red bill of the bow and the keel blocks
// visible through the entrance to the dry dock.
export function aprons(b: Structure) {
  for (const s of sides) {
    b.box(0, 0.325, s * 1.473, 9.086, 0.346, 0.561, concrete)
    b.box(0, 0.514, s * 1.473, 9.106, 0.046, 0.585, '#dcd6c8')
    b.box(0, 0.361, s * 2.536, 7.731, 0.337, 1.558, concrete)
    b.box(0, 0.527, s * 2.534, 7.739, 0.015, 1.562, '#aeaba6')
    b.box(0, 0.536, s * 2.004, 7.69, 0.009, 0.017, edge)
    b.box(0, 0.536, s * 2.731, 7.69, 0.009, 0.018, ochre)
    b.box(0, 0.54, s * gauge, 7.664, 0.036, 0.158, iron)
    b.box(0, railTop - 0.016, s * gauge, 7.66, 0.033, 0.061, steel)
    for (let j = -11; j <= 11; j++) {
      const x = j * 0.319
      b.box(x, 0.536, s * 2.356, 0.174, 0.01, 0.015, edge)
      b.box(x, 0.373, s * 1.173, 0.071, 0.243, 0.046, iron)
      b.box(x, 0.505, s * 1.181, 0.317, 0.063, 0.046, coal)
      b.box(x + 0.116, 0.506, s * 1.177, 0.079, 0.064, 0.071, ochre)
      b.box(x, 0.54, s * 1.475, 0.007, 0.009, 0.572, steel)
      if (j % 3 === 0) {
        drum(b, x, 0.533, s * 1.277, 0.027, 0.068, coal, 8)
        drum(b, x, 0.598, s * 1.277, 0.041, 0.014, ochre, 8)
      }
    }
    for (const x of [-3.446, -1.705, 1.7, 3.436]) {
      b.box(x, 0.61, s * 1.695, 0.395, 0.154, 0.135, '#697d87')
      b.box(x, 0.693, s * 1.695, 0.427, 0.022, 0.156, edge)
      b.box(x, 0.616, s * 1.624, 0.354, 0.064, 0.013, '#2f4d63')
    }
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.311
    b.box(x, 0.222, 0, 0.112, 0.111, 0.859, '#493f39')
    b.box(x, 0.276, 0, 0.123, 0.018, 0.901, '#715136')
  }
}

export function shipyard(b: Structure) {
  drum(b, 0, 0, 0, 5.26, 0.127, '#273d48', 88)
  drum(b, 0, 0.127, 0, 5.244, 0.024, '#ceaa6e', 88)
  drum(b, 0, 0.151, 0, 5.204, 0.017, '#557574', 88)
  b.box(0, 0.175, 0, 9.627, 0.016, 2.368, '#776f68')
  for (const s of sides) {
    // Taper the quay flush into the round exhibition plinth.
    for (let i = 0; i < 34; i++) {
      const at = (n: number, y: number) => {
        const a = (n / 34 - 0.5) * tau * 0.269
        return v(5.165 * Math.sin(a), y, s * 5.165 * Math.cos(a))
      }
      const foot = v(0, 0.535, s * 3.293)
      b.quad(
        at(i, 0.163),
        at(i + 1, 0.163),
        at(i + 1, 0.535),
        at(i, 0.535),
        color('#595e62'),
        color('#8c9191'),
      )
      b.quad(foot, at(i, 0.535), at(i + 1, 0.535), foot, color('#a09f9e'))
    }
    hardstand(b, s)
    b.box(0, 0.365, s * 3.426, 7.556, 0.335, 0.274, '#afa99e')
  }
  aprons(b)
  const ship = carrier()
  ship.position.y = 0.575
  b.root.add(ship, goliath())
}

// A low multi-axle transporter and a stack of primed steel sections give
// the visitor a scale reference beside the moving gantry.
function hardstand(b: Structure, s: number) {
  for (let i = 0; i < 8; i++) {
    const x = -2.52 + i * 0.72
    const end = Math.sqrt(5.143 ** 2 - x * x)
    b.box(x, 0.539, (s * (end + 3.36)) / 2, 0.012, 0.008, end - 3.36, '#838486')
    b.box(x, 0.544, s * 3.493, 0.411, 0.009, 0.032, edge)
  }
  for (const i of [-15, 15]) {
    const k = i * 0.039
    b.box(0, 0.542, s * (3.969 + k), 4.121, 0.009, 0.012, ochre)
  }
  for (const direction of sides) {
    const x = direction * 2.081
    b.box(x, 0.54, s * 3.996, 0.028, 0.011, 1.126, ochre)
    for (let j = 0; j <= 6; j++) {
      const u = s * (3.61 + 0.124 * j)
      b.pole(
        v(x + 0.029 * direction, 0.548, u),
        v(x + 0.17 * direction, 0.548, u + 0.072 * s),
        0.023,
        0.023,
        ochre,
        4,
      )
    }
  }
  if (s < 0) {
    for (const [x, z] of [
      [-1.442, -3.944],
      [-0.119, -4.119],
      [1.337, -4.018],
    ]) {
      b.box(x, 0.581, z, 1.224, 0.079, 0.64, iron)
      for (let i = 0; i < 5; i++) {
        const y = 0.636 + i * 0.047
        b.box(x, y, z, 1.205, 0.037, 0.583, i % 2 ? '#8e3c28' : '#b65531')
        for (const k of sides) b.box(x + k * 0.397, y + 0.021, z, 0.048, 0.01, 0.617, iron)
      }
      for (let i = -2; i <= 2; i++) b.box(x + i * 0.276, 0.884, z, 0.032, 0.096, 0.571, '#b65d44')
    }
  } else {
    const z = 4.081
    for (let j = 0; j < 8; j++) {
      const x = -1.467 + j * 0.131
      for (const n of sides) {
        const out = z + n * 0.314
        b.pole(v(x, 0.592, z + n * 0.196), v(x, 0.592, out), 0.058, 0.058, coal, 10)
        b.pole(v(x, 0.592, out), v(x, 0.592, out + n * 0.011), 0.028, 0.028, steel, 8)
      }
    }
    b.box(-1.006, 0.686, z, 1.13, 0.098, 0.667, '#c74921')
    b.box(-1.006, 0.739, z, 1.136, 0.016, 0.678, ochre)
    b.box(-1.673, 0.662, z, 0.227, 0.18, 0.331, '#d74a23')
    b.box(-1.673, 0.764, z, 0.213, 0.054, 0.317, iron)
    for (const side of sides) {
      const q = z + side * 0.172
      b.pole(v(-1.466, 0.791, q), v(-0.541, 0.791, q), 0.064, 0.064, steel, 8)
      b.box(-1.005, 0.889, q, 0.962, 0.108, 0.138, '#a64a29')
    }
    for (let j = 0; j < 6; j++) {
      const x = 0.303 + j * 0.22
      b.box(x, 0.613, z, 0.094, 0.15, 0.667, iron)
      b.box(x, 0.69, z, 0.146, 0.023, 0.671, ochre)
    }
    b.box(0.857, 0.729, z, 1.414, 0.072, 0.616, '#964028')
    for (const side of sides) {
      const u = z + side * 0.293
      b.box(0.857, 0.842, u, 1.42, 0.233, 0.047, '#b76247')
      for (let j = 0; j < 8; j++)
        b.box(0.241 + j * 0.177, 0.858, u + side * 0.029, 0.036, 0.234, 0.031, '#803826')
      b.box(0.857, 0.971, u, 1.424, 0.03, 0.11, '#de8964')
    }
  }
}
