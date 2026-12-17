import { Color, PerspectiveCamera, Scene, type WebGLRenderer } from 'three'
import { mask, maskLights } from './mask.ts'
import { clamp } from '../world.ts'

const details = [
  {
    y: 0.16,
    height: 0.92,
    width: 0.81,
    angle: -27,
    text: '처용무의 다섯 무용수는 저마다 다른 빛깔의 옷을 입고, 모두 같은 붉은 탈을 써요.',
  },
  {
    y: -0.008,
    height: 0.515,
    width: 0.48,
    angle: -17,
    text: '가늘게 뜬 눈 아래로 둥근 코와 긴 턱이 도드라져요. 검은 수염 사이로 살짝 드러난 미소를 찾아보세요.',
  },
  {
    y: 0.324,
    height: 0.566,
    width: 0.745,
    angle: 0,
    text: '사모 양옆에는 모란이 피었어요. 꽃 너머로 둥글게 휜 가지에는 복숭아가 달려 있어요.',
  },
]

// A still display of the same 3D prop as the stage. The viewport follows
// the actual layout and the shared WebGL canvas stays in the garden.
export class MaskStudy {
  readonly head = mask()
  readonly scene = new Scene()
  private camera = new PerspectiveCamera(30, 1, 0.03, 6)
  private detail = 0
  private angle = -27
  private box?: HTMLElement
  private subscription?: AbortController
  private frame = 0
  private renderer: WebGLRenderer

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer
    this.scene.background = new Color('#f3efe6')
    maskLights(this.scene)
    this.scene.add(this.head)
  }

  mount(panel: HTMLElement) {
    const box = panel.querySelector<HTMLElement>('#mem-model')!
    const angle = panel.querySelector<HTMLInputElement>('#mem-turn')!
    const prose = panel.querySelector<HTMLElement>('#mem-detail')!
    const buttons = panel.querySelectorAll<HTMLButtonElement>('[data-view]')
    this.unmount()
    this.box = box
    this.subscription = new AbortController()
    const { signal } = this.subscription
    const turn = (value: number) => {
      this.angle = clamp(value, -180, 180)
      angle.value = String(Math.round(this.angle))
      if (!this.frame) this.frame = requestAnimationFrame(() => this.draw())
    }
    const select = (i: number) => {
      this.detail = i
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
      prose.textContent = details[i].text
      turn(details[i].angle)
    }
    buttons.forEach((b, i) => b.addEventListener('click', () => select(i), { signal }))
    angle.addEventListener('input', () => turn(angle.valueAsNumber), { signal })
    let lastX = 0
    box.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0 || !e.isPrimary) return
        lastX = e.clientX
        box.setPointerCapture(e.pointerId)
      },
      { signal },
    )
    box.addEventListener(
      'pointermove',
      (e) => {
        if (!box.hasPointerCapture(e.pointerId)) return
        turn(this.angle + ((e.clientX - lastX) * 300) / box.clientWidth)
        lastX = e.clientX
      },
      { signal },
    )
    select(0)
    this.draw()
  }

  draw() {
    if (this.frame) cancelAnimationFrame(this.frame)
    this.frame = 0
    if (!this.box) return
    const rect = this.box.getBoundingClientRect()
    const canvas = this.renderer.domElement
    const bounds = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || !bounds.width || !bounds.height) return
    const scale = Math.min(2, Math.sqrt(2800000 / (bounds.width * bounds.height)))
    const w = Math.round(bounds.width * scale),
      h = Math.round(bounds.height * scale)
    if (canvas.width !== w || canvas.height !== h) this.renderer.setSize(w, h, false)
    const part = details[this.detail]
    this.head.rotation.y = (this.angle * Math.PI) / 180
    const c = this.camera
    c.position.set(0, part.y + 0.067, 1.72)
    c.lookAt(0, part.y, 0.045)
    c.aspect = rect.width / rect.height
    c.fov = (Math.atan((0.5 * Math.max(part.width / c.aspect, part.height)) / 1.675) * 360) / Math.PI
    c.updateProjectionMatrix()
    this.renderer.setViewport(
      (rect.left - bounds.left) * scale,
      (bounds.bottom - rect.bottom) * scale,
      rect.width * scale,
      rect.height * scale,
    )
    this.renderer.render(this.scene, c)
    this.renderer.setViewport(0, 0, w, h)
  }

  unmount() {
    this.subscription?.abort()
    this.box = undefined
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }
}
