import { animals, entries, pages, ribbonReady, spots, type Page, type RecordAt } from './field.ts'
import { icon } from './icons.ts'
import { plate } from './plates.ts'
import type { Bloom } from './storage.ts'
import { $, button } from './ui.ts'
import { coords, district } from './world.ts'

export const fieldbook = $<HTMLDialogElement>('fieldbook')
const secrets: Record<Page, string> = {
  egret: '긴 발자국',
  duck: '두 줄의 물결',
  swallow: '깃털 한 개',
  salmon: '물보라',
  stars: '은하수 다리',
  chime: '만회정',
  glow: '십리대숲',
}
const prints = new WeakMap<RecordAt, HTMLCanvasElement>()

export function openBook(bloom: Bloom, draw: (at: RecordAt) => HTMLCanvasElement, latest?: Page) {
  const { notes } = bloom
  const found = pages.filter((id) => notes?.[id])
  $('book-count').textContent = found.length + ' / ' + pages.length
  $('animals-count').textContent = animals.filter((id) => notes?.[id]).length + ' / 4'
  $('spots-count').textContent = spots.filter((id) => notes?.[id]).length + ' / 3'
  $('book-ribbon').hidden = !ribbonReady(notes)
  const choose = (id: Page) => {
    const record = notes?.[id]
    for (const key of pages) button('entry-' + key).setAttribute('aria-pressed', String(key === id))
    const preview = $('specimen')
    if (id === 'chime' && record) {
      let image = prints.get(record)
      if (!image) {
        image = draw(record)
        prints.set(record, image)
      }
      preview.replaceChildren(image)
    } else preview.replaceChildren(plate(id, !!record))
    preview.classList.toggle('landscape', id === 'chime' && !!record)
    const label = record ? entries[id].name : secrets[id]
    preview.setAttribute('aria-label', label + (record ? ' · 첫 발견' : ' · 단서'))
    $('entry-name').textContent = label
    $('entry-note').textContent = record ? entries[id].line : entries[id].hint
    $('entry-status').textContent = record
      ? district(record.pose) + '  ·  ' + new Date(record.date).toLocaleDateString('ko-KR')
      : '발견 단서'
    $('entry-where').hidden = !record
    $('entry-where').textContent = record ? '가상정원  ' + coords(record.pose) : ''
  }
  function item(id: Page) {
    const known = !!notes?.[id]
    const label = document.createElement('span')
    label.textContent = known && animals.some((a) => a === id) ? entries[id].name : secrets[id]
    const b = document.createElement('button')
    b.id = 'entry-' + id
    b.className = 'plate' + (known ? ' collected' : '')
    b.setAttribute('aria-label', label.textContent + (known ? ' 기록 보기' : ' 단서 보기'))
    b.append(plate(id, known), label)
    if (known) b.append(icon('check'))
    b.onclick = () => choose(id)
    return b
  }
  $('animals').replaceChildren(...animals.map(item))
  $('spots').replaceChildren(...spots.map(item))
  const last = found.sort((a, b) => notes![b]!.date - notes![a]!.date)[0]
  choose(latest ?? last ?? 'egret')
  fieldbook.showModal()
  fieldbook.scrollTop = 0
}
