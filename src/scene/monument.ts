// The north pedestal by the turquoise arch carries the raised-wing egret.
// Model it in profile (x right, y up, z toward the visitor) before placing it.
import { DoubleSide, Group, MeshBasicMaterial, type Vector3 } from 'three'
import { sheet } from '../canvas.ts'
import { random } from '../world.ts'
import { Form } from './anatomy.ts'
import { color, v } from './mesh.ts'
import type { Structure } from './structure.ts'

function granite() {
  const mat = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  mat.customProgramCacheKey = () => 'carved-granite'
  mat.onBeforeCompile = (s) => {
    const attrs = 'varying vec3 stonePt, stoneNormal;\n'
    s.vertexShader =
      attrs +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      stonePt=position;
      stoneNormal=mat3(modelMatrix)*normal;`,
      )
    s.fragmentShader =
      attrs +
      `
      float mineral(vec3 p){
        p=fract(floor(p)*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
    ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 n=normalize(stoneNormal)*(gl_FrontFacing?1.:-1.);
      float diffuse=max(0.,dot(n,normalize(vec3(-.69,1.,.46))));
      float grain=min(1.,.004/max(.00005,length(fwidth(stonePt))));
      float quartz=mineral(stonePt*235.);
      float mica=mineral(stonePt*477.);
      float d=1.+.085*(mineral(stonePt*78.)-.5);
      d+=grain*(.29*(quartz-.5)+.35*(mica-.5)-.34*step(.88,quartz));
      diffuseColor.rgb*=d*(.45+.24*n.y+.54*diffuse);
      diffuseColor.rgb+=vec3(.013,.018,.023)*(1.-diffuse);
    `,
      )
  }
  return mat
}

const pale = '#c9c9c5'
const stone = '#b5b4ae'
// Carved primary feathers are broad overlapping convex plates. Small changes
// in the raised edges cast distinct thin shadows even with flat light.
function feather(form: Form, a: Vector3, b: Vector3, r: number, bend: number, tone = 1) {
  const across = v(a.y - b.y, b.x - a.x, 0).normalize()
  form.rings(9, 8, (i, t) => {
    const u = i / 9
    const width = Math.max(0.001, Math.sin(Math.PI * u) ** 0.43 * r * (1.2 - u * 0.41))
    const p = a.clone().lerp(b, u)
    p.addScaledVector(across, Math.sin(Math.PI * u) * bend + Math.sin(t) * width)
    p.z += Math.cos(t) * width * 0.52
    return [
      p,
      color(
        pale,
        tone * ((0.82 + 0.18 * Math.sin(Math.PI * u)) * (0.68 + 0.32 * Math.abs(Math.cos(t)) ** 0.36)),
      ),
    ]
  })
}

function egret() {
  const group = new Group()
  const f = new Form()
  // Lower stone and a tapered brace joining the bird to the pedestal.
  const rng = random(211)
  f.rings(10, 26, (i, t) => {
    if (i === 10) return [v(0, 0.186, 0), color(stone)]
    const u = i / 9,
      r = 0.305 * (1 - u * 0.26 + (0.5 - rng()) * 0.09)
    return [
      v(
        Math.cos(t) * r,
        -0.009 + u * (0.165 + 0.066 * Math.cos(t)) + rng() * 0.015,
        0.17 * Math.sin(t) * (1 - u * 0.29),
      ),
      color(stone, 0.86 + rng() * 0.27),
    ]
  })
  f.body(
    [
      [-0.26, 0.058, 0.04, 0.07],
      [-0.17, 0.141, 0.05, 0.056],
      [-0.024, 0.218, 0.042, 0.034],
      [0.087, 0.3, 0.056, 0.062],
      [0.133, 0.405, 0.061, 0.086],
    ],
    stone,
    16,
    4,
    true,
  )
  f.body(
    [
      [0.19, 0.05, 0.08, 0.082],
      [0.172, 0.226, 0.078, 0.081],
      [0.116, 0.356, 0.079, 0.09],
      [0.043, 0.477, 0.04, 0.06],
    ],
    stone,
    18,
    5,
    true,
  )
  // Tail, breast, continuous bent neck, skull and upper mandible.
  f.body(
    [
      [0.298, 0.183, 0.001, 0.002],
      [0.249, 0.273, 0.04, 0.057],
      [0.151, 0.372, 0.072, 0.084],
      [0.052, 0.445, 0.107, 0.118],
      [-0.047, 0.486, 0.118, 0.107],
      [-0.127, 0.547, 0.084, 0.083],
      [-0.147, 0.631, 0.057, 0.054],
      [-0.108, 0.699, 0.045, 0.044],
      [-0.035, 0.761, 0.04, 0.039],
      [-0.011, 0.82, 0.043, 0.038],
      [-0.025, 0.876, 0.056, 0.048],
      [-0.067, 0.92, 0.056, 0.048],
      [-0.116, 0.945, 0.041, 0.033],
      [-0.17, 0.98, 0.018, 0.027],
      [-0.311, 1.084, 0.004, 0.003],
      [-0.319, 1.088, 0.001, 0.001],
    ],
    (_x, up, _s, u) => color(u > 0.805 ? '#b5b3a9' : pale, 0.95 + 0.056 * up),
    26,
    6,
    true,
  )
  f.body(
    [
      [-0.225, 0.45, 0.003, 0.008],
      [-0.207, 0.51, 0.028, 0.044],
      [-0.18, 0.575, 0.045, 0.067],
      [-0.15, 0.635, 0.026, 0.04],
    ],
    pale,
    16,
    4,
    true,
  )
  for (const s of [-1, 1]) {
    f.pole(v(-0.119, 0.933, 0.027 * s), v(-0.3, 1.072, 0.002 * s), 0.0055, 0.001, '#736f65', 6)
    f.ellipsoid(v(-0.06, 0.932, 0.047 * s), 0.014, 0.011, 0.005, color('#97958d'), 14, 7)
    f.ellipsoid(v(-0.061, 0.933, 0.051 * s), 0.006, 0.006, 0.002, color('#666962'), 12, 6)
    feather(f, v(-0.083, 0.5, 0.081 * s), v(0.263, 0.197, 0.043 * s), 0.063, -0.031, 0.92)
    feather(f, v(-0.082, 0.486, 0.089 * s), v(0.209, 0.229, 0.075 * s), 0.034, -0.034, 0.98)
    // Carve the folded shoulder, then let each rank of rounded feather
    // edges overlap the preceding one. Both faces are visible on the deck.
    const wing = new Form()
    wing.body(
      [
        [-0.083, 0.487, 0.012, 0.024],
        [-0.019, 0.546, 0.085, 0.044],
        [0.062, 0.601, 0.111, 0.047],
        [0.124, 0.76, 0.071, 0.026],
        [0.163, 0.833, 0.008, 0.004],
      ],
      stone,
      16,
      4,
      true,
    )
    for (const face of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8
        feather(
          wing,
          v(0.066 + 0.026 * t, 0.786 - 0.308 * t, 0.026 * face),
          v(0.46 - 0.2 * t ** 1.44, 0.941 - 0.404 * t, face * (0.011 + 0.007 * t)),
          0.038 + 0.007 * t,
          -0.031 - 0.006 * t,
          1.02 - 0.11 * t,
        )
      }
      for (let i = 0; i < 8; i++) {
        const t = i / 7
        feather(
          wing,
          v(-0.004 - 0.031 * t, 0.633 - 0.155 * t, 0.054 * face),
          v(0.215 - 0.08 * t ** 1.5, 0.874 - 0.373 * t, face * 0.04),
          0.038,
          -0.016,
          1.04 - 0.13 * t,
        )
      }
      for (let i = 0; i < 5; i++) {
        const t = i / 4
        feather(
          wing,
          v(-0.111, 0.559 - 0.088 * t, 0.043 * face),
          v(0.086 - 0.022 * t, 0.702 - 0.212 * t, 0.069 * face),
          0.038,
          -0.023,
          1.02 - 0.075 * t,
        )
      }
    }
    const m = wing.model(granite())
    m.position.set(0.08, 0, 0.051 * s)
    m.rotation.y = -s * 0.33
    // Attach both wings to the shoulder before orienting the whole sculpture.
    group.add(m)
  }
  group.add(f.model(granite()))
  return group
}

function pedestal() {
  const f = new Form()
  // Granite block with a sloping shoulder, a bevel and a low projecting foot.
  const rows = [
    [0, 0.366, 0.475],
    [0.065, 0.366, 0.475],
    [0.094, 0.342, 0.448],
    [0.095, 0.301, 0.403],
    [0.193, 0.298, 0.399],
    [1.146, 0.246, 0.288],
    [1.17, 0.23, 0.273],
  ]
  for (let j = 1; j < rows.length; j++) {
    const ring = ([y, w, d]: number[]) => {
      const r = 0.017
      return [
        [w - r, d],
        [-w + r, d],
        [-w, d - r],
        [-w, -d + r],
        [-w + r, -d],
        [w - r, -d],
        [w, -d + r],
        [w, d - r],
      ].map(([x, z]) => v(x, y, z))
    }
    const a = ring(rows[j - 1]),
      b = ring(rows[j])
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8
      f.quad(a[i], a[k], b[k], b[i], color(j <= 3 ? '#aaa9a0' : '#ccccc7'))
    }
  }
  f.quad(
    v(-0.23, 1.17, 0.263),
    v(0.23, 1.17, 0.263),
    v(0.23, 1.17, -0.263),
    v(-0.23, 1.17, -0.263),
    color(pale),
  )
  // Recessed bamboo relief on the two sides.
  for (const s of [-1, 1]) {
    const relief = (u: number, y: number, d = 0) => v((0.308 - y * 0.054 + d) * s, y, u)
    const face = [relief(-0.25, 0.29), relief(0.256, 0.29), relief(0.19, 1.055), relief(-0.176, 1.055)]
    if (s < 0) face.reverse()
    f.quad(face[0], face[1], face[2], face[3], color('#908e83'))
    for (let i = 0; i < 3; i++) {
      const culm = (y: number) =>
        relief((i - 1) * (0.134 - 0.057 * y) + Math.sin(y * 3 + i) * 0.025, y, 0.009)
      for (let j = 0; j < 4; j++) {
        const y = 0.3 + j * 0.18
        f.pole(culm(y), culm(y + 0.18), 0.017, 0.012, pale, 8)
        f.pole(culm(y + 0.17), culm(y + 0.18), 0.021, 0.019, stone, 8)
        if (j === 0) continue
        for (const sign of [-1, 1]) {
          const tip = culm(y + 0.04)
          tip.z += 0.083 * sign
          const a = culm(y + 0.16)
          f.pole(a, tip, 0.014, 0.002, pale, 8)
        }
      }
    }
  }
  return f.model(granite())
}

export function monument(m: Structure, x: number, z: number) {
  const base = pedestal()
  base.position.set(x, 0.027, z)
  base.rotation.y = -Math.PI / 2
  const bird = egret()
  bird.position.y = 1.162
  base.add(bird)
  m.root.add(base)
  const c = sheet(256, 888)
  c.fillStyle = '#1c2429'
  c.fillRect(0, 0, 256, 888)
  c.strokeStyle = '#88877d'
  c.lineWidth = 6
  c.strokeRect(3, 3, 250, 882)
  c.font = '160px Yeon, GardenSans'
  c.textAlign = 'center'
  c.fillStyle = '#f4f0dc'
  Array.from('십리대밭교').forEach((t, i) => c.fillText(t, 128, 149 + i * 162))
  const plaque = m.panel(c.canvas, x - 0.349, 0.683, z, 0.306, 0.893, -Math.PI / 2)
  plaque.rotation.order = 'YXZ'
  plaque.rotation.x = -0.115
}
