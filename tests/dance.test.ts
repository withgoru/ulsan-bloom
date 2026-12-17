import test from 'node:test'
import assert from 'node:assert/strict'
import { MeshStandardMaterial, Vector3 } from 'three'
import { sleeve } from '../src/memorial/costume.ts'
import { silkPanel } from '../src/memorial/drape.ts'
import { Hansam, silkLength, spans } from '../src/memorial/hansam.ts'
import { formation, pose } from '../src/memorial/steps.ts'

test('all five dancers keep their planted foot still and reach the five directions', () => {
  const marks = [
    [-3.67, 0],
    [0, -3.44],
    [0, 0],
    [0, 3.44],
    [3.67, 0],
  ]
  for (const [i, [x, z]] of marks.entries()) {
    assert.ok(formation(i, 11).distanceTo(new Vector3(x, 0, z)) < 1e-8)
    let last = pose(i, 0)
    const lifted = [0, 0]
    let low = Infinity,
      high = 0
    for (let f = 1; f <= 20 * 48; f++) {
      const p = pose(i, f / 48)
      low = Math.min(low, p.hip.y)
      high = Math.max(high, p.hip.y)
      assert.equal(Math.min(...p.feet.map((foot) => foot.at.y)), 0)
      assert.ok(p.feet[0].at.distanceTo(p.feet[1].at) > 0.15)
      for (const [j, foot] of p.feet.entries()) {
        const old = last.feet[j]
        if (foot.at.y === 0 && old.at.y === 0) {
          assert.ok(foot.at.distanceTo(old.at) < 1e-8)
          assert.ok(Math.abs(foot.yaw - old.yaw) < 1e-8)
        }
        lifted[j] = Math.max(lifted[j], foot.at.y)
        const { shoulder, elbow, hand } = p.arms[j]
        assert.ok(Math.abs(shoulder.distanceTo(elbow) - 0.306 * p.size) < 1e-8)
        assert.ok(Math.abs(hand.distanceTo(elbow) - 0.367 * p.size) < 1e-8)
      }
      last = p
    }
    assert.ok(high - low > 0.15)
    assert.ok(lifted.every((h) => h > 0.12))
  }
})

test('all ten hems trail their hands, rise, fold and fall without stretching or sinking into the stage', () => {
  for (let i = 0; i < 5; i++) {
    const silk = new Hansam(i)
    const stats = silk.cloth.map(() => ({ high: 0, low: 0, bend: 0, hand: 0, tip: 0, handAt: 0, tipAt: 0 }))
    for (let frame = 0; frame <= 20 * 48; frame++) {
      const time = frame / 48
      const p = pose(i, time)
      silk.sample(time, p)
      for (const [j, sheet] of silk.cloth.entries()) {
        const nodes = sheet.display,
          hand = p.arms[j].hand
        assert.ok(hand.equals(nodes[1]))
        assert.ok(nodes.every((q) => q.y >= 0 && Number.isFinite(q.lengthSq())))
        const tip = nodes[3 * spans + 1]
        let len = 0
        for (let row = 1; row <= spans; row++) len += nodes[3 * row + 1].distanceTo(nodes[3 * row - 2])
        assert.ok(Math.abs(len - silkLength) < silkLength * 0.08)
        const s = stats[j]
        s.high = Math.max(s.high, tip.y - hand.y)
        s.low = Math.min(s.low, tip.y - hand.y)
        s.bend = Math.max(s.bend, len - tip.distanceTo(hand))
        if (time > 5.1 && time < 6.58) {
          if (hand.y > s.hand) {
            s.hand = hand.y
            s.handAt = time
          }
          if (tip.y > s.tip) {
            s.tip = tip.y
            s.tipAt = time
          }
        }
      }
    }
    for (const s of stats) {
      assert.ok(s.high > 0.55 && s.low < -0.9 && s.bend > 0.42)
      assert.ok(s.tipAt - s.handAt > 0.1 && s.tipAt - s.handAt < 0.45)
    }
  }
})

test('pauses, skipped frames, the curtain call and a replay do not change the same instant of silk', () => {
  const film = new Hansam(2)
  const sample = (t: number) => {
    film.sample(t, pose(2, t))
    return film.cloth.flatMap((sheet) => sheet.display.map((p) => p.toArray()))
  }
  const at = 5.843
  const expected = sample(at)
  assert.deepEqual(sample(at), expected)
  sample(0)
  for (let n = 1; n / 24 < at; n++) sample(n / 24)
  assert.deepEqual(sample(at), expected)
  sample(14.32)
  assert.deepEqual(sample(at), expected)
  film.settle(pose(2, 20))
  assert.deepEqual(sample(at), expected)
})

test('the gathered cuffs and the edges of the silk stay joined in close and distant shots', () => {
  const material = new MeshStandardMaterial()
  const levels = [true, false].map((fine) => ({
    cloth: silkPanel(material, 0, fine),
    cuff: sleeve(material, fine),
  }))
  for (let i = 0; i < 5; i++) {
    const silk = new Hansam(i)
    for (const time of [0, 4.42, 5.76, 6.04, 10.6, 15.45, 18.4, 20]) {
      const p = pose(i, time)
      const trail = pose(i, Math.max(0, time - 0.153))
      silk.sample(time, p)
      for (const [j, arm] of p.arms.entries()) {
        for (const { cloth, cuff } of levels) {
          cuff.update(arm, trail.arms[j], time)
          cloth.update(silk.cloth[j].display, time)
          const a = cuff.mesh.geometry
          const b = cloth.mesh.geometry
          const around = a.parameters.widthSegments
          const across = b.parameters.widthSegments
          // The last sleeve ring closes flat. Its opposing sides grip the
          // two ends of the first row of the silk.
          const seam = a.attributes.position.count - around - 1
          const point = (n: number) => new Vector3().fromBufferAttribute(b.attributes.position, n)
          for (const [from, to] of [
            [seam, 0],
            [seam + around / 2, across],
          ]) {
            const edge = new Vector3().fromBufferAttribute(a.attributes.position, from)
            assert.ok(edge.distanceTo(point(to)) < 1e-6)
          }
          assert.ok(point(across / 2).distanceTo(arm.hand) < 1e-6)
          for (let k = 0; k < b.attributes.position.count; k++) {
            assert.ok(b.attributes.position.getY(k) > 0)
          }
        }
      }
    }
  }
})
