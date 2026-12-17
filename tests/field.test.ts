import test from 'node:test'
import assert from 'node:assert/strict'
import { Focus, restoreNotes, ribbonReady, spotInView, type RecordAt } from '../src/field.ts'
import { beginJourney } from '../src/journey.ts'
import { bearing, milkyWay, pavilionPoint, start } from '../src/world.ts'

test('observation requires two continuous seconds, no idle or invisible credit', () => {
  const f = new Focus()
  f.advance('egret', 3600)
  assert.equal(f.fraction, 0)
  for (let i = 0; i < 7; i++) assert.equal(f.advance('egret', 0.25), undefined)
  f.advance(undefined, 0.1)
  assert.equal(f.fraction, 0)
  f.advance('egret', 0.1)
  f.advance('egret', 0.15)
  f.reset()
  f.advance('duck', 0.1)
  for (let i = 0; i < 7; i++) assert.equal(f.advance('duck', 0.25), undefined)
  assert.equal(f.advance('duck', 0.25), 'duck')
  assert.equal(f.fraction, 0)
})

test('a brief gap between swallows neither resets nor completes the entry', () => {
  const f = new Focus()
  f.advance('swallow', 0)
  for (let i = 0; i < 7; i++) f.advance('swallow', 0.25)
  assert.equal(f.advance(undefined, 0.32), undefined)
  assert.equal(f.fraction, 0.875)
  assert.equal(f.advance('swallow', 0.25), 'swallow')
  f.advance('swallow', 0)
  f.advance('swallow', 0.2)
  f.advance(undefined, 0.42)
  assert.equal(f.fraction, 0)
})

test('only the central glass panels work, facing either bank', () => {
  const a = milkyWay.points[0],
    b = milkyWay.points.at(-1)!
  const pose = { x: 193.5, z: 97, yaw: bearing(a, b), pitch: -0.92 }
  assert.equal(spotInView(pose, false), 'stars')
  assert.equal(spotInView({ ...pose, yaw: bearing(b, a) }, false), 'stars')
  assert.equal(spotInView({ ...pose, yaw: pose.yaw + Math.PI / 2 }, false), undefined)
  assert.equal(spotInView({ ...pose, pitch: -0.2 }, false), undefined)
  for (const pt of [a, b]) assert.equal(spotInView({ ...pose, ...pt }, false), undefined)
})

test('the pavilion recognizes the river through the bays but not a column, the stairs or the back', () => {
  const yaw = Math.atan2(-0.8, -0.6)
  const view = (u: number, d: number, angle = yaw) =>
    spotInView({ ...pavilionPoint(u, d), yaw: angle, pitch: 0 }, false)
  for (const u of [-2.08, 0, 2.08]) assert.equal(view(u, 0), 'chime')
  for (const u of [-1.05, 1.05]) assert.equal(view(u, 0), undefined)
  assert.equal(view(0, -3), undefined)
  assert.equal(view(0, 0, yaw + Math.PI), undefined)
})

test('flower lights need a discovered flower, the Sipri path and a high gaze', () => {
  const here = { x: 263.83, z: 125.31, yaw: -1.44, pitch: 0.89 }
  assert.equal(spotInView(here, false), undefined)
  assert.equal(spotInView({ ...here, pitch: 0.03 }, true), undefined)
  assert.equal(spotInView({ ...here, x: 128, z: 74 }, true), undefined)
  assert.equal(spotInView(here, true), 'glow')
})

test('journal recovery keeps only valid viewpoints and never gates the original walk', () => {
  const garden = beginJourney(new Blob())
  restoreNotes(garden)
  assert.equal(garden.notes, undefined)
  const record: RecordAt = {
    pose: start,
    look: 'film',
    frame: 3000,
    date: 1750000000000,
    zoom: 2,
    aspect: 1.6,
  }
  garden.notes = {
    egret: record,
    duck: { ...record, zoom: 1 },
    swallow: { ...record, frame: NaN },
    salmon: { ...record, pose: { ...start, z: -500 } },
    stars: record,
    glow: record,
    chime: record,
  }
  restoreNotes(garden)
  assert.deepEqual(garden.notes, { egret: record })
  const portrait = { ...record, aspect: 390 / 844 }
  garden.notes = {
    egret: record,
    duck: portrait,
    swallow: { ...record, aspect: 0 },
    salmon: { ...record, aspect: 0.001 },
  }
  restoreNotes(garden)
  assert.deepEqual(garden.notes, { egret: record, duck: portrait })
  assert.equal(ribbonReady(garden.notes), false)
  assert.equal(ribbonReady({ ...garden.notes, duck: record, swallow: record, salmon: record }), true)
})
