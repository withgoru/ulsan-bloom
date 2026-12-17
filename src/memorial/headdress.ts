import { DoubleSide, MeshStandardMaterial, Group, type Vector3 } from 'three'
import { Batch, color, tau, v } from '../scene/mesh.ts'
import { random } from '../world.ts'
import { bell, point } from './sculpt.ts'

// A sheet of folded silk is thin enough to catch light on both sides. Group
// the whole spray in two draw calls, including the undersides of the petals.
function silk(b: Batch, roughness: number) {
  const part = b.build(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness }))
  part.geometry.computeVertexNormals()
  return part
}

function leaf(b: Batch, base: Vector3, end: Vector3, width: number, roll: number, far: boolean) {
  const axis = end.clone().sub(base).normalize()
  const across = axis
    .clone()
    .cross(v(0, 0, 1))
    .normalize()
    .applyAxisAngle(axis, roll)
  const normal = across.clone().cross(axis)
  const rows = far ? 6 : 14
  b.rings(rows, far ? 6 : 14, (j, a) => {
    const u = j / rows
    const w = Math.cos(a),
      crease = Math.abs(w)
    const spread = (0.035 + Math.sin(u * Math.PI) ** 0.88) * (1 + 0.073 * Math.cos(Math.PI * j))
    const p = base
      .clone()
      .lerp(end, u)
      .addScaledVector(across, width * spread * w + 2.7 * Math.sin(7 * u))
      .addScaledVector(
        normal,
        width * spread * (0.53 - 0.38 * crease + 0.1 * Math.sin(a)) + Math.sin(u * tau) * 3.4,
      )
    const hue = color(
      width > 13 ? '#2f502d' : '#173b29',
      (0.6 + u * 0.65) * (1 + 0.065 * Math.sin(41 * u + 3 * w)),
    )
    if (crease < 0.26) hue.lerp(color('#799153'), 0.27)
    return [p, hue]
  })
}

function peony(petals: Batch, leaves: Batch, side: number, rand: () => number, far: boolean) {
  const cx = 125 * side
  const start = point(cx, 214, 70)
  const crown = point(cx - 12 * side, 219, 39)
  for (const [dx, dy, w, roll] of [
    [-45, -81, 22, 0.23],
    [14, -91, 16, -0.1],
    [65, -65, 21, -0.46],
    [51, 54, 20, 0.63],
    [16, 98, 23, -0.3],
    [-34, 51, 17, 0.26],
  ]) {
    leaf(leaves, crown, point(cx + side * dx, 213 + dy, 35 + 6 * rand() - dx * 0.45), w, side * roll, far)
  }
  const z = v(0.52 * side, -0.09, 0.85).normalize()
  const across = v(z.z, 0, -z.x).normalize()
  const up = z.clone().cross(across)
  leaves.pole(crown, start, 8, 13, '#66212f', 7)
  const local = (x: number, y: number, d: number) =>
    start.clone().addScaledVector(z, d).addScaledVector(across, x).addScaledVector(up, y)
  petals.ellipsoid(local(0, 0, 8), 31, 39, 18, color('#90112c'), far ? 8 : 14, far ? 4 : 9)
  for (let layer = 0; layer < 3; layer++) {
    const n = 6 - layer
    for (let i = 0; i < n; i++) {
      const angle = (tau * (i + 0.18 * rand())) / n + 1.96 * layer + side * 0.29
      const ripple = rand() * tau,
        tilt = rand() - 0.5
      const reach = 59 - 13 * layer + 6 * (rand() - 0.5)
      const tint = color(['#b20b35', '#cc123d', '#c4132e'][layer], 0.78 + rand() * 0.35)
      const rows = far ? 4 : 10
      petals.rings(rows, far ? 8 : 24, (j, a) => {
        const t = j / rows,
          w = Math.cos(a)
        const edge = Math.sin(Math.PI * 0.657 * t)
        const radius = (1.7 + t * reach) * (1 - 0.047 * t * t * Math.cos(7 * w + ripple))
        const r = radius * (1 - 0.31 * t * w * w)
        const lateral = w * (0.04 + Math.pow(edge, 0.71)) * (31 - 6.2 * layer)
        const roll = 0.72 * Math.sin(a) + t * (7 * w * w + tilt * 16 * w + 2.6 * Math.sin(10 * w + ripple))
        const d = 1 + 5 * layer + t * (15 + 11 * layer) - 5 * Math.sin(Math.PI * t) + roll
        const p = local(
          r * Math.cos(angle) - lateral * Math.sin(angle),
          r * Math.sin(angle) + lateral * Math.cos(angle),
          d,
        )
        const bright = (0.35 + 0.66 * t) * (1 + 0.07 * Math.sin(22 * w - 3 * t + ripple))
        return [p, color(tint, bright).lerp(color('#f45472'), t ** 6 * 0.13)]
      })
    }
  }
  // Fine golden filaments sit above the darker flower heart.
  if (far) {
    petals.ellipsoid(local(0, 0, 45), 15, 13, 8, color('#ffd045'), 8, 4)
    return
  }
  for (let i = 0; i < 47; i++) {
    const a = i * 2.39996,
      l = Math.sqrt(i / 47)
    const x = l * Math.cos(a),
      y = l * Math.sin(a)
    const end = local((10 + rand() * 6) * x, 14 * y, 44 + rand() * 8 - 7 * l)
    petals.pole(local(8 * x, 8 * y, 18), end, 1, 1.2, '#f6ad22', 4)
    petals.ellipsoid(end, 1.93, 2.43, 2.4, color(i % 3 ? '#ffd23c' : '#ffec88'), 6, 4)
  }
}

