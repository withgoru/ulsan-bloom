import { Group, type Material, type Mesh } from 'three'
import { color, v } from './mesh.ts'
import { Form, plumage, type Section } from './anatomy.ts'
import { random } from '../world.ts'

// A feather narrows to a tip; staggered rows follow the folded wing.
function feather(form: Form, start: Section, end: Section, tint: string) {
  form.rings(5, 7, (i, a) => {
    const u = i / 5
    const w = (start[3] * (1 - u) + end[3] * u) * Math.sin(Math.PI * u) ** 0.5
    const at = v(
      start[0] + (end[0] - start[0]) * u,
      start[1] + (end[1] - start[1]) * u + Math.cos(a) * w,
      start[2] + (end[2] - start[2]) * u + Math.sin(a) * w * 0.26,
    )
    return [at, color(tint, 0.81 + u * 0.26 + 0.08 * Math.cos(a))]
  })
}

function neck(keys: Section[], material: Material) {
  const f = new Form()
  f.body(
    keys,
    (_x, up, _side, u) => color('#f6f6ea', 0.96 + 0.06 * Math.sin(u * 5) + 0.025 * up),
    20,
    5,
    true,
  )
  return f.model(material)
}

// The flight feathers, feet and breast stay planted. Two equal-topology
// neck poses interpolate between a folded S and the forward fishing strike.
export function egret() {
  const form = new Form(),
    skull = new Form(),
    material = plumage()
  for (const s of [-1, 1]) {
    const knee = v(-0.078 + s * 0.062, 0.273, s * 0.053)
    form.pole(v(0.103 * s, -0.057, 0.066 * s), knee, 0.009, 0.012, '#22262b', 10)
    form.pole(knee, v(0.055 * s, 0.553, 0.049 * s), 0.011, 0.018, '#2a3133', 10)
    form.ellipsoid(knee, 0.016, 0.024, 0.015, color('#505046'), 10, 6)
    form.pole(
      v(0.002 + s * 0.049, 0.45, 0.051 * s),
      v(0.019 + s * 0.053, 0.612, 0.059 * s),
      0.023,
      0.05,
      '#e8eae4',
      10,
    )
  }
  form.body(
    [
      [-0.418, 0.489, 0.002, 0.006],
      [-0.297, 0.54, 0.05, 0.084],
      [-0.165, 0.579, 0.098, 0.118],
      [-0.011, 0.61, 0.14, 0.141],
      [0.139, 0.647, 0.153, 0.134],
      [0.24, 0.691, 0.123, 0.106],
      [0.293, 0.731, 0.059, 0.067],
      [0.309, 0.73, 0, 0],
    ],
    '#f9faf3',
    32,
  )
  const rng = random(574)
  for (const s of [-1, 1]) {
    form.foil(
      [
        [0.21, -0.408, 0.614, 0.055 * s],
        [0.187, -0.343, 0.62, 0.098 * s],
        [0.116, -0.215, 0.646, 0.142 * s],
        [0.048, -0.05, 0.65, 0.152 * s],
      ],
      '#f5f3ed',
      false,
      0.19,
    )
    for (let i = 0; i < 14; i++) {
      const u = i / 13
      feather(
        form,
        [0.112 - 0.038 * u, 0.569 + 0.185 * u, (0.103 + 0.047 * Math.sin(u * Math.PI)) * s, 0.033],
        [-0.47 + u * 0.19, 0.452 + 0.168 * u + rng() * 0.008, (0.073 + 0.046 * u) * s, 0.009],
        i % 2 ? '#f5f7f4' : '#ecf1ef',
      )
    }
    for (let i = 0; i < 10; i++) {
      const u = i / 9
      feather(
        form,
        [0.182, 0.591 + u * 0.148, (0.091 + 0.024 * Math.sin(Math.PI * u)) * s, 0.031],
        [-0.193 + 0.047 * u, 0.516 + u * 0.177, (0.119 + 0.021 * Math.sin(u * Math.PI)) * s, 0.015],
        i % 2 ? '#fffdf6' : '#f4f6f3',
      )
    }
    for (let i = 0; i < 18; i++) {
      const u = rng()
      feather(
        form,
        [0.172, 0.742, 0.072 * s, 0.006],
        [-0.41 + 0.14 * u, 0.502 + 0.147 * u, (0.081 + rng() * 0.019) * s, 0.0004],
        '#fffcf0',
      )
    }
  }
  const stand: Section[] = [
    [0.153, 0.625, 0.126, 0.102],
    [0.234, 0.738, 0.085, 0.084],
    [0.262, 0.87, 0.053, 0.054],
    [0.213, 0.968, 0.039, 0.043],
    [0.164, 1.062, 0.037, 0.038],
    [0.175, 1.161, 0.041, 0.041],
    [0.243, 1.224, 0.042, 0.046],
    [0.342, 1.239, 0.05, 0.05],
  ]
  const strike: Section[] = [
    [0.153, 0.625, 0.126, 0.102],
    [0.282, 0.651, 0.085, 0.084],
    [0.382, 0.631, 0.054, 0.054],
    [0.47, 0.559, 0.039, 0.043],
    [0.526, 0.463, 0.037, 0.038],
    [0.56, 0.367, 0.041, 0.041],
    [0.576, 0.28, 0.042, 0.046],
    [0.59, 0.194, 0.05, 0.05],
  ]
  const throat = neck(stand, material),
    low = neck(strike, material)
  for (const key of ['position', 'normal'] as const)
    throat.geometry.morphAttributes[key] = [low.geometry.getAttribute(key)]
  throat.updateMorphTargets()
  skull.body(
    [
      [-0.106, -0.016, 0, 0],
      [-0.062, -0.004, 0.057, 0.053],
      [0.012, 0, 0.067, 0.064],
      [0.064, -0.006, 0.053, 0.049],
      [0.102, -0.018, 0.028, 0.03],
      [0.131, -0.023, 0, 0],
    ],
    '#fffdf0',
    28,
  )
  skull.body(
    [
      [0.051, -0.013, 0.012, 0.024],
      [0.109, -0.016, 0.022, 0.028],
      [0.237, -0.024, 0.012, 0.013],
      [0.366, -0.036, 0, 0],
    ],
    (x, h) => color(x > 0.326 ? '#473825' : h < -0.4 ? '#b17422' : h > 0.7 ? '#dda332' : '#ffbe38'),
    16,
  )
  for (const s of [-1, 1]) {
    skull.pole(v(0.046, -0.009, 0.05 * s), v(0.323, -0.036, 0.005 * s), 0.003, 0.001, '#533b1c', 6)
    skull.ellipsoid(v(0.064, 0.001, 0.045 * s), 0.038, 0.018, 0.012, color('#c8c55b'), 14, 6)
    skull.pole(v(0.112, -0.007, 0.026 * s), v(0.151, -0.009, 0.021 * s), 0.003, 0.001, '#553d21', 6)
    for (let i = 0; i < 4; i++)
      feather(
        skull,
        [-0.021, 0.059, 0.018 * s, 0.008],
        [-0.152 - 0.02 * i, 0.004 - i * 0.009, 0.032 * s, 0.0008],
        '#fdfcf5',
      )
  }
  skull.eye(0.039, 0.01, 0.058, 0.0135, '#ffcf36', 0.5)
  return { body: form.model(material), throat, head: skull.model(material) }
}

