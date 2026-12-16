import type { Animal, Notes } from '../field.ts'
import { DirectionalLight, HemisphereLight, Group, Vector3, type Camera, type Scene } from 'three'
import { type Pose } from '../world.ts'
import { duck, egret, swallow, individual } from './birds.ts'
import { salmon, swimmer } from './salmon.ts'
import { spray, waterline } from './ripples.ts'
import { tau } from './mesh.ts'

const river = -0.32,
  creek = 0.012
type Actor = { group: Group; update: (t: number) => void }

function heron(i: number, model: ReturnType<typeof egret>): Actor {
  const group = individual(model),
    head = model.head.clone(),
    neck = model.throat.clone()
  const water = waterline(0.59, 0.47)
  const strike = waterline(0.26, 0.23, true)
  group.add(neck, head, water.group, strike.group)
  return {
    group,
    update(time) {
      const t = time + 3 * i
      const lean = 0.064 + 0.047 * Math.sin(t * 1.35) + 0.034 * Math.sin(t * 0.55)
      const peck = Math.max(0, Math.cos(0.91 * t)) ** 15
      const u = lean + (1 - lean) * peck
      neck.morphTargetInfluences![0] = u
      head.position.set(0.342 + 0.248 * u, 1.239 - 1.045 * u, 0)
      head.rotation.z = -0.095 + 0.08 * Math.sin(1.3 * t) - 1.18 * peck
      head.rotation.y = 0.32 * Math.sin(1.54 * t) * (1 - peck)
      water.rings.scale.setScalar(0.75 + 0.11 * Math.sin(t * 3))
      const pulse = t % (tau / 0.91)
      strike.group.visible = pulse < 0.8
      strike.group.position.x = 0.63
      strike.rings.scale.setScalar(0.2 + 1.93 * pulse)
      strike.rings.material.opacity = 0.86 * (1 - pulse / 0.8)
    },
  }
}

function mallard(i: number, model: ReturnType<typeof duck>): Actor {
  const group = new Group(),
    bird = individual(model),
    head = model.head.clone()
  const water = waterline(0.92, 0.58)
  water.group.position.x = -0.18
  bird.add(water.group, head)
  group.add(bird)
  return {
    group,
    update(time) {
      const a = time * 0.36 + (i % 2) * 0.44
      const x = 1.68 * Math.sin(a),
        z = 0.59 * Math.cos(a)
      bird.position.set(x, 0.007 * Math.sin(time * 3), z)
      bird.rotation.y = Math.atan2(0.59 * Math.sin(a), 1.68 * Math.cos(a))
      head.position.set(0.228, 0.308 + 0.006 * Math.sin(time * 3.1 + i), 0)
      head.rotation.y = 0.51 * Math.sin(time * 1.91 + i)
      head.rotation.z = -0.11 - 0.31 * Math.max(0, Math.sin(a * 3)) ** 6
      water.rings.scale.setScalar(0.88 + 0.11 * Math.sin(time * 3 + i))
    },
  }
}

function flock(model: ReturnType<typeof swallow>): Actor {
  const group = new Group()
  const birds = Array.from({ length: 4 }, () => {
    const body = individual(model),
      wings = model.wings.map((wing) => wing.clone())
    body.add(...wings)
    return { group: body, wings }
  })
  group.add(...birds.map((b) => b.group))
  return {
    group,
    update(time) {
      for (const [i, b] of birds.entries()) {
        const a = 0.5 * time - 0.21 * i,
          r = 11 + (i % 3) * 1.45
        b.group.position.set(
          r * Math.sin(a),
          4.4 + 1.5 * Math.sin(a * 3 + i) + i * 0.56,
          r * 0.62 * Math.cos(a),
        )
        b.group.rotation.set(
          0.4 * Math.cos(a),
          Math.atan2(0.62 * Math.sin(a), Math.cos(a)),
          0.32 * Math.cos(a * 3 + i),
          'YXZ',
        )
        const beat = 0.1 + 0.95 * Math.sin(26 * time + i) * Math.max(0.04, Math.sin(time * 2 + i))
        b.wings[0].rotation.x = beat
        b.wings[1].rotation.x = -beat
      }
    },
  }
}

