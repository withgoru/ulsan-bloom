// Development-only review. Use the game's geometry and cameras, without creating a player or a save.
import { Scene, WebGLRenderer } from 'three'
import { Structure } from '../../../src/scene/structure.ts'
import { bigCrown } from '../../../src/memorial/stadium.ts'
import { Venue } from '../../../src/memorial/venue.ts'
import { MaskStudy } from '../../../src/memorial/study.ts'

const runtime = document.querySelector('#runtime')
const notes = {
  air: '지붕 가운데 열린 사각형을 내려다보세요. 상층과 하층 모두 파란 좌석이고, 글씨는 밝은 파란색입니다.',
  gate: '진입 광장에서 흰 철골 기둥과 지붕을 지탱하는 케이블을 살펴봅니다.',
  west: '양쪽의 승강기 타워 사이로 유리 로비와 세 곳의 출입구가 이어집니다.',
  south: document.querySelector('#view-note').textContent,
  night: '해가 지면 처마 위로 솟은 철골에 주황빛이, 관중석에는 푸른빛이 들어옵니다.',
}

function mount(panel, build) {
  const canvas = panel.querySelector('canvas')
  try {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' })
    const view = build(renderer)
    panel.classList.add('ready')
    view.mount(panel)
    new ResizeObserver(() => view.draw()).observe(canvas)
    canvas.addEventListener('webglcontextrestored', () => view.draw())
    return true
  } catch (error) {
    panel.classList.remove('ready')
    runtime.textContent = '입체 모형을 열 수 없는 환경에서는 사진과 영상으로 살펴보세요.'
    console.warn('WebGL preview unavailable', error)
    return false
  }
}

const venue = document.querySelector('#venue')
if (
  mount(venue, (renderer) => {
    const body = new Structure()
    bigCrown(body)
    body.show(new Scene(), { x: 0, z: 0 }, 0, 0)
    return new Venue(renderer, body.root)
  })
) {
  runtime.textContent = '게임과 같은 모형을 사용하는 개발용 화면입니다. 산책 기록은 바뀌지 않습니다.'
  const views = [...venue.querySelectorAll('[data-venue]')]
  const pick = () => views.find((button) => button.dataset.venue === location.hash.slice(1))
  for (const button of views) {
    button.addEventListener('click', () => {
      const id = button.dataset.venue
      document.querySelector('#view-note').textContent = notes[id]
      history.replaceState(null, '', '#' + id)
    })
  }
  if (pick()) pick().click()
  else {
    // Keep direct links to the mask and the film when initializing the south view.
    const url = location.href
    views.find((button) => button.dataset.venue === 'south').click()
    history.replaceState(null, '', url)
  }
  window.addEventListener('hashchange', () => {
    if (!pick()) return
    pick().click()
    venue.scrollIntoView()
  })
}

const mask = document.querySelector('#mask')
const observer = new IntersectionObserver((entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return
  observer.disconnect()
  mount(mask, (renderer) => new MaskStudy(renderer))
})
observer.observe(mask)
