import { coinImage } from './album.ts'
import { isSilver, motifs, type Destination } from './silver.ts'
import { $ } from './ui.ts'
import { lessons, stage, type Lesson } from './journey.ts'
import { icon } from './icons.ts'
import { places, type Place } from './places.ts'
import type { Bloom } from './storage.ts'
import { medal } from './medal.ts'
import { bearing, type Point } from './world.ts'

const tasks: Record<Lesson, [string, string, string]> = {
  walk: ['걷기', 'WASD 또는 방향키로 걷기', '왼쪽 패드로 걷기'],
  look: ['둘러보기', '마우스로 화면 드래그', '오른쪽 화면 밀기'],
  map: ['지도 열기', '미니맵 또는 M 키 누르기', '오른쪽 아래 지도 누르기'],
}
const badge = new Map<Place['id'], string>()
function stamp(place: Place) {
  if (!badge.has(place.id)) badge.set(place.id, medal(place.id).toDataURL())
  return badge.get(place.id)!
}

export const journal = $<HTMLDialogElement>('journal')
export function drawJournal(bloom: Bloom, touch: boolean, choose: (place: Place) => void) {
  const phase = stage(bloom),
    q = bloom.quest
  const active = ['practice', 'coins', 'flower'].indexOf(phase)
  for (const [i, el] of Array.from($('stages').children).entries()) {
    el.classList.toggle('current', active === i)
    el.classList.toggle('done', active > i || bloom.found)
  }
  const practice = $('practice-list'),
    collection = $('collection')
  const learning = phase === 'practice'
  practice.hidden = !learning
  collection.hidden = learning || !q
  if (learning) {
    $('task-prompt').textContent = '세 가지 조작을 연습하면 명소마다 코인이 나타나요.'
    practice.replaceChildren(
      ...lessons.map((key) => {
        const li = document.createElement('li')
        const done = q!.practice.includes(key)
        const name = document.createElement('b')
        name.textContent = tasks[key][0]
        li.classList.toggle('done', done)
        const hint = document.createElement('small')
        hint.textContent = done ? '연습 완료' : tasks[key][touch ? 2 : 1]
        li.append(icon(done ? 'check' : key === 'look' ? 'pointer' : key), name, hint)
        return li
      }),
    )
  } else {
    $('task-prompt').textContent =
      phase === 'coins'
        ? '코인 ' + q!.coins.length + ' / 4  ·  금빛 코인 가까이 걸어가세요.'
        : bloom.found
          ? '내 꽃을 찾았어요. 마음에 드는 화풍으로 기념사진을 남겨보세요.'
          : bloom.site!.name + '에 내 꽃이 피었어요. 지도에서 내 꽃을 골라보세요.'
    collection.replaceChildren(
      ...places.map((place) => {
        const el = document.createElement('button')
        const taken = q?.coins.includes(place.id)
        const img = new Image()
        img.src = stamp(place)
        img.alt = ''
        const label = document.createElement('b')
        label.textContent = place.name
        const state = document.createElement('small')
        el.classList.toggle('taken', Boolean(taken))
        state.append(icon(taken ? 'check' : 'route'), taken ? '수집 완료' : '길 안내')
        el.append(img, label, state)
        el.onclick = () => {
          journal.close()
          choose(place)
        }
        return el
      }),
    )
  }
  $('journal-note').textContent = learning
    ? '걷는 동안에도 위쪽 목표를 눌러 수첩을 열 수 있어요.'
    : phase === 'coins'
      ? '코인 넷을 모으면 정원 어딘가에 내 꽃이 피어요.'
      : '처음으로 돌아가 같은 꽃으로 퀘스트를 다시 시작할 수 있어요.'
}

export function taskHud(
  bloom: Bloom,
  touch: boolean,
  place: Place | undefined,
  step: Point | undefined,
  elevated: boolean,
) {
  const phase = stage(bloom)
  const quest = !elevated && phase !== 'flower'
  const badge = $('task-icon'),
    count = $('task-count')
  $('mission').dataset.stage = elevated ? 'terrace' : phase
  $('portrait').hidden = quest
  badge.hidden = count.hidden = !quest
  if (!quest) return
  const q = bloom.quest!
  const learn = phase === 'practice'
  const n = learn ? q.practice.length : q.coins.length
  const total = learn ? lessons.length : places.length
  count.textContent = n + ' / ' + total
  badge.style.setProperty('--portion', (n / total) * 360 + 'deg')
  $('mission-title').textContent = learn ? '조작 연습' : '명소 코인 모으기'
  const current = lessons.find((t) => !q.practice.includes(t))
  if (learn && current) {
    $('site').textContent = tasks[current][touch ? 2 : 1]
  } else if (place) {
    $('site').textContent = place.name + (q.coins.includes(place.id) ? ' 안내판' : ' 코인')
    const yaw = step
      ? bearing(bloom.pose, step) - bloom.pose.yaw
      : bearing(bloom.pose, place.approach) - bloom.pose.yaw
    badge.style.setProperty('--direction', yaw + 'rad')
  }
}

let rewardTimer = 0
export function reward(place: Destination, bloom: Bloom) {
  const el = $('reward'),
    site = bloom.site
  const silver = isSilver(place)
  if (silver) {
    $<HTMLImageElement>('reward-image').src = coinImage(place)
    $('reward-title').textContent = place.name + ' 은화 · ' + bloom.silver!.length + ' / ' + motifs.length
    $('reward-text').textContent = '왼쪽 위 은화 수첩을 열어보세요'
  } else {
    $<HTMLImageElement>('reward-image').src = site ? $<HTMLImageElement>('portrait').src : stamp(place)
    $('reward-title').textContent = place.name + ' 코인  ·  ' + bloom.quest!.coins.length + ' / 4'
    $('reward-text').textContent = site ? site.name + '에 내 꽃이 피었어요!' : '금빛 코인을 주웠어요!'
  }
  el.classList.toggle('silver', silver)
  clearTimeout(rewardTimer)
  el.hidden = false
  el.getAnimations({ subtree: true }).forEach((animation) => {
    animation.currentTime = 0
  })
  rewardTimer = window.setTimeout(() => (el.hidden = true), !silver && site ? 4600 : 2300)
}
