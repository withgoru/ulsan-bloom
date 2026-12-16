import test from 'node:test'
import assert from 'node:assert/strict'
import { hallSign, places } from '../src/places.ts'
import { advance, canWalk, passable, nearbyPlace, trailTo } from '../src/walk.ts'
import {
  bamboo,
  arches,
  midpoint,
  taehwaru,
  northShore,
  southShore,
  bounds,
  taehwaRoadBridge,
  viewOfHall,
  milkyWay,
  pavilion,
  pavilionPoint,
  bearing,
  floorHeight,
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

test('every interpretive sign is reachable on foot from both banks and back to the flower', () => {
  for (const { id, board, approach } of places) {
    assert.ok(canWalk(approach) && !canWalk(board), id)
    assert.equal(nearbyPlace(approach)?.id, id)
    const guide = trailTo(approach)
    for (const origin of [start, p(25, 34), p(352, 81), pavilion, p(243, 149)]) {
      assert.ok(canWalk(origin), JSON.stringify(origin))
      const route = guide(origin).points
      assert.equal(route.at(-1), approach)
      for (let i = 1; i < route.length; i++) {
        assert.ok(
          canWalk(route[i]) && passable(route[i - 1], route[i]),
          JSON.stringify({ id, from: route[i - 1], to: route[i] }),
        )
      }
    }
    for (const site of sites) assert.equal(trailTo(site)(approach).points.at(-1), site)
  }
  assert.equal(nearbyPlace(start), undefined)
  assert.ok(places[0].center.x > places[2].center.x && places[1].center.x < places[2].center.x)
  assert.ok(places[3].center.z > places[2].center.z)
})

test('both bridges can be crossed, and the pavilion steps end at an open deck with rails', () => {
  for (const bridge of [arches, milkyWay]) {
    const a = bridge.points[0],
      b = bridge.points.at(-1)!
    const pose = { ...a, pitch: 0, yaw: bearing(a, b) }
    const count = Math.ceil(distance(a, b) / 0.28)
    for (let i = 0; i < count; i++) {
      const previous = floorHeight(pose)
      advance(pose, 0, 1, distance(a, b) / (5.6 * count))
      assert.ok(Math.abs(floorHeight(pose) - previous) < 0.08)
    }
    assert.ok(distance(pose, b) < 0.005)
  }
  assert.ok(!canWalk(p(341.11, 79.11))) // first handrail
  assert.ok(!canWalk(p(340.59, 79.23))) // heron plinth
  assert.ok(!canWalk(p(239.79, 150.1))) // tower walkway pier
  assert.ok(canWalk(p(239, 150.1)))
  const step = pavilionPoint(0, -3.42)
  assert.ok(canWalk(step) && passable(step, pavilion))
  assert.ok(floorHeight(step) < 0.1)
  assert.equal(floorHeight(pavilion), 0.72)
  assert.ok(!canWalk(pavilionPoint(0, 2.01)))
  assert.ok(!canWalk(pavilionPoint(-3.17, 0)))
  assert.ok(!canWalk(pavilionPoint(1.05, -2.05)))
  assert.ok(canWalk(pavilionPoint(-1.85, -2.75)))
  assert.ok(!canWalk(pavilionPoint(1.85, -2.75)))
})

test('Taehwaru matches the annotated northeast bearing across open water, beyond the walk', () => {
  const at = midpoint(arches)
  const view = viewOfHall(at)!
  const marked = Math.atan2(1382 - 570, 1242 - 287)
  assert.ok(Math.abs(view.yaw - marked) < Math.PI / 180)
  assert.ok(taehwaru.x < bounds.width && taehwaru.z > bounds.top && inside(taehwaru, northShore))
  assert.ok(taehwaRoadBridge.x > taehwaru.x)
  assert.ok(!canWalk(taehwaru))
  assert.ok(!canWalk(p(taehwaRoadBridge.x, 44)))
  assert.equal(viewOfHall(start), undefined)
  for (const t of [0.12, 0.32, 0.56, 0.75, 0.9]) {
    const pt = p(at.x + (taehwaru.x - at.x) * t, at.z + (taehwaru.z - at.z) * t)
    assert.ok(!inside(pt, northShore) && !inside(pt, southShore))
    assert.ok(!canWalk(pt))
  }
  for (const from of [p(347, 81), p(352, 79.6), p(363, 81)]) {
    assert.ok(canWalk(from))
    const target = viewOfHall(from)!
    assert.equal(target.yaw, bearing(from, taehwaru))
    assert.ok(target.pitch > 0 && target.pitch < 0.15)
  }
})

test('the Taehwaru plaque is on the north rail and leaves the bridge and four destination signs clear', () => {
  const deck = midpoint(arches)
  assert.equal(hallSign.board.x, deck.x)
  assert.ok(hallSign.board.z < deck.z && !canWalk(hallSign.board))
  assert.equal(nearbyPlace(deck), hallSign)
  assert.equal(nearbyPlace(p(352, 79.6)), hallSign)
  assert.equal(nearbyPlace(p(359, 81)), undefined)
  assert.equal(nearbyPlace(p(deck.x, 78)), undefined)
  assert.equal(places.length, 4)
  for (const place of places) assert.equal(nearbyPlace(place.approach), place)
})
