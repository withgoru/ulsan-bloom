import { $, button } from './ui.ts'
import { silverMedal } from './engravings.ts'
import { motifs, type Motif } from './silver.ts'
import { bearing, type Point } from './world.ts'
import type { Bloom } from './storage.ts'

export const album = $<HTMLDialogElement>('album')
export const lesson = $<HTMLDialogElement>('lesson')
const images = new Map<string, string>()
export function coinImage(item: Motif) {
  if (!images.has(item.id)) images.set(item.id, silverMedal(item.id).toDataURL())
  return images.get(item.id)!
}
export function silverCounter(bloom: Bloom, goal?: Motif) {
  const current = bloom.silver?.length ?? 0
  const count = current + ' / ' + motifs.length
  $('silver-count').textContent = count
  $('silver-key').querySelector('b')!.textContent = goal
    ? goal.name + ' 은화'
    : '은화 ' + current + '/' + motifs.length
  $('silver').classList.toggle('tracking', !!goal)
  $('silver').classList.toggle('complete', current === motifs.length)
  $<HTMLImageElement>('silver-symbol').src = coinImage(goal ?? motifs[2])
  button('silver').setAttribute('aria-label', '암각화 은화 수첩 · ' + count)
}
export function silverTask(bloom: Bloom, goal: Motif, step?: Point) {
  const badge = $('task-icon')
  $('mission').dataset.stage = 'silver'
  $('mission-title').textContent = goal.name + ' 은화'
  $('site').textContent = goal.area
  $('portrait').hidden = true
  badge.hidden = $('task-count').hidden = false
  const n = bloom.silver?.length ?? 0
  $('task-count').textContent = n + ' / ' + motifs.length
  badge.style.setProperty('--portion', (n * 360) / motifs.length + 'deg')
  badge.style.setProperty('--direction', bearing(bloom.pose, step ?? goal.approach) - bloom.pose.yaw + 'rad')
}
export function openAlbum(bloom: Bloom, target: Motif | undefined, select: (m: Motif) => void) {
  const current = bloom.silver?.length ?? 0,
    complete = current === motifs.length
  $('album-count').textContent = current + ' / ' + motifs.length
  $('motifs').replaceChildren(
    ...motifs.map((m) => {
      const done = bloom.silver?.includes(m.id)
      const b = document.createElement('button')
      b.id = 'motif-' + m.id
      b.setAttribute('aria-pressed', String(m === target))
      b.disabled = !!done
      const img = new Image()
      img.src = coinImage(m)
      img.alt = ''
      const title = document.createElement('strong'),
        hint = document.createElement('small')
      title.textContent = m.name
      hint.textContent = done ? '수집 완료' : m.area
      b.append(img, title, hint)
      b.onclick = () => {
        album.close()
        select(m)
      }
      return b
    }),
  )
  $('memory-open').hidden = !complete
  $('next-silver').hidden = complete
  $('silver-prompt').textContent = complete
    ? '여덟 형상을 모두 모았어요. 삼호 강변의 기억을 다시 볼 수 있어요.'
    : '은화를 골라 길을 찾으세요. 모두 모으면 삼호 강변으로 이동해요.'
  album.showModal()
  album.scrollTop = 0
}
export function showLesson() {
  $('impressions').replaceChildren(
    ...motifs.map((m) => {
      const img = new Image()
      img.src = coinImage(m)
      img.alt = ''
      return img
    }),
  )
  lesson.showModal()
  lesson.scrollTop = 0
}