function peach(b: Batch, at: Vector3, r: number, spin: number, far: boolean) {
  const rows = far ? 6 : 15
  b.rings(rows, far ? 8 : 24, (j, a) => {
    const t = j / rows,
      lat = (t - 0.5) * Math.PI,
      x = Math.cos(a),
      z = Math.sin(a)
    const shape = Math.cos(lat) * r * (1 + 0.13 * Math.sin(lat))
    const crease = bell(x, 0.16) * Math.max(z, 0) ** 2
    const p = v(x * shape, Math.sin(lat) * r * (1.07 - 0.1 * t ** 8), z * shape * (1 - 0.09 * crease))
    p.applyAxisAngle(v(0, 1, 0), spin)
    const skin = color('#fff2de', 0.83 + 0.19 * t - 0.13 * crease)
    return [p.add(at), skin.lerp(color('#f3b188'), 0.32 * bell(t, 0.15))]
  })
}

export function headdress(root: Group, far: boolean) {
  const blooms = new Batch(),
    spray = new Batch(),
    rand = random(183443)
  for (const s of [-1, 1]) peony(blooms, spray, s, random(584 + s), far)
  const twig = [
    [-133, 210, 37],
    [-125, 125, 28],
    [-97, 88, 19],
    [-46, 60, 5],
    [-9, 40, -12],
    [27, 35, -18],
    [58, 48, -9],
    [96, 83, 1],
    [122, 136, 14],
    [135, 205, 35],
  ]
  const nodes = twig.map(([x, y, z]) => point(x, y, z))
  for (let i = 1; i < nodes.length; i++) spray.pole(nodes[i - 1], nodes[i], 2.36, 2.24, '#515832', 7)
  for (const [i, x, y, z, r] of [
    [1, -123, 145, 37, 19],
    [2, -117, 108, 20, 20],
    [3, -77, 83, 14, 19],
    [4, -36, 65, -3, 18],
    [5, 13, 45, -6, 19],
    [6, 54, 68, 1, 19],
    [7, 105, 76, -3, 20],
    [8, 125, 151, 26, 18],
  ]) {
    const center = point(x, y, z)
    spray.pole(nodes[i], center, 2.8, 1.9, '#6b502f')
    peach(spray, center, r, rand() * 2.4 - 1.2, far)
  }
  for (const [i, x, y, z, w] of [
    [1, -170, 68, 16, 8],
    [1, -204, 57, 9, 10],
    [2, -68, 118, 35, 9],
    [3, 11, 104, 37, 13],
    [4, 38, 22, 27, 11],
    [5, -27, 3, 8, 7],
    [6, 25, 18, -21, 8],
    [8, 89, 87, 33, 10],
    [8, 169, 38, 29, 10],
    [8, 192, 97, 19, 9],
  ])
    leaf(spray, nodes[i], point(x, y, z), w, rand() * 1.2 - 0.6, far)
  const pin = new Group()
  pin.name = 'blossoms'
  pin.position.copy(point(0, 208, 24))
  for (const layer of [silk(spray, 0.72), silk(blooms, 0.63)]) {
    layer.position.copy(pin.position).negate()
    pin.add(layer)
  }
  root.add(pin)
}
