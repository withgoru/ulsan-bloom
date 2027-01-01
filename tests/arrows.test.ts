import test from 'node:test'
import assert from 'node:assert/strict'
import { Arrows } from '../src/scene/arrows.ts'
import { passable, trailTo } from '../src/walk.ts'
import { places } from '../src/places.ts'
import { distance, start, type Point } from '../src/world.ts'

test('길 안내 화살표는 걷는 동안 바닥에 그대로 있다', () => {
  const to = trailTo(places.find((p) => p.id === 'arch')!.approach)
  const route = to(start).points
  const arrows = new Arrows()
  const lay = (at: Point) => {
    const pose = { ...at, yaw: 0, pitch: 0 }
    arrows.lay(to(pose).points, pose, () => 0, false)
    return arrows.root.children.filter((m) => m.visible).map((m) => ({ x: m.position.x, z: m.position.z }))
  }
  let at = route[1],
    previous = lay(at),
    compared = 0
  for (const next of route.slice(2, 40)) {
    for (let i = 1; i <= 8; i++) {
      const step = { x: at.x + ((next.x - at.x) * i) / 8, z: at.z + ((next.z - at.z) * i) / 8 }
      // A little off to the side, as a thumb on the walking pad would be.
      const aside = { x: step.x + 0.3, z: step.z }
      const now = lay(passable(step, aside) ? aside : step)
      // The nearest and farthest arrows come and go; the rest must not move.
      for (const arrow of now.slice(1, -1)) {
        assert.ok(Math.min(...previous.map((b) => distance(arrow, b))) < 0.01)
        compared++
      }
      previous = now
    }
    at = next
  }
  assert.ok(compared > 200)
})
