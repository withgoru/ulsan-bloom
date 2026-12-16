import test from 'node:test'
import assert from 'node:assert/strict'
import { beginJourney, practice, stage, nextStop, collect } from '../src/journey.ts'
import { places } from '../src/places.ts'
import { validLocation } from '../src/storage.ts'
import { distance, sites, start } from '../src/world.ts'
import { Lens } from '../src/zoom.ts'

function ready() {
  const row = beginJourney(new Blob(['art']))
  practice(row, 'map')
  practice(row, 'look')
  practice(row, 'walk')
  return row
}

test('lessons work in any order, count once and cannot award an early coin', () => {
  const art = new Blob(['original'])
  const row = beginJourney(art)
  assert.equal(stage(row), 'practice')
  assert.ok(validLocation(structuredClone(row)))
  assert.ok(practice(row, 'look'))
  assert.ok(!practice(row, 'look'))
  assert.ok(practice(row, 'map'))
  Object.assign(row.pose, places[0].approach)
  assert.equal(collect(row), undefined)
  assert.equal(nextStop(row), undefined)
  assert.equal(row.site, undefined)
  assert.ok(practice(row, 'walk'))
  assert.equal(stage(row), 'coins')
  assert.equal(nextStop(row), places[0])
  assert.equal(collect(row), places[0])
  assert.equal(collect(row), undefined)
  assert.equal(nextStop(row), places[2])
  assert.ok(validLocation(structuredClone(row)))
  assert.equal(row.art, art)
  assert.ok(!practice(row, 'walk'))
  assert.deepEqual(row.quest!.coins, ['arch'])
  assert.notDeepEqual(row.pose, start)
})

test('a single draw at the fourth different stop, with a reachable site away from the final coin', () => {
  const possible = new Set<string>()
  for (let last = 0; last < places.length; last++) {
    const order = [...places.slice(last + 1), ...places.slice(0, last + 1)]
    for (let n = 0; n < sites.length; n++) {
      let attempts = 0
      const random = () => {
        attempts++
        return (n + 0.5) / sites.length
      }
      let row = ready()
      for (const [i, place] of order.entries()) {
        Object.assign(row.pose, place.approach)
        row.pose.x -= 2.1
        assert.equal(collect(row, random), undefined)
        Object.assign(row.pose, place.approach)
        assert.equal(collect(row, random), place)
        assert.equal(collect(row, random), undefined)
        assert.equal(attempts, i === 3 ? 1 : 0)
        assert.equal(row.quest?.coins.length, i + 1)
        assert.ok(validLocation(row))
        if (i < 3) {
          assert.equal(row.site, undefined)
          row = structuredClone(row)
        }
      }
      assert.equal(stage(row), 'flower')
      assert.equal(nextStop(row), undefined)
      const site = row.site!
      possible.add(site.id)
      assert.ok(distance(row.pose, site) > 12)
      assert.ok(validLocation(structuredClone(row)))
      assert.equal(collect(row, random), undefined)
      assert.equal(row.site, site)
      assert.equal(attempts, 1)
    }
  }
  assert.deepEqual(possible, new Set(sites.map((s) => s.id)))
})

test('unfinished saves cannot masquerade as planted flowers or skip lessons', () => {
  const q = ready()
  assert.ok(!validLocation({ ...q, quest: undefined }))
  assert.ok(!validLocation({ ...q, greeted: true }))
  assert.ok(!validLocation({ ...q, found: true }))
  assert.ok(!validLocation({ ...q, quest: { practice: ['map'], coins: ['tower'] } }))
  assert.ok(!validLocation({ ...q, quest: { practice: ['map', 'map', 'map'], coins: [] } }))
  q.quest!.coins = ['tower', 'tower']
  assert.ok(!validLocation(q))
  q.quest!.coins = places.map((p) => p.id)
  assert.ok(!validLocation(q))
  assert.ok(validLocation({ ...q, site: sites[0] }))
  assert.ok(validLocation({ ...q, site: sites[0], quest: undefined, found: true }))
})

test('bounded zoom keeps fractional wheel input and uses the same tenths as the readout', () => {
  const lens = new Lens()
  assert.equal(lens.value, 1)
  assert.ok(!lens.wheel(-8, 0))
  assert.ok(!lens.wheel(-8, 0))
  assert.ok(lens.wheel(-8, 0))
  assert.equal(lens.value, 1.1)
  assert.ok(lens.wheel(-50, 1))
  assert.equal(lens.value, 3)
  assert.ok(!lens.set(9.5))
  assert.ok(lens.wheel(1, 2))
  assert.equal(lens.value, 1.8)
  assert.ok(lens.wheel(100000, 0))
  assert.equal(lens.value, 1)
  assert.ok(!lens.set(0.45))
})
