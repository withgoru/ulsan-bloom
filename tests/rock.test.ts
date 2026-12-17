import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Mesh, MeshBasicMaterial, Raycaster, DoubleSide } from 'three'
import { relief } from '../src/scene/rock.ts'
import { panels, rockX, rockY } from '../src/scene/bangudae.ts'
import { stoneView } from '../src/scene/rain.ts'
import { subtitle } from '../src/films.ts'

const geometry = relief()
const { position, uv } = geometry.attributes
const face = Array.from({ length: position.count }, (_, i) => i).filter((i) => uv.getX(i) > 0)
const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))

test('the stone keeps the drawing’s proportions and supports the overhang and detached pieces', () => {
  const width =
    Math.max(...face.map((i) => position.getX(i))) - Math.min(...face.map((i) => position.getX(i)))
  const height =
    Math.max(...face.map((i) => position.getY(i))) - Math.min(...face.map((i) => position.getY(i)))
  assert.ok(Math.abs(width / height - 986 / 501) < 0.001)
  geometry.computeBoundingBox()
  const box = geometry.boundingBox!
  // The engraved part should dominate the outcrop, with room for a supporting rim.
  const share = width / (box.max.x - box.min.x)
  assert.ok(share > 0.8 && share < 0.94)
  const ray = new Raycaster()
  function sample(x: number, y: number) {
    ray.set(new Vector3(rockX(x), rockY(y), 4), new Vector3(0, 0, -1))
    return ray.intersectObject(mesh, false)[0]
  }
  // These points are taken from the supplied elevation. A misplaced side
  // wall or a triangle across the notch must not cover the original face.
  for (const [x, y] of [
    [38, 89],
    [138, 214],
    [209, 26],
    [316, 95],
    [254, 372],
    [398, 64],
    [447, 295],
    [664, 304],
    [838, 264],
    [567, 469],
    [912, 471],
    [969, 358],
  ]) {
    const hit = sample(x, y)
    assert.ok(hit?.uv && hit.uv.x > 0, 'hidden front at ' + [x, y])
    assert.ok(Math.abs(hit.uv.x * 1000 - x) < 0.01 && Math.abs((1 - hit.uv.y) * 521 - y) < 0.01)
  }
  for (const [x, y] of [
    [395, 349],
    [388, 419],
    [247, 430],
    [882, 415],
  ]) {
    const hit = sample(x, y)
    assert.ok(hit && hit.uv?.x === 0 && hit.point.z < -0.1, 'missing recessed support at ' + [x, y])
  }
  // No closed polygon can be bridged or silently lost during subdivision.
  let area = 0
  for (const poly of panels) {
    let sum = 0
    for (const [i, [x, y]] of poly.entries()) {
      const [a, b] = poly[(i + 1) % poly.length]
      sum += x * b - y * a
    }
    area += Math.abs(sum) / 2
  }
  let actual = 0
  const index = geometry.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    if (!uv.getX(a)) continue
    const ax = uv.getX(a),
      ay = uv.getY(a)
    actual +=
      (Math.abs((uv.getX(b) - ax) * (uv.getY(c) - ay) - (uv.getX(c) - ax) * (uv.getY(b) - ay)) * 1000 * 521) /
      2
  }
  assert.ok(Math.abs(actual - area) < 1)
})

test('the full face clears the river, captions and frame at the front view on wide and narrow screens', () => {
  const cam = new PerspectiveCamera(42, 1, 0.1, 380),
    focus = new Vector3(),
    projected = new Vector3()
  const box = geometry.boundingBox!
  for (const t of [0, 22.4]) {
    const { offset } = stoneView(cam, focus, t, false)
    assert.ok(box.max.y + offset < 0)
  }
  for (const aspect of [360 / 900, 390 / 844, 3 / 4, 1, 1.02, 390 / 320, 4 / 3, 16 / 9, 844 / 390, 2.56]) {
    cam.aspect = aspect
    for (const calm of [true, false]) {
      for (const t of [7.65, 9.2]) {
        const { offset } = stoneView(cam, focus, t, calm)
        cam.lookAt(focus)
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
        assert.equal(subtitle('stone', t), '')
        assert.ok(box.min.y + offset < 0)
        for (const i of face) {
          projected.fromBufferAttribute(position, i)
          projected.y += offset
          assert.ok(projected.y > 0)
          projected.project(cam)
          assert.ok(Math.abs(projected.x) < 0.975 && Math.abs(projected.y) < 0.83)
        }
      }
    }
  }
})
