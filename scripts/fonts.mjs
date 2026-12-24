// Rebuild the two web fonts from Google Fonts after adding on-screen text:
//   node scripts/fonts.mjs && npm test
// Only the list of distinct characters is sent.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { titles, uiText } from './font-text.mjs'

const agent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36'
async function get(url) {
  const reply = await fetch(url, { headers: { 'User-Agent': agent } })
  if (!reply.ok) throw new Error(reply.status + ' ' + url)
  return reply
}
const ascii = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).join('')
for (const [file, family, text] of [
  ['garden', 'Noto Sans KR:wght@100..900', await uiText()],
  ['YeonSung', 'Yeon Sung', await titles()],
]) {
  const query = new URLSearchParams({ family, text: [...new Set(ascii + text)].sort().join('') })
  const css = await (await get('https://fonts.googleapis.com/css2?' + query)).text()
  const urls = [...css.matchAll(/src: url\(([^)]+)\)/g)]
  if (urls.length !== 1) throw new Error('unexpected reply for ' + family)
  const font = new Uint8Array(await (await get(urls[0][1])).arrayBuffer())
  await writeFile(join('public/fonts', file + '.woff2'), font)
  console.log(file, font.length, 'bytes')
}
