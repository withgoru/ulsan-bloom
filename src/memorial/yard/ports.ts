import { Group } from 'three'
import { random } from '../../world.ts'
import { color, v } from '../../scene/mesh.ts'
import { Structure } from '../../scene/structure.ts'
import { drum } from '../craft.ts'
import { craneX, gauge, goliath, railTop } from './goliath.ts'
import { assembly, coal, edge, iron, sides, steel, white } from '../steel.ts'

// Evocations of two waterfronts, rather than a second navigable map.
// A rail yard and a slipway establish scale below the travelling crane.
function shop(b: Structure, x: number, z: number, w: number, h: number, d: number, brick: boolean) {
  const red = brick ? '#96573d' : '#788c9a'
  b.box(x, h / 2, z, w, h, d, red)
  b.box(x, h, z, w + 0.074, 0.047, d + 0.073, brick ? '#484c51' : '#d4dde2')
  const left = x - w / 2
  const n = Math.max(2, Math.floor(d / 0.281))
  for (let k = 0; k < n; k++) {
    const center = z + (k + 0.5 - n / 2) * (d / n)
    b.box(left - 0.017, h * 0.54, center, 0.036, 0.8 * h, 0.039, brick ? '#b9764f' : white)
    b.box(left - 0.021, h * 0.706, center + (d / n) * 0.424, 0.011, 0.164 * h, (d / n) * 0.644, '#364557')
    b.box(left - 0.031, h * 0.74, center + (d / n) * 0.424, 0.009, 0.009, (d / n) * 0.646, steel)
  }
  for (const s of sides) {
    b.box(x, h * 0.374, z + s * (d / 2 + 0.012), w * 0.697, 0.742 * h, 0.023, '#354351')
    b.box(x, h * 0.824, z + s * (d / 2 + 0.01), w * 0.91, 0.027, 0.034, white)
  }
}

function harbourCrane(b: Structure, x: number, z: number, h: number, paint: string) {
  const axis = v(1, 0, 0)
  const joint = v(x, h * 0.61, z),
    end = v(x, h, z - h * 0.712),
    heel = v(x, h * 0.84, z + 0.25 * h)
  for (const s of sides) {
    for (const k of sides) b.girder([v(x + 0.215 * s, 0, z + 0.195 * k), joint], axis, 0.052, 0.058, paint)
    const offset = v(0.038 * s, 0, 0)
    b.pole(joint.clone().add(offset), end.clone().add(offset), 0.013, 0.008, paint, 4)
    b.pole(joint.clone().add(offset), heel.clone().add(offset), 0.021, 0.018, paint, 4)
    b.pole(heel.clone().add(offset), end.clone().add(offset), 0.006, 0.006, iron, 3)
  }
  b.box(x, joint.y, z, 0.28, 0.236, 0.426, paint)
  b.box(x - 0.084, joint.y + 0.105, z - 0.195, 0.179, 0.162, 0.13, white)
  b.box(x - 0.084, joint.y + 0.114, z - 0.2, 0.193, 0.084, 0.134, coal)
  for (let i = 0; i < 13; i++) {
    const a = joint.clone().lerp(end, i / 13)
    const c = joint.clone().lerp(end, (i + 1) / 13)
    a.x += i % 2 ? 0.038 : -0.038
    c.x += i % 2 ? -0.038 : 0.038
    b.pole(a, c, 0.008, 0.008, paint, 3)
  }
  b.pole(end, v(x, h * 0.49, end.z), 0.006, 0.006, iron, 3)
  b.box(x, h * 0.489, end.z, 0.051, 0.086, 0.045, iron)
}

function city(b: Structure, sweden: boolean) {
  const rand = random(sweden ? 1974 : 2003)
  b.box(19, 0.156, 0, 9.9, 0.521, 79, '#555864')
  for (let j = -16; j <= 16; j++) {
    const z = j * 1.341
    const h = sweden ? 0.55 + rand() * 1.13 : 0.78 + rand() * 2.57
    const x = 16 + rand() * 1.734
    b.box(x, h / 2 + 0.38, z, 1.813, h, 1.252, sweden ? '#9d877b' : '#b5bfc5')
    b.box(x, h + 0.41, z, 1.854, 0.074, 1.308, '#687387')
    for (let y = h + 0.198; y > 0.609; y -= 0.236) b.box(x - 0.911, y, z, 0.022, 0.106, 1.211, '#586879')
    if (j % 4 === 0) harbourCrane(b, 14.4, z, 1.7 + 1.9 * rand(), sweden ? '#526c78' : '#d3882c')
    if (!sweden) {
      const r = 3 + rand() * 3.4
      b.ellipsoid(v(23 + rand() * 6, 0, z * 1.67), r, 1.8 + rand() * 3.46, r * 1.38, color('#526f6c'), 16, 7)
    }
  }
  for (const [i, z] of [-8.8, -8.5, 6.63].entries()) {
    const h = 2.23 + 0.672 * i
    drum(b, 13.82, 0, z, 0.138, h, sweden ? '#9a5c42' : '#888f9c', 10, 0.079)
    for (let j = 0; j < 3; j++)
      drum(b, 13.82, h - 0.461 + j * 0.178, z, 0.099, 0.095, sweden ? '#b69a85' : '#e17d54', 10)
  }
}

