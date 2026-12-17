import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, PerspectiveCamera, Vector3 } from 'three'
import { frameView } from '../src/memorial/yard/framing.ts'
import { gantry, moveLift } from '../src/memorial/yard/goliath.ts'
import { shell } from '../src/memorial/yard/hull.ts'
import { harbour } from '../src/memorial/yard/ports.ts'

test('the hull has a hollow stem and a bilge that narrows towards the keel', () => {
  for (let i = 0; i <= 180; i++) {
    const station = i / 180
    const low = shell(station, 0, 1),
      high = shell(station, 1, 1)
    assert.ok(high.y > low.y)
    // At the stern overhang the keel emerges above water.
    const level = -low.y / (high.y - low.y)
    if (level <= 0) continue
    const water = shell(station, level, 1)
    assert.ok(Math.abs(water.y) < 1e-6)
    let half = low.z
    for (let j = 1; j <= 12; j++) {
      const h = (level * j) / 12,
        a = shell(station, h, -1),
        b = shell(station, h, 1)
      assert.ok(b.z >= half - 1e-6 && b.z <= water.z + 1e-6)
      assert.ok(a.x === b.x && a.y === b.y && a.z === -b.z)
      half = b.z
    }
  }
  const bulb = shell(0, 0.29 / 0.985, 1)
  assert.ok(bulb.x < shell(0, 0.46, 1).x)
  assert.ok(shell(0, 1, 1).x < bulb.x)
  assert.ok(shell(0.5, 0, 1).z < shell(0.5, 0.31, 1).z)
})

test('the uncluttered LNG view retains the supplied 1280 × 712 bow, stern and horizon', () => {
  const c = new PerspectiveCamera(37, 1280 / 712, 0.035, 235)
  frameView(c, 'lng')
  c.updateMatrixWorld()
  function near(point: Vector3, x: number, y: number) {
    const ndc = point.project(c)
    assert.ok(Math.abs((ndc.x + 1) * 640 - x) < 13)
    assert.ok(Math.abs((1 - ndc.y) * 356 - y) < 13)
  }
  near(shell(0, 1, 1), 211, 358)
  near(shell(0, 0.29 / 0.985, 1), 225, 493)
  near(shell(1, 1, 1), 1039, 319)
  // A ray along the horizontal viewing direction projects onto the horizon.
  const along = c.getWorldDirection(new Vector3())
  along.y = 0
  near(c.position.clone().addScaledVector(along, 190), 640, 247)
})

test('a complete orbit fits the silhouette at default zoom in both orientations', () => {
  const points: Vector3[] = []
  for (let i = 0; i <= 48; i++) {
    for (const s of [-1, 1]) {
      points.push(shell(i / 48, 1, s))
      points.push(shell(i / 48, 0.32, s))
    }
  }
  points.push(new Vector3(3.205, 1.389, 0.786), new Vector3(3.205, 1.389, -0.786))
  for (const aspect of [390 / 844, 1, 1.34, 1280 / 720]) {
    const camera = new PerspectiveCamera(37, aspect, 0.035, 235)
    for (let i = 0; i < 24; i++)
      for (const tilt of [0, 0.37, 0.7]) {
        frameView(camera, 'lng', (i * Math.PI) / 12, tilt)
        camera.updateMatrixWorld()
        for (const p of points) {
          const q = p.clone().project(camera)
          assert.ok(Math.abs(q.x) < 0.995 && Math.abs(q.y) < 0.99 && q.z < 1)
        }
      }
  }
})

test('the block stays rigid under both hooks, with fixed upper pulleys, even on reversal', () => {
  const dock = harbour(false)
  dock.add(gantry(false).root)
  const bounds = (name: string) => new Box3().setFromObject(dock.getObjectByName(name)!, true)
  dock.updateMatrixWorld(true)
  const ground = bounds('lifted')
  const top = bounds('falls').max.y
  const hook = bounds('sheaves').min.y
  for (const t of [0, 0.31, 0.8, 0.4, 1, 0]) {
    moveLift(dock, t)
    dock.updateMatrixWorld(true)
    const ropes = bounds('falls'),
      hooks = bounds('sheaves'),
      load = bounds('lifted')
    assert.ok(Math.abs(ropes.max.y - top) < 0.001)
    assert.ok(Math.abs(ropes.min.y - hooks.max.y) < 0.003)
    assert.ok(load.max.y > hooks.min.y && load.max.y < hooks.max.y)
    const travel = load.min.y - ground.min.y
    assert.ok(Math.abs(hooks.min.y - hook - travel) < 0.001)
    assert.ok(Math.abs(load.max.y - ground.max.y - travel) < 0.001)
    if (t === 1) assert.ok(travel > 1)
    if (t === 0) assert.ok(Math.abs(travel) < 1e-6)
  }
})
