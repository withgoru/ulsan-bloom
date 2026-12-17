import { Group, type MeshStandardMaterial, type Object3D, type Vector3 } from 'three'
import { coat, order, shoe, skirt, sleeve, stole } from './costume.ts'
import { silkPanel } from './drape.ts'
import { robe } from './embroidery.ts'
import { Hansam } from './hansam.ts'
import { pose, type Pose } from './steps.ts'

// Both levels sample exactly the same simulated cross threads. Only
// tessellation changes between portraits and the wide overhead shots.
function drapes(cloth: ReturnType<typeof robe>, white: MeshStandardMaterial, index: number, detail: boolean) {
  const arms = [sleeve(cloth.arm, detail), sleeve(cloth.arm, detail)]
  const hem = skirt(cloth.skirt, detail)
  const streamers = [silkPanel(white, index, detail), silkPanel(white, index + 2.45, detail)]
  const group = new Group()
  group.add(hem.mesh, ...arms.map((item) => item.mesh), ...streamers.map((item) => item.mesh))
  return { arms, hem, streamers, group }
}

export class Dancer {
  readonly root = new Group()
  private waist = new Group()
  private face: Group
  private feet = [shoe(), shoe()]
  private near: ReturnType<typeof drapes>
  private far: ReturnType<typeof drapes>
  private bands: ReturnType<typeof stole>[]
  private silk: Hansam
  private index: number
  private earrings: Object3D[]
  private flowers: Object3D[]

  constructor(index: number, face: Group, white: MeshStandardMaterial, green: MeshStandardMaterial) {
    this.index = index
    this.face = face
    this.earrings = face.getObjectsByProperty('name', 'earring')
    this.flowers = face.getObjectsByProperty('name', 'blossoms')
    face.scale.setScalar(0.00116)
    face.position.set(0, 0.682, 0.018)
    const cloth = robe(order[index])
    this.silk = new Hansam(index)
    this.near = drapes(cloth, white, index, true)
    this.far = drapes(cloth, white, index, false)
    this.bands = [stole(green, -1), stole(green, 1)]
    this.waist.add(coat(cloth.top), face)
    this.root.add(this.waist, this.near.group, this.far.group, ...this.feet, ...this.bands.map((b) => b.mesh))
  }
  update(body: Pose, time: number, eye: Vector3, reading: boolean) {
    const trail = pose(this.index, Math.max(0, time - 0.153))
    const close = eye.distanceToSquared(body.hip) < 5.55 ** 2
    const { arms, hem, streamers } = close ? this.near : this.far
    this.near.group.visible = close
    this.far.group.visible = !close
    if (reading) this.silk.settle(body)
    else this.silk.sample(time, body)
    this.waist.position.copy(body.hip)
    this.waist.quaternion.copy(body.body)
    this.waist.scale.setScalar(body.size)
    this.face.quaternion.copy(body.nod)
    // Only the dancer's clone moves. The mask in the study keeps its
    // original resting pose. Each ornament lags the turn by its own amount.
    const lag = body.body.clone().multiply(body.nod).invert().multiply(trail.body).multiply(trail.nod)
    for (const pin of this.flowers) pin.quaternion.identity().slerp(lag, 0.145)
    for (const ring of this.earrings) {
      ring.quaternion.identity().slerp(lag, 0.59)
      ring.rotation.x -= 0.46 * body.bow + 0.068 * Math.sin(time * 7.11)
    }
    hem.update(body, trail)
    for (let j = 0; j < 2; j++) {
      const f = body.feet[j]
      this.feet[j].position.copy(f.at)
      this.feet[j].rotation.set(f.pitch, f.yaw, 0, 'YXZ')
      arms[j].update(body.arms[j], trail.arms[j], time)
      this.bands[j].update(body, trail)
      streamers[j].update(this.silk.cloth[j].display, time)
    }
  }
}