function quay(b: Structure, old: boolean) {
  for (const s of sides) {
    const z = gauge * s
    b.box(3.68, 0.131, s * 4.967, 11.9, 0.788, 6.324, '#737e85')
    b.box(3.68, 0.531, s * 4.967, 11.87, 0.022, 6.291, old ? '#a59e92' : '#acabaa')
    b.box(3.79, 0.556, z, 11.57, 0.058, 0.102, iron)
    b.box(3.79, railTop, z, 11.566, 0.008, 0.045, steel)
    b.box(3.79, 0.545, z + 0.738 * s, 11.61, 0.007, 0.035, white)
    for (let j = -5; j < 24; j++) {
      const x = j * 0.39
      b.box(x, 0.268, s * 1.79, 0.063, 0.46, 0.065, '#3c4147')
      b.box(x, 0.487, s * 1.756, 0.089, 0.063, 0.116, '#e4a931')
      b.box(x, 0.546, z - 0.56 * s, 0.212, 0.007, 0.022, edge)
      if (j % 4 === 0) {
        drum(b, x, 0.538, 1.93 * s, 0.039, 0.047, iron, 7)
        drum(b, x, 0.584, 1.93 * s, 0.049, 0.018, coal, 7)
        b.box(x, 0.702, s * 4.1, 0.65, 0.317, 0.364, j % 3 === 0 ? '#b4b5a7' : '#66777d')
      }
    }
    for (let j = 0; j < 5; j++) shop(b, j * 2.12 + 0.31, s * 5.466, 2.02, 0.84 + (j % 2) * 0.28, 1.87, old)
    harbourCrane(b, 7.957, s * 2.432, 2.98 + 0.73 * s, old ? '#4c7579' : '#d58b2c')
  }
  // Join the waterfront to the sheds. The rail bed and service road
  // continue behind the crane even at the highest orbit angle.
  b.box(13.235, 0.11, 0, 3.382, 0.655, 22.4, '#76797a')
  b.box(12.714, 0.441, 0, 1.397, 0.023, 22.44, '#646169')
  for (let j = -16; j < 17; j++) b.box(12.73, 0.456, j * 0.671, 0.029, 0.011, 0.385, white)
  for (const side of sides) {
    b.box(7.529, 0.156, side * 9.228, 5.471, 0.66, 2.694, '#797d80')
    for (let i = 0; i < 3; i++) shop(b, 5.89 + 1.639 * i, side * 9.133, 1.588, 0.976, 1.94, old)
    for (let j = -5; j < 14; j++) {
      const x = j * 0.439 + 0.31,
        z = side * 7.265
      b.box(x, 0.548, z, 0.237, 0.009, 0.032, white)
      if (j % 3 === 0) b.box(x, 0.602, side * 7.813, 0.71, 0.119, 0.382, old ? '#785445' : '#556477')
    }
    for (const off of [-0.061, 0.061]) b.box(7.619, 0.562, side * 3.345 + off, 8.441, 0.027, 0.026, iron)
  }
  b.box(10.36, 0.2, 0, 2.61, 0.611, 21, '#77777d')
  shop(b, 10.421, -0.44, 2.301, 1.552, 5.952, old)
  if (!old) {
    // A transverse section of a ship under construction on a land berth.
    // The ribs and scaffolds distinguish it from the complete vessel at sea.
    b.box(3.68, 0.212, 0, 11.951, 0.525, 3.62, '#7e7e7e')
    for (let i = 0; i < 9; i++) b.box(i * 0.377 + 0.212, 0.608, 0, 0.153, 0.28, 1.91, coal)
  }
}

function block() {
  const b = new Structure()
  // A curved double bottom in primer, resting on the keel blocks at t = 0.
  b.box(craneX, 0.792, 0, 3.156, 0.087, 2.236, '#7a301e')
  for (let i = 0; i < 9; i++) {
    const x = craneX + (i - 4) * 0.377
    b.box(x, 0.859, 0, 0.06, 0.072, 2.403, '#d47849')
    for (const side of sides) {
      const rib = [
        v(x, 0.817, side * 1.105),
        v(x, 0.966, side * 1.315),
        v(x, 1.116, side * 1.384),
        v(x, 1.549, side * 1.39),
      ]
      b.girder(rib, v(1, 0, 0), 0.06, 0.071, '#d68a5d')
      if (i < 8) {
        const next = v(0.377, 0, 0)
        for (let k = 1; k < rib.length; k++) {
          const a = rib[k - 1],
            c = rib[k]
          b.quad(
            a,
            c,
            c.clone().add(next),
            a.clone().add(next),
            color(i % 3 ? '#952f20' : '#a33b27'),
            color('#b44328'),
          )
        }
      }
    }
  }
  for (const z of [-1, -0.62, -0.24, 0.24, 0.62, 1]) b.box(craneX, 0.9, z, 3.106, 0.058, 0.029, '#bd6038')
  for (const side of sides) {
    b.box(craneX, 1.543, side * 1.398, 3.127, 0.048, 0.129, '#d08452')
    for (const s of sides) {
      const at = v(craneX + 1.058 * s, 1.594, side * 1.397)
      b.box(at.x, at.y, at.z, 0.109, 0.137, 0.057, '#f2b443')
      b.pole(at, v(craneX, 2.212, side * 1.82), 0.013, 0.013, iron, 6)
    }
  }
  return assembly(b, 'lifted')
}

export function harbour(old: boolean) {
  const b = new Structure()
  city(b, old)
  quay(b, old)
  const dock = new Group()
  dock.add(assembly(b, 'waterfront'))
  if (old) dock.add(goliath(true))
  else dock.add(block())
  dock.position.x = -craneX
  return dock
}