// Position, body tangent and the two splashes share the same arc.
function leaper(model: ReturnType<typeof salmon>) {
  const group = new Group()
  const animal = swimmer(model)
  const size = 0.66
  const sprayIn = spray(),
    sprayOut = spray()
  const surface = waterline(1.03 * size, 0.75 * size, true)
  group.add(animal.group, surface.group, sprayIn.mesh, sprayOut.mesh)
  const range = 3.48,
    peak = 1.46
  const arc = (t: number) => {
    // Allow the tip of the nose and the trailing fins to clear the
    // water plane before starting or recycling the next arc.
    const u = t / 1.14 - 0.075
    group.visible = t >= 0 && u < 1.45
    if (!group.visible) return
    animal.group.visible = u < 1.075
    const d = u - 0.5
    const dy = peak * (0.69 - 4 * d * d)
    animal.group.position.set(range * d, dy, 0)
    animal.group.rotation.z = Math.atan2(-8 * peak * d, range)
    animal.flex(Math.sin(u * 13))
    const entering = u > 0.59
    const amount = entering ? (u - 0.73) / 0.72 : (u - 0.05) / 0.69
    surface.group.visible = amount > 0 && amount < 1
    surface.group.position.x = range * (entering ? 0.36 : -0.36)
    surface.rings.scale.setScalar(0.41 + 1.26 * amount)
    surface.rings.material.opacity = Math.max(0, 1 - amount) * 0.92
    for (const [spritz, side] of [
      [sprayIn, 1],
      [sprayOut, -1],
    ] as const) {
      spritz.mesh.position.x = range * 0.36 * side
      spritz.mesh.scale.set(size * (side === 1 ? 1.35 : 1), size * 0.81, size)
      spritz.animate((u - (side === 1 ? 0.735 : 0.06)) / 0.59)
    }
  }
  return { group, arc }
}

function run(i: number, model: ReturnType<typeof salmon>): Actor {
  const group = new Group()
  const fish = [leaper(model), leaper(model)]
  fish[1].group.position.set(0.57, 0, 0.68)
  fish[1].group.scale.setScalar(0.76)
  group.add(...fish.map((f) => f.group))
  return {
    group,
    update(time) {
      const a = (time + i * 1.89) % 5.4
      fish[0].arc(a)
      fish[1].arc(a - 0.53)
    },
  }
}

// A nearby group is advanced only while its habitat is within the field of
// view. The groups are excluded from static sun and river reflection caches.
export class Wildlife {
  readonly root = new Group()
  private habitats: { species: Animal; actor: Actor; reach: number; radius: number }[] = []

