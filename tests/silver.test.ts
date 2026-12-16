import test from 'node:test'
import assert from 'node:assert/strict'
import { beginJourney, stage } from '../src/journey.ts'
import { collectSilver, motifs, remainingSilver, restoreSilver, samhoView } from '../src/silver.ts'
import { validLocation, validPose } from '../src/storage.ts'
import { canWalk, passable, trailTo } from '../src/walk.ts'
import { distance, district, sites, start } from '../src/world.ts'

test('the eight separate silver coins have passable routes across the garden', () => {
  assert.equal(motifs.length, 8)
  assert.equal(new Set(motifs.map((m) => m.id)).size, 8)
  assert.equal(motifs.filter((m) => district(m.approach).startsWith('삼호')).length, 3)
  assert.ok(validPose(samhoView))
  assert.equal(district(samhoView), '삼호지구')
  for (const dest of [samhoView, ...motifs.map((m) => m.approach)]) {
    assert.ok(canWalk(dest))
    assert.ok(sites.every((s) => distance(s, dest) > 4.6))
    const route = trailTo(dest)
    for (const source of [start, ...motifs.map((m) => m.approach)]) {
      const { points } = route(source)
      assert.ok(distance(points.at(-1)!, dest) < 0.1)
      for (let i = 1; i < points.length; i++) assert.ok(passable(points[i - 1], points[i]))
    }
  }
})
test('each motif can be last, sending only the finished album to the same Samho bank', () => {
  for (let last = 0; last < motifs.length; last++) {
    const row = beginJourney(new Blob(['art']))
    const order = [...motifs.slice(last + 1), ...motifs.slice(0, last + 1)]
    const quest = structuredClone(row.quest)
    for (const [i, m] of order.entries()) {
      Object.assign(row.pose, m.approach)
      row.pose.x -= 1.7
      assert.equal(collectSilver(row), undefined)
      Object.assign(row.pose, m.approach)
      assert.equal(collectSilver(row), m)
      assert.equal(collectSilver(row), undefined)
      assert.equal(remainingSilver(row).length, 7 - i)
      assert.equal(row.silver?.length, i + 1)
      assert.equal(row.memory, i === 7 ? 'pending' : undefined)
      if (i !== 7) assert.equal(distance(m.approach, row.pose), 0)
      assert.ok(validLocation(row))
    }
    assert.deepEqual(row.pose, samhoView)
    assert.deepEqual(row.quest, quest)
    assert.equal(row.site, undefined)
    assert.equal(stage(row), 'practice')
    // Do not alias the stored pose to the shared destination.
    row.pose.x += 3
    assert.notEqual(row.pose.x, samhoView.x)
    restoreSilver(row)
    assert.deepEqual(row.pose, samhoView)
    assert.deepEqual(
      row.silver,
      order.map((m) => m.id),
    )
    row.memory = 'watched'
    row.pose = { ...start }
    restoreSilver(row)
    assert.deepEqual(row.pose, start)
    assert.equal(row.memory, 'watched')
  }
})
test('restoring an older or damaged collection keeps the original flower and cannot forge completion', () => {
  const row = beginJourney(new Blob(['png']))
  delete row.quest
  row.site = sites[0]
  row.found = row.greeted = true
  restoreSilver(row)
  assert.equal(row.silver, undefined)
  row.silver = ['boat', 'boat', 'tiger', 'boat', 'boat', 'boat', 'boat', 'boat']
  row.memory = 'pending'
  restoreSilver(row)
  assert.equal(row.memory, undefined)
  assert.deepEqual(row.silver, ['boat', 'tiger'])
  for (const item of remainingSilver(row)) {
    Object.assign(row.pose, item.approach)
    assert.equal(collectSilver(row), item)
  }
  assert.equal(stage(row), 'flower')
  assert.ok(validLocation(row))
  assert.equal(row.site, sites[0])
  assert.ok(row.found && row.greeted)
  assert.deepEqual(row.pose, samhoView)
})
