import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, canWalk, passable, trailTo } from '../src/walk.ts'
import {
  bamboo,
  bridges,
  creek,
  distance,
  inside,
  inGarden,
  onPath,
  p,
  paths,
  sites,
  start,
  version,
} from '../src/world.ts'
import { project } from '../src/map.ts'
import { validLocation, validPose } from '../src/storage.ts'

test('north-up projection and actual landmark ordering', () => {
  assert.ok(inside(p(272, 105), creek))
  assert.ok(inside(p(272, 125), bamboo))
  assert.ok(!inGarden(p(272, 141)))
  for (const scale of [1.55, 4, 12]) {
    const a = project(p(272, 125), start, 500, 200, scale)
    const b = project(p(272, 105), start, 500, 200, scale)
    assert.ok(a.z > b.z && a.x === b.x)
    assert.ok(Math.abs(a.z - b.z - 20 * scale) < 1e-9)
    const fromMap = p((a.x - 250) / scale + start.x, (a.z - 100) / scale + start.z)
    assert.ok(distance(fromMap, p(272, 125)) < 1e-6)
  }
})

test('walk centres have a dry surface or a bridge', () => {
  for (const path of paths) {
    path.points.slice(1).forEach((b, i) => {
      const a = path.points[i]
      for (let j = 0; j <= 20; j++) {
        const pt = p(a.x + ((b.x - a.x) * j) / 20, a.z + ((b.z - a.z) * j) / 20)
        assert.ok(inGarden(pt) || onPath(pt, bridges, -0.36), JSON.stringify(pt))
      }
    })
  }
})

test('all sites reachable from both districts, with a clear final approach', () => {
  assert.equal(new Set(sites.map((s) => s.id)).size, sites.length)
  for (const target of sites) {
    assert.ok(canWalk(target) && !onPath(target, bridges))
    const trail = trailTo(target)
    for (const origin of [start, p(25, 34), p(340, 81)]) {
      const points = trail(origin).points
      assert.ok(points.length > 2, target.id)
      assert.equal(points.at(-1), target)
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1],
          b = points[i]
        assert.ok(canWalk(b) && passable(a, b), JSON.stringify({ target, a, b }))
      }
    }
    const approach = trail(start)
      .points.reverse()
      .find((pt) => distance(target, pt) > 2)
    assert.ok(approach && distance(target, approach) < 4.6 && passable(approach, target), target.id)
  }
})

test('forward crosses the creek using the bridge and stops at the river', () => {
  const pose = { ...start }
  for (let i = 0; i < 120; i++) advance(pose, 0, 1, 0.1)
  assert.ok(pose.z > 130 && pose.z < 137)
  assert.ok(canWalk(pose))
  const onBridge = { ...start, z: 105 }
  for (let i = 0; i < 25; i++) advance(onBridge, 1, 0, 0.1)
  assert.ok(onBridge.x > 269 && onBridge.x < 271)
})

test('saved positions must match this map, site and coordinates', () => {
  const bloom = { site: sites[1], mapVersion: version, pose: start, found: false, art: new Blob() }
  assert.ok(validLocation(bloom))
  assert.ok(!validLocation({ ...bloom, mapVersion: version - 1 }))
  assert.ok(!validLocation({ ...bloom, site: { ...bloom.site, x: 100 } }))
  assert.ok(validPose(start))
  assert.ok(!validPose({ ...start, z: 141 }))
  assert.ok(!validPose({ ...start, pitch: NaN }))
})
