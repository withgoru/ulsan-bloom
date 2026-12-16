import { Group, type Mesh } from 'three'
import { Form, plumage, profile, type Section } from './anatomy.ts'
import { color, v } from './mesh.ts'
import { clamp, random } from '../world.ts'

// Upriver autumn colours. A hooked snout, adipose fin, forked caudal fin
// and olive/mauve bars distinguish the salmon from a generic jumping fish.
export function salmon() {
  const f = new Form()
  const spine: Section[] = [
    [-0.426, 0, 0.037, 0.019],
    [-0.33, 0.002, 0.055, 0.037],
    [-0.204, 0.004, 0.085, 0.052],
    [-0.048, 0.012, 0.117, 0.074],
    [0.108, 0.017, 0.133, 0.085],
    [0.21, 0.015, 0.127, 0.081],
    [0.297, 0.01, 0.099, 0.069],
    [0.39, 0.003, 0.068, 0.052],
    [0.472, 0.002, 0.039, 0.028],
    [0.51, -0.003, 0.021, 0.014],
    [0.516, -0.014, 0, 0],
  ]
  f.body(
    spine,
    (x, h) => {
      const bar = 0.42 + 0.51 * Math.sin(34 * x + h * 1.21 + Math.sin(h * 5 + 13 * x) * 0.41)
      const back = color('#244740').lerp(color('#636548'), bar)
      const flank = color('#a37e63').lerp(color('#983a3c'), bar)
      const tint = back.lerp(flank, clamp(1.08 - h * 1.36, 0, 1))
      tint.lerp(color('#edcdb2'), clamp(-h * 1.8 - 0.43, 0, 1))
      if (x > 0.28) tint.lerp(color(h > -0.17 ? '#395047' : '#b4a683'), clamp((x - 0.28) * 18, 0, 1))
      return tint
    },
    44,
    10,
  )
  const fin = (u: number, s: number) => color('#834734', 1 - 0.39 * u + 0.26 * Math.sin(44 * s))
  f.foil(
    [
      [0.131, -0.083, 0.121, 0],
      [0.078, -0.069, 0.157, 0],
      [0.006, -0.086, 0.202, 0],
      [-0.041, -0.061, 0.209, 0],
    ],
    fin,
    true,
    0.04,
  )
  f.foil(
    [
      [-0.234, -0.323, 0.061, 0],
      [-0.274, -0.305, 0.099, 0],
      [-0.301, -0.302, 0.109, 0],
    ],
    '#5a4639',
    true,
  )
  f.foil(
    [
      [-0.142, -0.285, -0.051, 0],
      [-0.241, -0.285, -0.105, 0],
      [-0.312, -0.312, -0.141, 0],
    ],
    fin,
    true,
    0.041,
  )
  const points = profile(spine, 12)
  const rng = random(74582)
  for (const side of [-1, 1]) {
    f.foil(
      [
        [-0.373, -0.538, 0, 0],
        [-0.432, -0.566, 0.058 * side, 0],
        [-0.497, -0.614, 0.118 * side, 0],
        [-0.613, -0.624, 0.151 * side, 0],
      ],
      (u, s) => color('#65392d', 1.1 - 0.45 * u + 0.21 * Math.cos(52 * s + 4 * u)),
      true,
      0.096,
    )
    f.foil(
      [
        [0.253, 0.151, -0.03, 0.057 * side],
        [0.13, 0.092, -0.081, 0.103 * side],
        [0.044, 0.04, -0.097, 0.121 * side],
      ],
      fin,
      false,
      0.089,
    )
    f.foil(
      [
        [0.01, -0.125, -0.087, 0.044 * side],
        [-0.094, -0.153, -0.116, 0.057 * side],
        [-0.18, -0.181, -0.118, 0.066 * side],
      ],
      fin,
    )
    f.pole(v(0.368, -0.018, 0.055 * side), v(0.505, -0.012, 0.018 * side), 0.005, 0.004, '#291e24', 8)
    f.pole(v(0.372, -0.023, 0.047 * side), v(0.507, -0.016, 0.012 * side), 0.015, 0.007, '#b7a683', 8)
    f.pole(v(0.507, -0.017, 0.012 * side), v(0.525, 0.006, 0.006 * side), 0.007, 0.001, '#82714f', 8)
    for (let t = 0; t < 1.98; t += 0.1) {
      const gill = (a: number) =>
        v(0.31 - 0.038 * Math.sin(a), 0.009 + 0.092 * Math.cos(a + 0.54), side * 0.078 * Math.sin(a + 0.54))
      f.pole(gill(t), gill(t + 0.104), 0.0036, 0.003, '#3b322c', 6)
    }
    for (let i = 0; i < 104; i++) {
      const [x, y, h, w] = points[Math.floor(rng() * 83)]
      const a = 0.1 + rng() * 1.4,
        r = 0.0015 + 0.0048 * rng()
      f.ellipsoid(
        v(x, y + h * Math.cos(a), side * w * Math.sin(a)),
        r * 1.37,
        r * 0.78,
        r * 0.7,
        color('#1d2825'),
        5,
        3,
      )
    }
  }
  f.eye(0.358, 0.032, 0.057, 0.016, '#ffcd68', 0.68)
  const mesh = f.model(plumage(true))
  const base = mesh.geometry.getAttribute('position')
  mesh.geometry.morphAttributes.position = [-1, 1].map((side) => {
    const bend = base.clone()
    for (let i = 0; i < bend.count; i++) {
      const u = clamp((0.16 - base.getX(i)) / 0.8, 0, 1)
      bend.setZ(i, base.getZ(i) + side * 0.198 * u ** 2.7)
      bend.setX(i, base.getX(i) + 0.039 * u ** 3.7)
    }
    return bend
  })
  mesh.updateMorphTargets()
  return mesh
}

export function swimmer(model: Mesh) {
  const group = new Group(),
    fish = model.clone()
  group.add(fish)
  return {
    group,
    flex(wave: number) {
      fish.morphTargetInfluences![0] = Math.max(-wave, 0)
      fish.morphTargetInfluences![1] = Math.max(wave, 0)
      fish.rotation.x = 0.31 * wave
    },
  }
}
