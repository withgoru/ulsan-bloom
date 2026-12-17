import test from 'node:test'
import assert from 'node:assert/strict'
import { beginJourney } from '../src/journey.ts'
import { bays, outside, rim } from '../src/memorial/stadiumPlan.ts'
import { sites, bearing, distance } from '../src/world.ts'
import { places } from '../src/places.ts'
import { advance } from '../src/walk.ts'
import {
  acknowledge,
  allIds,
  available,
  canDance,
  clearSegment,
  entrance,
  exhibits,
  gather,
  goal,
  goldIds,
  newRecord,
  position,
  restored,
  restoreMemorial,
  route,
  silkIds,
  unlocked,
  walkable,
  type Mark,
} from '../src/memorial/plan.ts'

test('the river gate needs four distinct landmarks and a discovered flower', () => {
  const b = beginJourney(new Blob())
  b.site = sites[0]
  const q = b.quest!
  q.coins = places.map(({ id }) => id)
  assert.equal(unlocked(b), false)
  b.found = true
  assert.equal(unlocked(b), true)
  q.coins[3] = q.coins[0]
  assert.equal(unlocked(b), false)
  b.memorial = newRecord()
  restoreMemorial(b)
  assert.equal(b.memorial, undefined)
})

test('the first coin alone unlocks 8 exhibits and 5 independent colours, each exactly once', () => {
  const r = newRecord()
  assert.ok(distance(entrance, position.base) < 8)
  assert.deepEqual(
    allIds.filter((id) => available(r, id)),
    ['base'],
  )
  for (const id of allIds.slice(1)) {
    Object.assign(r.pose, position[id])
    assert.equal(gather(r), undefined)
  }
  for (const id of [...goldIds, ...silkIds]) {
    Object.assign(r.pose, position[id])
    assert.equal(gather(r), id)
    if (id === 'base') assert.equal(allIds.filter((key) => available(r, key)).length, 13)
    if (id === 'wind') assert.ok(restored(r) && !canDance(r))
    if (id === 'black') assert.equal(r.pending, 'dance')
    delete r.pending
    assert.equal(gather(r), undefined)
  }
  assert.equal(goal(r), undefined)
})
test('each colour can finish the optional performance before the main garden', () => {
  for (const last of silkIds) {
    const r = newRecord()
    r.earned = ['base', ...silkIds.filter((id) => id !== last)]
    Object.assign(r.pose, position[last])
    assert.equal(gather(r), last)
    assert.equal(r.pending, 'dance')
    assert.ok(!restored(r))
    assert.equal(goal(r), 'ship')
  }
})

test('the indicated paths from every coin are walkable across the stream and around the pool', () => {
  for (const target of allIds) {
    assert.ok(walkable(position[target]), target)
    for (const start of [entrance, ...Object.values(position)]) {
      const path = route(start, target)
      assert.deepEqual(path.at(-1), position[target])
      for (let i = 1; i < path.length; i++) assert.ok(clearSegment(path[i - 1], path[i]))
    }
  }
  const pose = { ...entrance }
  for (const id of allIds) {
    const path = route({ ...pose }, id)
    for (const point of path.slice(1)) {
      pose.yaw = bearing(pose, point)
      const steps = Math.ceil(distance(pose, point) / 0.25)
      for (let i = 0; i < steps; i++)
        advance(pose, 0, 1, Math.min(0.25, distance(pose, point)) / 5.6, walkable)
    }
    assert.ok(distance(pose, position[id]) < 0.05, id)
  }
})
test('a saved second stage is validated independently from the river walk', () => {
  const b = beginJourney(new Blob())
  b.found = true
  b.site = sites[1]
  b.quest!.coins = places.map((v) => v.id)
  const prev = { ...b.pose }
  const r = (b.memorial = newRecord())
  r.earned = ['base', 'car', 'car', 'wrong' as Mark]
  r.pending = 'dance'
  r.target = 'removed' as Mark
  r.pose.x = Infinity
  restoreMemorial(b)
  assert.deepEqual(r.earned, ['base', 'car'])
  assert.equal(r.target, undefined)
  assert.equal(goal(r), 'ship')
  assert.equal(r.pending, undefined)
  assert.deepEqual(r.pose, entrance)
  assert.deepEqual(b.pose, prev)
  r.earned = ['ship', 'base']
  restoreMemorial(b)
  assert.deepEqual(r.earned, [])
})

test('every possible last gold gets its own story, then the ending, including after a reload', () => {
  for (const last of goldIds.slice(1)) {
    const b = beginJourney(new Blob())
    b.site = sites[0]
    b.found = true
    b.quest!.coins = places.map(({ id }) => id)
    const r = (b.memorial = newRecord())
    r.earned = goldIds.filter((id) => id !== last)
    Object.assign(r.pose, position[last])
    assert.equal(gather(r), last)
    restoreMemorial(b)
    assert.equal(r.pending, last)
    assert.equal(acknowledge(r), 'finish')
    restoreMemorial(b)
    assert.equal(r.pending, 'finish')
    assert.equal(acknowledge(r), undefined)
    assert.equal(acknowledge(r), undefined)
    assert.equal(restored(r), true)
  }
})

test('the rectangular stadium roof closes around the open pitch and clears the garden path', () => {
  const origin = exhibits.munsu
  for (let i = 0; i < bays; i++) {
    const slab = outside(i, -0.54, 0)
    const lip = rim(i, 0)
    assert.ok(slab.length() < origin.radius)
    assert.ok(Math.abs(lip.x) > 2.32 || Math.abs(lip.z) > 1.5)
    assert.ok(lip.distanceTo(rim(i + 1, 0)) > 0)
    assert.ok(
      lip
        .clone()
        .add(rim(i + bays / 2, 0))
        .length() < 1e-6,
    )
  }
  assert.deepEqual(outside(0, 0, 0), outside(bays, 0, 0))
  assert.equal(outside(0, 0, 0).z, outside(6, 0, 0).z)
  assert.ok(walkable(position.munsu))
})
