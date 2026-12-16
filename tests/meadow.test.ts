import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh, PerspectiveCamera, Scene } from 'three'
import { Meadow } from '../src/scene/meadow.ts'

test('foreground grass returns when unzooming, turning, or lowering the camera under the bamboo', () => {
  const scene = new Scene()
  const meadow = new Meadow(scene)
  const camera = new PerspectiveCamera(60, 16 / 9, 0.045, 110)
  const pose = { x: 235, z: 96, pitch: -0.18, yaw: 0 }
  camera.position.set(pose.x, 1.56, pose.z)
  meadow.add(235, 90, 0.21, 3.1, 0.85)
  meadow.add(240, 90, 0.25, 1.23, 0.75)
  meadow.add(235, 102, 0.18, 3.4, 0.7)
  const drawn = (zoom: number, pitch = -0.18, yaw = 0) => {
    camera.zoom = zoom
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    meadow.update({ ...pose, pitch, yaw }, camera, true)
    let n = 0
    scene.traverseVisible((item) => {
      if (item instanceof InstancedMesh) n += item.count
    })
    return n
  }
  assert.equal(drawn(1), 2)
  assert.equal(drawn(3), 1)
  assert.equal(drawn(1), 2)
  assert.equal(drawn(1, 0.9), 0)
  assert.equal(drawn(1), 2)
  assert.equal(drawn(1, -0.18, Math.PI), 1)
})
