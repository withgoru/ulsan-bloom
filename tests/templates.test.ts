import test from 'node:test'
import assert from 'node:assert/strict'
import { blank, palette, templates, validFlower } from '../src/templates.ts'

test('ten independent flower designs, each paintable with the original thirteen colors', () => {
  assert.equal(new Set(templates.map((t) => t.id)).size, 10)
  assert.equal(new Set(templates.map((t) => t.name)).size, 10)
  assert.equal(palette.length, 13)
  for (const template of templates) {
    const draft = blank(template)
    assert.equal(draft.fills.length, template.areas.length)
    assert.equal(validFlower(draft), false)
    draft.fills[0] = [12]
    assert.ok(validFlower(draft))
    assert.equal(blank(template).fills[0], null)
    assert.ok(validFlower({ ...draft, fills: template.areas.map((a) => a.example) }))
  }
})

test('ignore old pixels, unknown shapes, sparse arrays, extra colors and out-of-palette values', () => {
  const good = blank()
  good.fills[2] = [0, 12]
  assert.ok(validFlower(good))
  for (const bad of [
    null,
    undefined,
    'rose',
    new Blob(['art']),
    { ...good, version: 2 },
    { ...good, template: 'custom' },
    { ...good, template: '__proto__' },
    { ...good, fills: good.fills.slice(1) },
    { ...good, fills: [...good.fills, null] },
  ]) {
    assert.equal(validFlower(bad), false)
  }
  for (const paint of [
    undefined,
    '#888',
    [],
    [1, 2, 3],
    [0, 13],
    [-1],
    [0.5],
    [NaN],
    [Infinity],
    [null],
    [false],
    ['0'],
    new Array(1),
  ]) {
    const fills: unknown[] = [...good.fills]
    fills[0] = paint
    assert.equal(validFlower({ ...good, fills }), false)
  }
  const sparse = good.fills.slice()
  delete sparse[0]
  assert.equal(validFlower({ ...good, fills: sparse }), false)
})