export function duck(drake: boolean) {
  const form = new Form(),
    head = new Form(),
    material = plumage()
  form.body(
    [
      [-0.421, 0.137, 0.005, 0.009],
      [-0.307, 0.095, 0.072, 0.093],
      [-0.14, 0.065, 0.131, 0.154],
      [0.032, 0.066, 0.139, 0.168],
      [0.18, 0.092, 0.132, 0.139],
      [0.278, 0.131, 0.09, 0.101],
      [0.308, 0.136, 0.014, 0.017],
    ],
    (x, u) =>
      color(
        drake
          ? x > 0.122
            ? '#723d2d'
            : x < -0.228
              ? '#252730'
              : u > -0.24
                ? '#c7bfad'
                : '#ddd8ca'
          : '#a77a49',
      ),
    32,
    6,
  )
  form.body(
    [
      [0.118, 0.154, 0.074, 0.066],
      [0.172, 0.201, 0.071, 0.086],
      [0.213, 0.243, 0.065, 0.069],
      [0.242, 0.279, 0.061, 0.06],
      [0.264, 0.315, 0.041, 0.053],
    ],
    (_x, _h, _s, t) => color(!drake ? '#91704c' : t > 0.7 ? '#133f37' : t < 0.58 ? '#793b28' : '#fcf8ed'),
    25,
    7,
    true,
  )
  const rng = random(2839)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const u = i / 7
      feather(
        form,
        [-0.175, 0.112, 0.09 * s, 0.028],
        [-0.452 + 0.052 * u, 0.158 + 0.026 * u, 0.097 * u * s, 0.005],
        drake ? '#272a30' : '#73563b',
      )
    }
    if (drake) form.pole(v(-0.344, 0.155, 0.022 * s), v(-0.354, 0.219, 0.015 * s), 0.015, 0.002, '#24232d', 7)
    for (let i = 0; i < 13; i++) {
      const u = i / 12
      const z = 0.17 - 0.062 * u * u
      feather(
        form,
        [0.092 - 0.029 * u, 0.069 + 0.118 * u, z * s, 0.025],
        [-0.267 - 0.051 * u, 0.118 + 0.06 * u, z * 0.64 * s, 0.01],
        drake ? '#a69e8e' : '#d4ad75',
      )
    }
    for (let i = 0; i < 7; i++) {
      const u = i / 6
      feather(
        form,
        [-0.092 + 0.065 * u, 0.11 + 0.058 * u, (0.165 - 0.013 * u) * s, 0.015],
        [-0.319 + 0.038 * u, 0.117 + 0.063 * u, (0.09 + 0.007 * u) * s, 0.005],
        i === 0 || i === 6 ? '#f9f3de' : i === 1 || i === 5 ? '#1b1b28' : '#314e91',
      )
    }
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 9; i++) {
        const u = i / 9,
          k = row / 5,
          x = 0.105 - 0.185 * u - 0.077 * k + rng() * 0.012,
          y = 0.069 + 0.108 * k + 0.033 * u + rng() * 0.008
        const z = (0.172 - 0.016 * u - 0.046 * k * k + 0.013 * Math.sin(u * 3)) * s
        const light = drake ? '#d7d1c3' : '#c79f6e'
        feather(form, [x, y, z, 0.017], [x - 0.082, y + 0.009, z - 0.009 * s, 0.012], light)
        feather(
          form,
          [x, y + 0.002, z + 0.002 * s, 0.011],
          [x - 0.057, y + 0.009, z - 0.009 * s, 0.008],
          drake
            ? ['#acaaa0', '#bcbbb0', '#968d81'][Math.floor(rng() * 3)]
            : ['#795632', '#58442f', '#8f6a43'][Math.floor(rng() * 3)],
        )
      }
    }
    if (!drake)
      for (let i = 0; i < 55; i++) {
        const a = rng() * 1.19,
          u = rng() * 0.8
        const x = 0.071 + 0.161 * Math.cos(a),
          y = 0.042 + u * 0.131,
          z = 0.165 * Math.sin(a) * s
        form.pole(v(x, y, z), v(x - 0.024, y + 0.006, z + 0.003 * s), 0.006, 0.001, '#593f2b')
      }
  }
  head.body(
    [
      [-0.116, 0.004, 0, 0],
      [-0.086, 0.009, 0.061, 0.052],
      [-0.038, 0.013, 0.091, 0.08],
      [0.031, 0.018, 0.089, 0.079],
      [0.08, 0.012, 0.063, 0.062],
      [0.105, -0.003, 0.034, 0.039],
      [0.119, -0.015, 0, 0],
    ],
    (x, h, s) => {
      if (drake)
        return color(
          h < -0.45 ? '#0d3131' : h > 0.61 ? '#123133' : s > 0 ? '#0c604d' : '#12564a',
          0.89 + 0.22 * Math.sin(23 * x + 3 * h),
        )
      const a = h - 0.1 - 0.8 * x
      return color(
        h > 0.76 ? '#4e3522' : Math.abs(a) < 0.14 ? '#422e21' : a > 0.13 && a < 0.4 ? '#ffe2ac' : '#ba9765',
      )
    },
    36,
    7,
  )
  head.body(
    [
      [0.057, 0.006, 0.013, 0.022],
      [0.094, 0.001, 0.023, 0.044],
      [0.148, -0.014, 0.015, 0.042],
      [0.202, -0.026, 0.012, 0.046],
      [0.228, -0.031, 0.007, 0.023],
      [0.231, -0.033, 0, 0],
    ],
    (x, h) =>
      color(x > 0.218 || h < -0.62 ? '#452e29' : drake ? '#e2ad33' : h > 0.86 ? '#5f4435' : '#d48142'),
    20,
  )
  for (const s of [-1, 1]) {
    head.pole(v(0.084, -0.014, 0.045 * s), v(0.201, -0.029, 0.046 * s), 0.0027, 0.001, '#503b2c')
    head.ellipsoid(v(0.124, 0.007, 0.027 * s), 0.011, 0.002, 0.004, color('#362f23'))
  }
  head.eye(0.044, 0.037, 0.075, 0.012, '#66442e', 0.75)
  return { body: form.model(material), head: head.model(material) }
}

