import { DoubleSide, MeshBasicMaterial, type Scene } from 'three'
import { dot, type Pen } from '../canvas.ts'
import { trees } from '../walk.ts'
import { clamp, random } from '../world.ts'
import { Batches, color, tau, v } from './mesh.ts'
import { shadow } from './terrain.ts'
import { woodland } from './woodland.ts'

// Tree bases also drive collision and routing. Shape a different crown around
// each of the existing bases without advancing the bamboo placement sequence.
export function broadleaves(scene: Scene, floor: Pen, leaves: Batches, detail: Batches, crowns: Batches) {
  const trunks = new Batches(18),
    twigs = new Batches(12)
  for (const [id, { x, z, size, kind }] of trees.entries()) {
    const rand = random(21091 + id * 697)
    const conifer = kind === 'spire',
      weeping = kind === 'round' && (id % 6 === 1 || (x > 220 && x < 234))
    const crown =
      kind === 'blossom'
        ? '#e9a49d'
        : weeping
          ? '#95b653'
          : ['#9eb852', '#729954', '#92b756', '#698e45', '#70a451'][id % 5]
    const h = size * (1.03 + rand() * 0.25)
    const breadth = (conifer ? 0.228 : 0.44 + rand() * 0.17) * h
    const base = clamp(size * 0.04, 0.14, 0.235)
    const bark = color(['#eee7d8', '#dad9d6', '#e8e2cf'][id % 3], 0.87 + rand() * 0.22)
    const wood = trunks.at(x, z),
      tips = twigs.at(x, z)
    const spread = rand() * tau
    const lean = v((rand() - 0.5) * 0.14, 0, (rand() - 0.5) * 0.14)
    const along = (t: number) =>
      v(x + 0.063 * Math.sin(t * 7) * t, h * t, z + 0.114 * Math.cos(t * 8) * t).addScaledVector(
        lean,
        t * t * h,
      )
    const start = clamp(1.67 / h, 0.26, 0.49)
    const top = along(0.89)
    wood.branch(
      [
        [along(-0.016), base * 1.55],
        [along(0.025), base * 1.23],
        [along(0.113), base * 0.95],
        [along(start), base * 0.85],
        [along(start + 0.104), base * 0.68],
        [along(0.67), base * 0.45],
        [top, 0.025],
      ],
      bark,
      11,
      rand(),
    )
    for (let k = 0; k < 7; k++) {
      const a = spread + k * 2.4
      const foot = v(Math.cos(a), 0, Math.sin(a))
      tips.branch(
        [
          [along(0.09), base * 0.62],
          [along(0.018).addScaledVector(foot, 0.225), 0.102],
          [along(-0.012).addScaledVector(foot, 0.38 + rand() * 0.47), 0.022],
        ],
        bark,
        5,
        rand(),
      )
    }
    const limbs = conifer ? 15 : 9
    for (let j = 0; j <= limbs; j++) {
      const u = j / limbs
      const az = spread + j * 2.4 + rand() * 0.25
      const dir = v(Math.cos(az), 0, Math.sin(az))
      const side = v(-dir.z, 0, dir.x)
      const origin = along(start + (0.765 - start) * u)
      const reach =
        j === limbs ? 0 : breadth * (0.58 + rand() * 0.28) * (conifer ? 1 - u * 0.77 : 1 - u ** 3 * 0.74)
      const loft = conifer ? 0.41 + u * 0.55 : 0.615 + u * 0.31 + rand() * 0.096
      const center = along(loft).addScaledVector(dir, reach * 0.83)
      const join = origin
        .clone()
        .lerp(center, 0.39)
        .addScaledVector(side, (rand() - 0.5) * reach * 0.33)
      join.y -= 0.035 * h
      const fork = join
        .clone()
        .lerp(center, 0.6)
        .addScaledVector(dir, 0.106 * reach)
      const r = base * (0.44 - 0.22 * u) * (conifer ? 0.67 : 1)
      wood.branch(
        [
          [origin, r * 1.28],
          [join, r],
          [fork, r * 0.59],
          [center, 0.015],
        ],
        bark,
        6,
        rand(),
      )
      const rad = breadth * (conifer ? 0.38 : 0.42 + rand() * 0.19) * (1 - u * 0.26)
      const brightness = 0.74 + 0.33 * u + rand() * 0.23
      crowns.at(x, z).ellipsoid(center, rad * 0.79, rad * 0.76, rad * 0.81, color(crown, 0.64 * brightness))
      for (let k = 0; k < 4; k++) {
        const hand = k % 2 ? -1 : 1
        const basePoint = k < 2 ? join : fork
        const end = center
          .clone()
          .addScaledVector(side, hand * (0.26 + rand() * 0.49) * rad)
          .addScaledVector(dir, (rand() - 0.42) * rad)
        end.y += rad * (rand() - 0.31)
        const middle = basePoint
          .clone()
          .lerp(end, 0.61)
          .addScaledVector(side, 0.14 * rad * hand)
        middle.y -= rad * 0.18
        tips.branch(
          [
            [basePoint, r * 0.61],
            [middle, 0.022],
            [middle.clone().lerp(end, 0.82), 0.006],
          ],
          bark,
          4,
          rand(),
        )
        for (let n = 0; n < 3; n++) {
          const angle = az + 0.96 * k + n * 2.061 + rand() * 0.73
          const drop = weeping && k < 2
          const s = rad * (1.08 + rand() * 0.57)
          const rise = n === 1 ? 0.52 + rand() * 0.29 : 1.22 + rand() * 0.31
          const length = drop ? Math.min(s * 1.7, end.y - 1.68) : s * rise
          const width = drop ? s * 0.95 : s * 1.42
          const tilt = drop ? 0.1 : (rand() - 0.5) * s * (n === 1 ? 2 : 1.15)
          const tipColor = color(crown, brightness * (0.84 + 0.33 * rand()) * (n === 1 ? 0.79 : 1.12))
          const card = n === 2 ? detail.at(x, z) : leaves.at(x, z)
          card.card(
            end.x + Math.cos(angle) * s * 0.074,
            end.y - length * (drop ? 0.85 : 0.41),
            end.z + Math.sin(angle) * s * 0.074,
            width,
            length,
            angle,
            drop ? 11 : 8 + ((n + k + id) % 3),
            tipColor,
            tilt,
            drop ? 0.85 : 0.53,
          )
        }
      }
    }
    shadow(floor, x, z, base * 6.4, 0.62)
    shadow(floor, x + 1, z - 1, breadth * 1.35, 0.23)
    for (let j = 0; j < 51; j++) {
      const a = rand() * tau,
        r = rand() * breadth
      dot(floor, x + 1.35 + Math.cos(a) * r, z - 1.1 + Math.sin(a) * r, 0.16 + rand() * 0.5, '#15495020')
    }
  }
  const wood = new MeshBasicMaterial({ map: woodland('trunk'), side: DoubleSide, vertexColors: true })
  trunks.show(scene, wood, 72, 43)
  twigs.show(scene, wood, 41, 16)
}
