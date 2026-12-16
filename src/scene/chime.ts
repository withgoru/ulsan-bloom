import { DoubleSide, Group, MeshBasicMaterial, type Scene } from 'three'
import { pavilionPoint, type Pose, distance, pavilion, clamp } from '../world.ts'
import { Batch, color, v } from './mesh.ts'
import { waterline } from './ripples.ts'

function pendant() {
  const bronze = new Batch()
  const tiers: [number, number, string][] = [
    [0, 0.003, '#916846'],
    [-0.067, 0.004, '#523925'],
    [-0.072, 0.014, '#db9d44'],
    [-0.082, 0.015, '#a46737'],
    [-0.093, 0.01, '#704524'],
    [-0.095, 0.035, '#e8b15b'],
    [-0.103, 0.04, '#886332'],
    [-0.129, 0.057, '#384946'],
    [-0.144, 0.061, '#356963'],
    [-0.149, 0.062, '#ae7942'],
    [-0.159, 0.062, '#e9c476'],
    [-0.167, 0.063, '#35665d'],
    [-0.209, 0.068, '#2a524d'],
    [-0.237, 0.082, '#6b8068'],
    [-0.244, 0.092, '#eab659'],
    [-0.252, 0.093, '#9a5a28'],
    [-0.252, 0.083, '#4f3528'],
    [-0.243, 0.077, '#302625'],
    [-0.17, 0.053, '#262529'],
    [-0.165, 0, '#30221d'],
  ]
  bronze.rings(tiers.length - 1, 44, (row, a) => {
    const [y, r, tone] = tiers[row]
    const highlight = Math.pow(0.5 - 0.5 * Math.cos(a + 1.9), 16)
    const lum = 0.55 + 0.22 * Math.cos(a * 2) + highlight * 1.8 + 0.075 * Math.sin(8 * a)
    return [v(r * Math.cos(a), y, r * Math.sin(a)), color(tone, lum)]
  })
  bronze.ellipsoid(v(0, -0.261, 0), 0.016, 0.029, 0.016, color('#683e21'), 12)
  bronze.pole(v(0, -0.275, 0), v(0, -0.42, 0), 0.003, 0.002, '#bc5231', 6)
  // A fish-shaped wind catcher, cut from oxidised brass.
  const fish = new Batch()
  const sections = [
    [0, 0.003],
    [0.008, 0.012],
    [0.022, 0.026],
    [0.046, 0.035],
    [0.069, 0.031],
    [0.09, 0.021],
    [0.126, 0.009],
    [0.144, 0.017],
    [0.172, 0.032],
  ]
  fish.rings(sections.length - 1, 20, (i, a) => {
    const [depth, width] = sections[i]
    const tip = i === sections.length - 1 ? Math.abs(Math.cos(a)) * 0.019 - 0.02 : 0
    const edge = i < 2 || i === 6 || i === 8
    return [
      v(Math.cos(a) * width, -depth - tip, Math.sin(a) * width * 0.37),
      color(edge ? '#e5ae56' : '#359182', 0.92 + 0.45 * Math.cos(a) + 0.18 * Math.cos(a * 5)),
    ]
  })
  for (const s of [-1, 1]) {
    const eye = v(0.001, -0.033, s * 0.011)
    fish.ellipsoid(eye, 0.008, 0.008, 0.003, color('#eac379'), 12)
    fish.ellipsoid(eye.clone().add(v(0, 0, s * 0.002)), 0.0045, 0.0045, 0.0025, color('#172e29'), 10)
    const fin = v(s * 0.022, -0.062, 0)
    fish.pole(fin, v(s * 0.048, -0.092, 0.002), 0.012, 0.001, '#cf9e53', 7)
  }
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })
  const root = bronze.build(material),
    wind = fish.build(material)
  wind.position.y = -0.414
  root.add(wind)
  return root
}

export class Chime {
  private root = new Group()
  private chimes: ReturnType<typeof pendant>[] = []
  private waves: ReturnType<typeof waterline>[] = []
  age = -1
  constructor(moving: Scene) {
    moving.add(this.root)
    const bell = pendant()
    for (const u of [-2.094, 0, 2.094]) {
      const chime = bell.clone()
      const p = pavilionPoint(u + 0.58, 2.17)
      chime.position.set(p.x, 3.06, p.z)
      chime.rotation.order = 'YXZ'
      this.chimes.push(chime)
      this.root.add(chime)
      const wave = waterline(1, 1, true)
      const water = pavilionPoint(u * 1.5, 8.6 + u * 0.5)
      wave.group.position.set(water.x, -0.307, water.z)
      wave.rings.material.color.set('#fff6bc')
      wave.group.remove(wave.group.children[0])
      this.waves.push(wave)
      this.root.add(wave.group)
    }
  }
  update(pose: Pose, t: number) {
    this.root.visible = distance(pose, pavilion) < 22
    if (!this.root.visible) return false
    const age = this.age
    const ringing = age >= 0 && age < 6
    for (const [i, bell] of this.chimes.entries()) {
      const swing = ringing ? Math.exp(-age * 0.44) * Math.sin(age * 8 + i * 0.87) : 0
      bell.rotation.y = -0.9273
      bell.rotation.z = 0.025 * Math.sin(t * 1.3 + i) + swing * 0.34
      const fish = bell.children[0]
      fish.rotation.y = 0.48 * Math.sin(t * 1.5 + i) + swing * 2.1
      fish.rotation.z = -swing * 0.45
      const wave = this.waves[i]
      const f = clamp((age - 0.22 - i * 0.41) / 3.8, 0, 1)
      wave.group.visible = ringing && f > 0 && f < 1
      if (wave.group.visible) {
        wave.group.scale.setScalar(0.17 + Math.sqrt(f) * 3.52)
        wave.rings.material.opacity = 0.98 * (1 - f)
      }
    }
    return true
  }
}
