import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { aboveArticle, fitShot, stillSize, walkFov } from '../src/scene/framing.ts'

test('the closest walk still fits a whole flower on a tall phone and retains the wide lens', () => {
  for (const aspect of [360 / 900, 390 / 844, 3 / 4, 1, 4 / 3, 16 / 9, 844 / 280]) {
    const camera = new PerspectiveCamera(walkFov(aspect), aspect)
    // Use the near limit imposed by walking and the largest flower template.
    const edge = new Vector3(1.08 / 2, 0, -1.46).project(camera)
    assert.ok(edge.x > 0 && edge.x < 0.95)
  }
  assert.equal(walkFov(16 / 9), 60.75)
})

test('a portrait movie fits the horizontal shot and places its subject above the article', () => {
  const focus = new Vector3(12, 4, -5)
  const vertical = 47
  const width = 2 * 15 * Math.tan((vertical * Math.PI) / 360) * 1.29
  for (const aspect of [360 / 900, 390 / 844, 3 / 4, 1]) {
    const camera = new PerspectiveCamera(47, aspect)
    camera.position.set(focus.x, focus.y, focus.z + 15)
    fitShot(camera, focus, vertical, 1.29)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const edge = focus.clone()
    edge.x += width / 2
    assert.ok(Math.abs(edge.project(camera).x - 1) < 1e-6)
    assert.ok(camera.fov <= 84.001)
    aboveArticle(camera)
    const point = focus.clone().project(camera)
    assert.ok(point.y > 0 && point.y < 1)
    assert.ok(point.unproject(camera).distanceTo(focus) < 1e-6)
  }
})

test('a saved photograph is drawn at postcard width within the memory and canvas limits', () => {
  assert.deepEqual(stillSize(1280, 720, 8192), [1600, 900])
  for (const [width, height] of [[390, 844], [320, 900], [844, 390], [3840, 1000]]) {
    const [w, h] = stillSize(width, height, 8192)
    assert.ok(w <= 1600 && w * h <= 4_010_000)
    assert.ok(Math.abs(w / h - width / height) < 0.005)
  }
  assert.ok(Math.max(...stillSize(390, 844, 2048)) <= 2048)
})
