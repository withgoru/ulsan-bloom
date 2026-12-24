import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { brotliDecompressSync } from 'node:zlib'
// @ts-expect-error The font scripts are plain JavaScript.
import { titles, uiText } from '../scripts/font-text.mjs'

// Just enough WOFF2 to list the code points a font can draw.
function coverage(path: string) {
  const file = readFileSync(path)
  let at = 48
  const base128 = () => {
    let n = 0,
      byte
    do {
      byte = file[at++]
      n = n * 128 + (byte & 127)
    } while (byte & 128)
    return n
  }
  let offset = 0,
    cmap = -1
  for (let i = file.readUInt16BE(12); i > 0; i--) {
    const flags = file[at++]
    const tag = flags & 63
    if (tag === 63) at += 4
    let length = base128()
    const transformed = tag === 10 || tag === 11 ? flags >> 6 === 0 : flags >> 6 !== 0
    if (transformed) length = base128()
    if (tag === 0) cmap = offset
    offset += length
  }
  const data = brotliDecompressSync(file.subarray(at, at + file.readUInt32BE(20))).subarray(cmap)
  const points = new Set<number>()
  for (let i = 0; i < data.readUInt16BE(2); i++) {
    const table = data.subarray(data.readUInt32BE(8 + i * 8))
    const format = table.readUInt16BE(0)
    if (format === 12)
      for (let g = 0; g < table.readUInt32BE(12); g++) {
        const row = 16 + g * 12
        for (let c = table.readUInt32BE(row); c <= table.readUInt32BE(row + 4); c++) points.add(c)
      }
    if (format === 4) {
      const size = table.readUInt16BE(6)
      for (let s = 0; s < size; s += 2) {
        const end = table.readUInt16BE(14 + s),
          first = table.readUInt16BE(16 + size + s)
        for (let c = first; c <= end && c < 0xffff; c++) points.add(c)
      }
    }
  }
  return points
}

test('the web fonts draw every character they are asked for', async () => {
  for (const [name, text, absent] of [
    // Neither symbol exists in the Google Fonts release; the system font draws it.
    ['garden', await uiText(), '₂⋮'],
    ['YeonSung', await titles(), ''],
  ]) {
    const has = coverage(`public/fonts/${name}.woff2`)
    const missing = [...text].filter((c) => !has.has(c.codePointAt(0)!) && !absent.includes(c))
    assert.equal(missing.join(''), '', name + ': run node scripts/fonts.mjs')
  }
})
