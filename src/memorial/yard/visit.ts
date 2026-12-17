import {
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  type BufferGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { clamp } from '../../world.ts'
import { frameView, views, type Stop } from './framing.ts'
import { moveLift } from './goliath.ts'
import { holdSection } from './hold.ts'
import { harbour } from './ports.ts'
import { YardLight } from './lighting.ts'
import { Sea } from './sea.ts'

const stops: Record<Stop, { title: string; place: string; text: string }> = {
  malmo: {
    title: '말뫼의 눈물',
    place: '스웨덴 말뫼  ·  2002',
    text: '1,500톤을 들던 코쿰스 크레인의 매각가는 1달러였어요. 구매자가 해체비를 부담하는 조건이었죠. 항구의 상징을 떠나보낸 시민들의 아쉬움은 ‘말뫼의 눈물’이라는 이름에 남았어요.',
  },
  ulsan: {
    title: '땅 위에서 배를 짓다',
    place: '울산  ·  2003년 이후',
    text: '울산에서 다시 조립한 골리앗 크레인은 거대한 선체 블록을 들어 올렸어요. 바닷물을 채우는 도크 밖에서도 배를 조립할 수 있었죠. 개조 후에는 1,600톤까지 들게 됐어요.',
  },
  lng: {
    title: 'LNG 운반선',
    place: '울산의 조선 기술  ·  바다 위에서',
    text: '천연가스를 영하 162°C까지 식히면 액체가 되고 부피가 약 600분의 1로 줄어요. 이 온도를 지키며 먼 바다를 건너려면 어떤 기술이 필요할까요?',
  },
  deck: {
    title: '화물창과 배관',
    place: '갑판  ·  초저온 화물',
    text: '흰 덮개 아래 화물창에는 얇은 금속 막과 두꺼운 단열층이 있어요. 가운데 배관은 부두와 연결돼 LNG를 싣고 내려요. 극저온을 견디는 소재와 정밀한 용접이 이 배의 가치를 높여요.',
  },
  section: {
    title: '화물창 단면',
    place: '갑판 아래  ·  멤브레인 방식의 예',
    text: '안쪽의 주름진 스테인리스 막은 LNG를 담고, 노란 단열재는 열이 들어오는 것을 늦춰요. 단열재 사이의 보조막은 누출에 대비해요. 각 층의 두께를 키운 모형이에요.',
  },
  bridge: {
    title: '배의 눈과 귀, 선교',
    place: '선미  ·  항해와 안전',
    text: '긴 창 너머에서 항해사들이 항로와 주변 선박을 살펴요. 위쪽에는 레이더와 통신 안테나가, 옆에는 주황색 구명정이 있어요. 울산에서 배 한 척을 만들려면 이 장비를 만드는 일터도 함께 움직여요.',
  },
}
export class YardVisit {
  private reduce = matchMedia('(prefers-reduced-motion: reduce)')
  private renderer: WebGLRenderer
  private models = new Scene()
  private scene = new Scene()
  private sea = new Sea(this.scene)
  private light = new YardLight()
  private section?: Group
  private boat: Group
  private camera = new PerspectiveCamera(37, 1, 0.035, 235)
  private source: Group
  private ports: Partial<Record<'malmo' | 'ulsan', Group>> = {}
  private borrowed = new Set<Mesh>()
  private abort?: AbortController
  private panel?: HTMLElement
  private at: Stop = 'lng'
  private yaw = 0
  private tilt = 0
  private zoom = 1
  private timer = 0
  private frame = 0
  private shadow = true
  private clean = false
  private lift = 0
  private raised = false
  private last = 0
  private slow = 0
  private draggingUntil = 0

  constructor(renderer: WebGLRenderer, yard: Group) {
    this.renderer = renderer
    this.source = yard
    this.boat = this.copy('carrier')
    this.boat.position.set(0, 0, 0)
    this.light.include(this.boat)
    this.models.add(this.boat)
    this.scene.add(this.models)
  }
  private copy(name: string) {
    // Reuse the miniature's geometry and texture. Its park shadow uniforms
    // belong to a different coordinate system, so use local materials.
    const model = this.source.getObjectByName(name)!.clone(true) as Group
    model.traverse((m) => {
      m.visible = true
      if (!(m instanceof Mesh)) return
      m.material = m.material.clone()
      this.borrowed.add(m)
    })
    model.visible = true
    return model
  }
  private lever() {
    const el = this.panel!.querySelector<HTMLButtonElement>('#yard-lift')!
    el.setAttribute('aria-pressed', String(this.raised))
    el.querySelector('span')!.textContent = this.raised ? '블록 내리기' : '블록 올리기'
    el.hidden = this.at !== 'ulsan'
    const cut = this.panel!.querySelector<HTMLButtonElement>('#yard-cut')!
    cut.hidden = this.at !== 'deck' && this.at !== 'section'
    cut.setAttribute('aria-pressed', String(this.at === 'section'))
    cut.querySelector('span')!.textContent = this.at === 'section' ? '갑판으로' : '단면 보기'
  }
  private select(id: Stop) {
    const p = this.panel!
    this.at = id
    this.yaw = this.tilt = 0
    this.zoom = 1
    const port = id === 'malmo' || id === 'ulsan'
    this.lever()
    this.draggingUntil = 0
    if (port && !this.ports[id]) {
      const dock = harbour(id === 'malmo')
      if (id === 'ulsan') dock.add(this.copy('goliath'))
      this.ports[id] = dock
      this.light.include(dock)
      this.models.add(dock)
    }
    for (const [name, model] of Object.entries(this.ports)) model.visible = id === name
    if (id === 'section' && !this.section) {
      this.section = holdSection()
      this.light.include(this.section)
      this.models.add(this.section)
    }
    if (this.section) this.section.visible = id === 'section'
    this.boat.visible = !port && id !== 'section'
    this.sea.amber.value = id === 'malmo' ? 0.85 : id === 'ulsan' ? 0.18 : 0
    this.scene.fog = port
      ? new Fog(id === 'malmo' ? '#ecd1b3' : '#bcceda', 11, 39)
      : id === 'lng'
        ? new Fog('#aab8c9', 5.1, 33)
        : null
    p.querySelector('#yard-date')!.textContent = stops[id].place
    p.querySelector('#yard-title')!.textContent = stops[id].title
    p.querySelector('#yard-story')!.textContent = stops[id].text
    p.querySelectorAll<HTMLButtonElement>('[data-yard]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.yard === (id === 'section' ? 'deck' : id))),
    )
    this.shadow = true
    this.draw()
  }
  private orbit() {
    const c = this.camera
    frameView(c, this.at, this.yaw, this.tilt, this.zoom)
    if (!this.clean) {
      const box = this.panel!
      const bottom = box.querySelector('footer')!.getBoundingClientRect().top
      const top = box.querySelector('header')!.getBoundingClientRect().bottom
      // Project into the unobstructed strip, keeping the horizon level.
      c.projectionMatrix.elements[9] = clamp((top + bottom) / box.clientHeight - 1, -0.24, 0)
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    }
  }
  draw(refresh = true) {
    this.cancel()
    if (!this.panel || document.hidden) return
    const { renderer, camera } = this
    const el = renderer.domElement
    const w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    const port = this.at === 'malmo' || this.at === 'ulsan'
    const now = performance.now()
    const distance = Number(this.raised) - this.lift
    if (this.at === 'ulsan' && distance !== 0) {
      const move = this.reduce.matches ? 1 : clamp(now - this.last, 0, 350) / 3040
      this.lift += clamp(distance, -move, move)
      if (Math.abs(Number(this.raised) - this.lift) < 1e-5) this.lift = Number(this.raised)
      moveLift(this.ports.ulsan!, this.lift * this.lift * (3 - 2 * this.lift))
      this.shadow = true
    }
    const moving = this.at === 'ulsan' && Number(this.raised) !== this.lift
    const dragging = now < this.draggingUntil
    const settling = !moving && distance !== 0 && this.at === 'ulsan'
    // Keep the sea still while operating the crane. Regenerate reflections
    // when the camera moves or the lift stops. Never discard the final detail.
    const budget = moving || dragging ? (this.slow >= 2 ? 355000 : 930000) : 2660000
    const scale = Math.min(2.25, Math.sqrt(budget / (w * h)))
    const rw = Math.round(w * scale),
      rh = Math.round(h * scale)
    if (el.width !== rw || el.height !== rh) renderer.setSize(rw, rh, false)
    camera.aspect = w / h
    this.orbit()
    this.last = now
    if (this.shadow) {
      this.light.bake(renderer, this.models, port)
      this.shadow = false
    }
    this.sea.draw(renderer, this.scene, camera, this.reduce.matches ? 0 : now * 0.001, refresh || settling)
    const output = this.panel.querySelector('output')!
    const value = this.zoom.toFixed(1) + '×'
    if (output.textContent !== value) output.textContent = value
    // Do not keep a slow renderer busy with ambient ripples. Allow the
    // browser to service input between frames, even with software WebGL.
    const ripples = !port && !this.reduce.matches && this.slow < 2
    if (moving || dragging || ripples) {
      const delay = moving ? 1000 / 30 : dragging ? this.draggingUntil - now : 1000 / 15
      this.timer = window.setTimeout(
        () => {
          this.frame = requestAnimationFrame(() => {
            if (performance.now() - now > delay + 138) this.slow++
            this.draw(false)
          })
        },
        Math.max(0, delay - (performance.now() - now)),
      )
    }
  }
  private cancel() {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.timer)
    this.frame = this.timer = 0
  }
  private request() {
    this.cancel()
    this.frame = requestAnimationFrame(() => this.draw())
  }
  mount(panel: HTMLElement) {
    this.unmount()
    this.panel = panel
    this.abort = new AbortController()
    const { signal } = this.abort
    const drag = panel.querySelector<HTMLElement>('.yard-drag')!
    const hidden = (value: boolean) => {
      this.clean = value
      panel.classList.toggle('clear-view', value)
      if (value) drag.focus()
      else panel.querySelector<HTMLButtonElement>('#yard-clean')!.focus()
      this.request()
    }
    const click = (id: string, fn: () => void) =>
      panel.querySelector<HTMLButtonElement>('#yard-' + id)!.addEventListener('click', fn, { signal })
    const zoom = (k: number) => {
      this.zoom = clamp(k, 1, 3)
      this.request()
    }
    const turn = (dx: number, dy: number) => {
      const port = this.at === 'malmo' || this.at === 'ulsan'
      const bound = port ? 0.71 : this.at === 'section' ? 0.793 : this.at === 'deck' ? 0.843 : Infinity
      this.draggingUntil = performance.now() + 175
      this.yaw = clamp(this.yaw + dx, -bound, bound)
      this.tilt = clamp(this.tilt + dy, -views[this.at][2] + 0.046, port ? 0.39 : 0.704)
      this.request()
    }
    click('plus', () => zoom(this.zoom + 0.2))
    click('minus', () => zoom(this.zoom - 0.2))
    click('fit', () => this.select(this.at))
    click('clean', () => hidden(true))
    click('cut', () => this.select(this.at === 'deck' ? 'section' : 'deck'))
    click('lift', () => {
      if (this.at !== 'ulsan') return
      this.raised = !this.raised
      this.lever()
      this.last = performance.now()
      this.request()
    })
    panel
      .querySelectorAll<HTMLButtonElement>('[data-yard]')
      .forEach((btn) =>
        btn.addEventListener('click', () => this.select(btn.dataset.yard as Stop), { signal }),
      )
    const fingers = new Map<number, { x: number; y: number }>()
    const gap = () => {
      const [a, b] = Array.from(fingers.values())
      return Math.hypot(b.x - a.x, b.y - a.y)
    }
    let moving = false
    drag.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || fingers.size >= 2) return
        drag.setPointerCapture(e.pointerId)
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        moving = fingers.size > 1
      },
      { signal },
    )
    drag.addEventListener(
      'pointermove',
      (e) => {
        const p = fingers.get(e.pointerId)
        if (!p || !drag.hasPointerCapture(e.pointerId)) return
        const dx = p.x - e.clientX,
          dy = e.clientY - p.y
        if (!moving && Math.abs(dx) + Math.abs(dy) < 3) return
        moving = true
        const before = fingers.size === 2 ? gap() : 0
        p.x = e.clientX
        p.y = e.clientY
        if (before > 0) {
          this.draggingUntil = performance.now() + 175
          zoom((this.zoom * gap()) / before)
        } else turn((dx * 4.04) / drag.clientWidth, (dy * 1.67) / drag.clientHeight)
      },
      { signal },
    )
    drag.addEventListener(
      'pointerup',
      (e) => {
        if (this.clean && !moving && fingers.has(e.pointerId)) hidden(false)
      },
      { signal },
    )
    drag.addEventListener('lostpointercapture', (e) => fingers.delete(e.pointerId), { signal })
    drag.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault()
        this.draggingUntil = performance.now() + 175
        zoom(this.zoom - Math.sign(e.deltaY) * 0.2)
      },
      { passive: false, signal },
    )
    panel.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (this.clean && ['Escape', 'Enter', ' '].includes(e.key)) {
          e.preventDefault()
          hidden(false)
          return
        }
        if (e.key === '0') this.select(this.at)
        if (e.key === '+' || e.key === '=') zoom(this.zoom + 0.2)
        if (e.key === '-') zoom(this.zoom - 0.2)
        if (e.key.startsWith('Arrow')) {
          e.preventDefault()
          turn(
            e.key === 'ArrowLeft' ? -0.105 : e.key === 'ArrowRight' ? 0.105 : 0,
            e.key === 'ArrowUp' ? 0.084 : e.key === 'ArrowDown' ? -0.084 : 0,
          )
        }
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        this.last = performance.now()
        this.draw()
      },
      { signal },
    )
    this.reduce.addEventListener('change', () => this.draw(), { signal })
    this.select('lng')
  }
  unmount() {
    this.cancel()
    this.abort?.abort()
    this.panel?.classList.remove('clear-view')
    this.clean = false
    this.panel = undefined
  }
  dispose() {
    this.unmount()
    this.light.dispose()
    this.sea.dispose()
    const meshes = new Set<BufferGeometry>(),
      paints = new Set<MeshBasicMaterial>(),
      maps = new Set<Texture>()
    this.models.traverse((obj) => {
      if (!(obj instanceof Mesh && obj.material instanceof MeshBasicMaterial)) return
      paints.add(obj.material)
      if (this.borrowed.has(obj)) return
      meshes.add(obj.geometry)
      if (obj.material.map) maps.add(obj.material.map)
    })
    for (const p of paints) p.dispose()
    for (const m of maps) m.dispose()
    for (const g of meshes) g.dispose()
    this.borrowed.clear()
  }
}
