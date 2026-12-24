// The characters each web font has to draw, shared by the builder and its test.
import { readdir, readFile } from 'node:fs/promises'

const wide = (text) => [...new Set(text)].filter((c) => c.codePointAt(0) > 126 && /\S/u.test(c)).join('')

export async function uiText() {
  const files = (await readdir('src', { recursive: true })).filter((f) => /\.(ts|js|css)$/.test(f))
  const sources = await Promise.all(['index.html', ...files.map((f) => 'src/' + f)].map((f) => readFile(f, 'utf8')))
  return wide(sources.join(''))
}

// Everything set in the title face: the home screen and postcard heading, the
// bridge plaque, both film captions, memorial exhibits and the mask.
export async function titles() {
  const { films } = await import('../src/films.ts')
  const { names } = await import('../src/memorial/stories.ts')
  return wide(
    [
      '나의 꽃을 찾아서 십리대밭교 처용탈',
      '달빛 아래 처용무 우리가 피운 정원 삼산·여천의 새봄 말뫼의 눈물',
      ...Object.values(films).map((f) => f.title),
      ...Object.values(names),
    ].join(''),
  )
}