  constructor(scene: Scene) {
    this.root.visible = false
    scene.add(this.root)
    const sun = new DirectionalLight('#fff1d5', 2.2)
    sun.position.set(-4, 9, 4)
    this.root.add(sun, new HemisphereLight('#e7f4ff', '#b4dacb', 1.92))
    const white = egret(),
      ducks = [duck(true), duck(false)],
      swift = swallow(),
      fish = salmon()
    const habitat = (
      species: Animal,
      actor: Actor,
      x: number,
      y: number,
      z: number,
      yaw: number,
      reach: number,
      radius: number,
    ) => {
      actor.group.position.set(x, y, z)
      actor.group.rotation.y = yaw
      this.habitats.push({ species, actor, reach, radius })
      this.root.add(actor.group)
    }
    for (const [i, [x, y, z, a]] of [
      [267.6, creek, 102.94, -0.87],
      [275.73, creek, 107.53, 1.13],
      [285.82, creek, 106.65, 1.88],
      [224.68, creek, 90.52, -0.81],
      [212, river, 107.41, -2.52],
      [203.1, river, 93.03, -2.54],
      [346.99, river, 86.26, 0.7],
      [258.31, river, 134.01, -1.24],
      [298.62, river, 133.56, -2.41],
      [183.47, river, 84.66, 0.38],
      [125, river, 52.27, 0.42],
      [53.3, river, 28.38, 0.83],
    ].entries())
      habitat('egret', heron(i, white), x, y, z, a, 37, 1.5)
    for (const [i, [x, y, z, a]] of [
      [264.77, creek, 105.71, -0.1],
      [265.53, creek, 104.41, -0.1],
      [292, creek, 102.45, 0.26],
      [291.34, creek, 103.29, 0.26],
      [201, river, 96.25, -0.49],
      [200.48, river, 97.22, -0.49],
      [149, river, 61, -0.42],
      [150, river, 60.2, -0.42],
      [219, river, 128, -0.4],
      [219.23, river, 129, -0.4],
    ].entries())
      habitat('duck', mallard(i, ducks[i % 2]), x, y, z, a, 32, 2.6)
    for (const [i, [x, y, z, a]] of [
      [279.1, creek, 104.47, Math.PI + 0.12],
      [246, creek, 102.99, Math.PI - 0.37],
      [351, river, 87.77, 1.59],
      [197.8, river, 101, 2.06],
      [209, river, 114, 2.39],
      [229, river, 132, 2.83],
      [265, river, 138.79, 3.07],
      [164.47, river, 66.1, 2.82],
    ].entries())
      habitat('salmon', run(i, fish), x, y, z, a, 36, 3.5)
    for (const [x, z] of [
      [192, 92],
      [134, 47],
      [285, 97],
      [332, 90],
    ])
      habitat('swallow', flock(swift), x, 0, z, 0, 44, 15)
  }
  frame(camera: Camera, notes: Notes | undefined, clear: (pt: Vector3) => boolean, tracking?: Animal) {
    const targets: { id: Animal; score: number; point: Vector3 }[] = []
    const sample = (id: Animal, point: Vector3) => {
      const { x, y, z } = point.clone().project(camera)
      if (Math.abs(x) > 0.96 || Math.abs(y) > 0.92 || Math.abs(z) > 1) return
      const score = Math.hypot(x, y) - (tracking === id ? 1.5 : 0)
      targets.push({ id, point, score })
    }
    for (const {
      actor: { group },
      species,
    } of this.habitats) {
      if (notes?.[species] || !group.visible) continue
      const aim = (x: number, y: number, z = 0) =>
        sample(species, new Vector3(x, y, z).applyMatrix4(group.matrixWorld))
      if (species === 'swallow') {
        for (const bird of group.children)
          sample(species, new Vector3().setFromMatrixPosition(bird.matrixWorld))
      } else if (species === 'salmon') {
        // The two leaping fish leave the water only briefly. Watch the
        // launch and landing pools, including the lull between runs.
        for (const x of [0, -1.16, 1.24]) aim(x, 0.12, 0.32)
      } else if (species === 'duck') {
        const bird = group.children[0]
        for (const point of [new Vector3(0, 0.14, 0), new Vector3(0.23, 0.31, 0)])
          sample(species, point.applyMatrix4(bird.matrixWorld))
      } else {
        aim(-0.1, 0.64)
        const head = group.children[2]
        sample(species, new Vector3().setFromMatrixPosition(head.matrixWorld))
      }
    }
    targets.sort((a, b) => a.score - b.score)
    return targets.find((hit) => clear(hit.point))?.id
  }

  update(pose: Pose, time: number) {
    this.root.visible = true
    let active = false
    for (const { actor, reach, radius } of this.habitats) {
      const { x, z } = actor.group.position
      const dx = x - pose.x,
        dz = z - pose.z
      const d = Math.hypot(dx, dz)
      const front = dx * Math.sin(pose.yaw) - dz * Math.cos(pose.yaw)
      actor.group.visible = d < reach && front > 0.18 * d - radius
      if (!actor.group.visible) continue
      active = true
      actor.update(time)
    }
    return active
  }
}