export function swallow() {
  const form = new Form(),
    material = plumage(),
    dark = '#172334'
  form.body(
    [
      [-0.179, 0.001, 0, 0.002],
      [-0.11, 0, 0.026, 0.025],
      [0.021, -0.003, 0.05, 0.049],
      [0.093, 0.004, 0.041, 0.039],
      [0.119, 0.013, 0.017, 0.02],
    ],
    (x, h) => color(h < -0.03 ? (x > 0.073 ? '#a44328' : '#f4e1c4') : h > 0.74 ? '#233958' : dark),
    18,
    3,
  )
  form.body(
    [
      [0.079, 0.015, 0.011, 0.02],
      [0.12, 0.025, 0.043, 0.042],
      [0.159, 0.028, 0.033, 0.034],
      [0.18, 0.018, 0.005, 0.008],
    ],
    (x, h) => color(h < -0.24 || (x > 0.15 && h > 0.23) ? '#a64930' : dark),
    17,
  )
  form.eye(0.144, 0.032, 0.036, 0.007, '#30221e')
  form.pole(v(0.163, 0.023, 0), v(0.214, 0.016, 0), 0.013, 0.001, '#1e2229', 7)
  const wings: Mesh[] = []
  for (const s of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const u = j / 5
      form.foil(
        [
          [-0.067, -0.12, 0.008, 0.007],
          [-0.105, -0.183 - 0.033 * u, 0.008, s * (0.01 + u * 0.033)],
          [-0.174 - 0.09 * u, -0.177 - 0.131 * u, 0.013, s * (0.002 + u * 0.101)],
        ],
        u < 0.2 ? '#ded9bb' : dark,
        false,
        0.05,
        2,
      )
    }
    const wing = new Form()
    wing.foil(
      [
        [0.076, -0.084, 0.016, 0.019 * s],
        [0.088, -0.091, 0.051, 0.143 * s],
        [0.065, -0.073, 0.079, 0.215 * s],
        [-0.042, -0.13, 0.095, 0.354 * s],
        [-0.189, -0.191, 0.074, 0.485 * s],
      ],
      (u, t, h) => color(h < 0 && u < 0.35 ? '#746b68' : t > 0.7 ? dark : '#233650'),
      false,
      0.065,
      3,
    )
    for (let i = 0; i < 8; i++) {
      const u = i / 7
      wing.foil(
        [
          [0.047, -0.034, 0.067, 0.182 * s],
          [-0.022, -0.113, 0.082, (0.247 + 0.084 * u) * s],
          [-0.113 - 0.089 * u, -0.119 - 0.093 * u, 0.056, (0.287 + 0.206 * u) * s],
        ],
        i % 2 ? '#192943' : '#223149',
        false,
        0.057,
        2,
      )
    }
    wings.push(wing.model(material))
  }
  return { body: form.model(material), wings }
}

// Models of the same species share immutable buffers. Each individual has
// independent positions, morph weights, wing beats and timing.
export function individual(model: { body: Mesh }) {
  const group = new Group()
  const body = model.body.clone()
  group.add(body)
  return group
}
