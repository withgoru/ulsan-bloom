import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { framePony, type View } from '../src/memorial/pony/framing.ts'

test('turning the Pony at 1× keeps its outline between the caption and controls', () => {
  // Screen coordinates of the available band, including the iOS home indicator.
  for (const [w, h, top, bottom] of [
    [320, 568, 155, 407],
    [568, 320, 46, 235],
    [390, 844, 165, 675],
    [1280, 720, 81, 605],
  ]) {
    const c = new PerspectiveCamera(35, w / h, 0.1, 160)
    for (const view of ['front', 'profile', 'angle', 'rear'] as const) {
      for (const tilt of [-0.15, 0, 0.4, 0.74]) {
        for (let i = 0; i < 16; i++) {
          framePony(c, view, (i * Math.PI) / 8, tilt, 1, top / h, bottom / h)
          for (const s of [-1, 1]) {
            for (const [x, y, z] of [
              [1.895, 0.278, 1.186],
              [-1.935, 0.278, 1.186],
              [1.295, 1.969, 1.406],
              [3.315, 1.208, 1.31],
              [-3.36, 0.907, 1.238],
              [0.663, 2.47, 0.93],
              [-1.19, 2.47, 0.93],
              [-0.54, 2.495, 0],
              [3.147, 1.71, 1.22],
            ]) {
              const q = new Vector3(x, y, s * z).project(c)
              const row = ((1 - q.y) * h) / 2
              assert.ok(
                Math.abs(q.x) < 1 && row < bottom && row > top && q.z < 1,
                `${w} ${view} ${tilt} ${i}: ${q.x} ${row}`,
              )
            }
          }
        }
      }
    }
  }
})

test('the portrait grille is a close-up with the HD badge and both inner lamps visible', () => {
  const c = new PerspectiveCamera(35, 390 / 844, 0.1, 160)
  function shot(view: View) {
    framePony(c, view, 0, 0, 1, 165 / 844, 675 / 844)
    return new Vector3(3.232, 1.48, 0.874).project(c)
  }
  const front = shot('front')
  const detail = shot('grille')
  assert.ok(Math.abs(detail.x / front.x) > 1.3)
  assert.ok(Math.abs(detail.x) < 1)
  assert.ok(Math.abs(new Vector3(3.222, 1.48, 0).project(c).x) < 0.001)
})
