import {
  Color,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type WebGLRenderer,
  type Group,
} from 'three'
import { clamp } from '../../world.ts'
import { inspect } from '../inspect.ts'
import { framePony, type View } from './framing.ts'

const captions: Record<View, string> = {
  front: '둥근 전조등 네 개와 주홍빛 보닛이 눈에 띄죠. 1970년대 울산에서 길을 나선 포니예요.',
  grille: '그릴 가운데 네모 안에 H와 D가 숨어 있어요. 번호판의 둥근 pony 글씨와 비교해 보세요.',
  angle: '앞유리 너머로 운전대와 머리받침이 보여요. 차를 돌려 운전석 문에 달린 거울도 찾아보세요.',
  profile: '지붕에서 차 뒤까지 한 번에 이어지는 경사를 보세요. 이런 옆모습을 패스트백이라고 해요.',
  rear: '울산에서 조립한 포니는 부두에서 배를 타고 바다를 건넜어요. 차 뒷면에도 작은 pony 글씨가 남아 있어요.',
}

// A neutral photographic sweep lets the visitor see through the windows.
// A soft underbody shadow and the four tyre contact patches ground the model.
function studio() {
  const mat = new ShaderMaterial({
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      varying vec3 world;
      void main() {
        vec2 p = world.xz;
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))) - .5;
        vec2 foot = abs(p-vec2(.05,.09)) - vec2(2.24,.89);
        float d = length(max(foot,0.));
        float shade = 1. - .54*exp(-2.3*d*d) - .19*exp(-.32*d*d);
        vec2 t = (abs(p+vec2(.02,0.)) - vec2(1.915,1.08))*vec2(.86,1.);
        shade *= 1. - .92*exp(-44.*dot(t,t));
        vec3 floorColor = mix(vec3(.67,.632,.558),vec3(.374,.384,.382),smoothstep(2.,11.,length(p)));
        floorColor += .024 * grain;
        vec3 light = mix(floorColor * shade,vec3(.846,.858,.85),smoothstep(4.,17.,length(p)));
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`,
  })
  const floor = new Mesh(new PlaneGeometry(190, 190), mat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0.278
  return floor
}

export class PonyVisit {
  private scene = new Scene()
  private camera = new PerspectiveCamera(32, 1, 0.1, 160)
  private floor = studio()
  private panel?: HTMLElement
  private abort?: AbortController
  private view: View = 'front'
  private yaw = 0
  private pitch = 0
  private zoom = 1
  private frame = 0
  private renderer: WebGLRenderer

  constructor(renderer: WebGLRenderer, exhibit: Group) {
    this.renderer = renderer
    this.scene.background = new Color('#edefed')
    // Borrow the actual exhibit without the turntable. Only the uncoated
    // parts need separate materials to leave the garden shadow map behind.
    const car = exhibit.getObjectByName('pony')!.clone(true)
    car.traverse((obj) => {
      obj.visible = true
      if (obj instanceof Mesh && !obj.material.userData.localLighting) obj.material = obj.material.clone()
    })
    this.scene.add(car, this.floor)
  }

  private choose(view: View) {
    this.view = view
    this.yaw = this.pitch = 0
    this.zoom = 1
    this.panel!.querySelector('#pony-story')!.textContent = captions[view]
    this.panel!.querySelectorAll<HTMLButtonElement>('[data-pony]').forEach((el) => {
      el.setAttribute('aria-pressed', String(el.dataset.pony === view))
    })
    this.draw()
  }

  draw() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    const panel = this.panel
    if (!panel || document.hidden) return
    const canvas = this.renderer.domElement
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const scale = Math.min(2.25, Math.sqrt(2700000 / (w * h)))
    const rw = Math.round(w * scale),
      rh = Math.round(h * scale)
    if (canvas.width !== rw || canvas.height !== rh) this.renderer.setSize(rw, rh, false)
    const clean = panel.classList.contains('clear-view')
    const top = clean ? 0 : panel.querySelector('header')!.getBoundingClientRect().bottom / h
    const bottom = clean ? 1 : panel.querySelector('footer')!.getBoundingClientRect().top / h
    this.camera.aspect = w / h
    framePony(this.camera, this.view, this.yaw, this.pitch, this.zoom, top, bottom)
    this.renderer.render(this.scene, this.camera)
    panel.querySelector('output')!.textContent = this.zoom.toFixed(1) + '×'
  }

  mount(panel: HTMLElement) {
    this.unmount()
    this.panel = panel
    this.abort = new AbortController()
    const { signal } = this.abort
    const redraw = () => {
      if (!this.frame) this.frame = requestAnimationFrame(() => this.draw())
    }
    inspect(panel, signal, {
      turn: (dx, dy) => {
        const close = this.view === 'grille'
        this.yaw = close ? clamp(this.yaw + dx, -0.94, 0.94) : this.yaw + dx
        this.pitch = clamp(this.pitch + dy, -0.16, close ? 0.45 : 0.74)
        redraw()
      },
      reset: () => this.choose(this.view),
      zoom: (k) => {
        this.zoom = clamp(k, 1, 3)
        redraw()
      },
      scale: () => this.zoom,
      redraw,
    })
    panel.querySelectorAll<HTMLButtonElement>('[data-pony]').forEach((button) => {
      button.addEventListener('click', () => this.choose(button.dataset.pony as View), { signal })
    })
    document.addEventListener('visibilitychange', redraw, { signal })
    this.choose('front')
  }

  unmount() {
    this.abort?.abort()
    this.panel?.classList.remove('clear-view')
    this.panel = undefined
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  dispose() {
    this.unmount()
    this.floor.geometry.dispose()
    this.scene.traverse((obj) => {
      if (obj instanceof Mesh && !obj.material.userData.localLighting) obj.material.dispose()
    })
    this.scene.clear()
  }
}
