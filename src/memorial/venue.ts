import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  Vector3,
  type WebGLRenderer,
} from 'three'
import { sheet } from '../canvas.ts'
import { foliage } from '../scene/flora.ts'
import { Daylight } from '../scene/daylight.ts'
import { Batch, color, v } from '../scene/mesh.ts'
import { random } from '../world.ts'
import { bays, outside } from './stadiumPlan.ts'
import { panorama, plaza, skyline } from './venueSetting.ts'

function glow(points: Vector3[], tint: string, size: number, alpha: number) {
  const c = sheet(64)
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  ;[1, 0.69, 0.32, 0.09, 0].forEach((a, i) =>
    g.addColorStop([0, 0.08, 0.25, 0.58, 1][i], 'rgba(255,255,255,' + a + ')'),
  )
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      points.flatMap((q) => q.toArray()),
      3,
    ),
  )
  const lamps = new Points(
    geometry,
    new PointsMaterial({
      map: new CanvasTexture(c.canvas),
      size,
      color: tint,
      opacity: alpha,
      depthWrite: false,
      transparent: true,
      blending: AdditiveBlending,
    }),
  )
  lamps.userData.diameter = size
  return lamps
}

function floodlights() {
  const root = new Group()
  const b = new Batch(),
    amber: Vector3[] = [],
    blue: Vector3[] = [],
    gold: Vector3[] = []
  const rand = random(290)
  for (let i = 0; i < bays; i++) {
    const lamp = outside(i, -0.266, 2.36)
    const joint = outside(i, -0.097, 1.961)
    b.pole(joint, lamp, 0.043, 0.041, '#ff7830', 6)
    b.pole(outside(i, -0.129, 1.995), outside(i, -0.29, 2.352), 0.014, 0.019, '#ffce66', 4)
    b.ellipsoid(joint, 0.051, 0.046, 0.05, color('#ffe3a0'), 6, 4)
    amber.push(outside(i, -0.18, 2.08), outside(i, -0.29, 2.324), outside(i, -0.14, 1.973))
    blue.push(outside(i + 0.5, 1.93, 2.18))
    for (const y of [0.156, 0.414, 0.755]) {
      const at = outside(i + 0.5, 0.325, y)
      b.ellipsoid(at, 0.061, 0.017, 0.027, color('#ffeda8'), 6, 3)
      gold.push(at)
    }
    for (let j = 0; j < 8; j++) {
      const p = outside(i + rand(), -rand() * 1.216, 0.085)
      const h = 0.057 + rand() * 0.033
      b.pole(p, v(p.x, h * 0.49 + 0.083, p.z), 0.011, 0.011, '#211d25', 4)
      b.pole(
        v(p.x, h * 0.42 + 0.083, p.z),
        v(p.x, h + 0.083, p.z),
        0.012,
        0.017,
        rand() > 0.77 ? '#b49e7f' : '#422d26',
        4,
      )
      b.ellipsoid(v(p.x, h + 0.098, p.z), 0.011, 0.014, 0.011, color('#493327'), 4, 3)
    }
  }
  root.add(
    b.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })),
    glow(amber, '#ff6116', 2.13, 0.78),
    glow(blue, '#198aff', 2.74, 0.37),
    glow(gold, '#ffbd50', 2.02, 0.69),
  )
  return root
}

// The miniature and the full-screen venue use one stadium geometry. Only
// the materials change at sunset. No extra WebGL context or image request.
function lighting(material: MeshBasicMaterial, dusk: { value: number }, trees = false) {
  material.customProgramCacheKey = () => (trees ? 'munsu-park' : 'munsu-sunset')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = dusk
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n local = position;')
    shader.fragmentShader =
      'varying vec3 local; uniform float dusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       ${trees ? 'if(cameraPosition.y<1. && dot(local.xz,cameraPosition.xz)>0. && length(cameraPosition.xz-local.xz)<11.) discard;' : ''}
       if (dusk > .5) {
         vec2 q = abs(local.xz) - vec2(2.98,2.13);
         float dist = length(max(q,0.)) + min(max(q.x,q.y),0.) - 2.21;
         float h=local.y;
         float rim=smoothstep(-.41,-.26,dist);
         float lane=1.-smoothstep(.42,2.02,abs(dist+.07));
         float flood=lane*(1.-smoothstep(.06,1.45,h));
         float wash=lane*smoothstep(1.,1.55,h)*(1.-smoothstep(1.6,2.,h));
         vec3 light=vec3(.052,.070,.133) + flood*vec3(1.14,.61,.163)
            + wash*vec3(.32,.50,1.06) + rim*smoothstep(1.77,2.,h)*vec3(.2,.07,.03);
         if(dist<-1.18 && h<1.7)light+=vec3(.67,1.14,1.59);
         if(dist<-.9 && h>1.9)light+=vec3(.02,.05,.13);
         gl_FragColor=vec4(outgoingLight*light+flood*vec3(.125,.048,.008)+vec3(.002,.002,.004),1.);
       } else {
         #include <opaque_fragment>
       }
`,
      )
  }
}

const views = {
  air: { a: Math.PI - 0.71, r: 14.52, h: 12.4, aim: 0.75, span: 15.94, vertical: 13.8 },
  gate: { a: -0.051, r: 24, h: 3.48, aim: 0.94, span: 16.66, vertical: 6.36 },
  west: { a: Math.PI, r: 13.4, h: 0.273, aim: 1.76, span: 16.24, vertical: 5.1 },
  night: { a: 0.57, r: 23, h: 4.78, aim: 1.29, span: 16.52, vertical: 7.33 },
  south: { a: -Math.PI / 2 + 0.14, r: 8.45, h: 0.219, aim: 2.394, span: 19.64, vertical: 10.35 },
}
type Perspective = keyof typeof views
export class Venue {
  private scene = new Scene()
  private camera = new PerspectiveCamera(40, 1, 0.07, 110)
  private renderer: WebGLRenderer
  private sky = panorama()
  private day = this.sky.material.map!
  private night?: CanvasTexture
  private lights = floodlights()
  private daylight: Daylight
  private dusk = { value: 0 }
  private model = new Group()
  private perspective: Perspective = 'air'
  private turn = 0
  private panel?: HTMLElement
  private subscription?: AbortController
  private frame = 0
  constructor(renderer: WebGLRenderer, body: Group) {
    this.renderer = renderer
    const world = new Group()
    for (const part of body.children) {
      if (!(part instanceof Mesh)) continue
      const copy = part.clone()
      copy.material = part.material.clone()
      if (copy.material.vertexColors) lighting(copy.material, this.dusk)
      this.model.add(copy)
    }
    const { paving, branches, leaves } = plaza()
    const apron = paving.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
    const trunks = branches.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
    const crowns = leaves.build(
      new MeshBasicMaterial({ map: foliage(), alphaTest: 0.31, vertexColors: true, side: DoubleSide }),
    )
    world.add(this.model, apron, trunks, crowns)
    lighting(apron.material, this.dusk)
    for (const plant of [trunks, crowns]) lighting(plant.material, this.dusk, true)
    this.scene.add(world, this.sky)
    // Keep the same shadow sampler when switching views. Only the day
    // branch uses it, and the luminous fixtures never cast a shadow.
    this.daylight = new Daylight(this.scene, this.sky)
    this.daylight.set(true)
    this.scene.add(this.lights)
    this.setView('air')
  }
  private setView(perspective: Perspective) {
    this.perspective = perspective
    this.turn = 0
    const dusk = perspective === 'night'
    this.dusk.value = Number(dusk)
    this.lights.visible = dusk
    this.sky.material.map = dusk ? (this.night ??= skyline(true)) : this.day
    this.scene.background = new Color(dusk ? '#18253e' : '#79a8ca')
    this.scene.fog = new Fog(dusk ? '#253047' : '#bdcbd1', 26, 64)
    this.panel
      ?.querySelectorAll<HTMLButtonElement>('[data-venue]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.venue === perspective)))
  }
  draw() {
    if (this.frame) cancelAnimationFrame(this.frame)
    this.frame = 0
    const canvas = this.renderer.domElement
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (w < 1 || h < 1) return
    const scale = Math.min(2, Math.sqrt(2760000 / (w * h)))
    const rw = Math.round(w * scale),
      rh = Math.round(h * scale)
    if (canvas.width !== rw || canvas.height !== rh) this.renderer.setSize(rw, rh, false)
    const { a, r, h: y, aim, span, vertical } = views[this.perspective]
    const camera = this.camera
    camera.position.set(r * Math.sin(a + this.turn), y, r * Math.cos(a + this.turn))
    camera.lookAt(0, aim, 0)
    camera.aspect = w / h
    const size = Math.max(vertical, span / camera.aspect)
    camera.fov = (360 / Math.PI) * Math.atan((size * 0.5) / Math.hypot(r, y - aim))
    camera.updateProjectionMatrix()
    if (this.dusk.value) {
      // PointsMaterial scales its sprites by viewport height. Correct for
      // the changing field of view, especially on a tall or narrow screen.
      const projection = camera.projectionMatrix.elements[5] / 5
      for (const lamp of this.lights.children) {
        if (lamp instanceof Points) lamp.material.size = lamp.userData.diameter * projection
      }
    } else {
      this.sky.visible = false
      this.daylight.bake(this.renderer, this.scene, { x: 0, z: 0 }, false)
      this.sky.visible = true
    }
    this.renderer.render(this.scene, camera)
  }
  mount(panel: HTMLElement) {
    this.unmount()
    this.subscription = new AbortController()
    this.panel = panel
    const { signal } = this.subscription
    const turn = (by: number) => {
      this.turn += by
      if (!this.frame) this.frame = requestAnimationFrame(() => this.draw())
    }
    panel.querySelectorAll<HTMLButtonElement>('[data-venue]').forEach((b) =>
      b.addEventListener(
        'click',
        () => {
          this.setView(b.dataset.venue as Perspective)
          this.draw()
        },
        { signal },
      ),
    )
    let last = 0
    const target = panel.querySelector<HTMLElement>('.venue-drag')!
    target.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || e.button !== 0) return
        target.setPointerCapture(e.pointerId)
        last = e.clientX
      },
      { signal },
    )
    target.addEventListener(
      'pointermove',
      (e) => {
        if (!target.hasPointerCapture(e.pointerId)) return
        turn(((last - e.clientX) * 4.4) / target.clientWidth)
        last = e.clientX
      },
      { signal },
    )
    panel.addEventListener(
      'keydown',
      (e) => {
        if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
          e.preventDefault()
          turn(e.code === 'ArrowLeft' ? -0.12 : 0.12)
        }
      },
      { signal },
    )
    this.setView('air')
    this.draw()
  }
  unmount() {
    this.subscription?.abort()
    this.panel = undefined
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }
  dispose() {
    this.unmount()
    this.daylight.dispose()
    this.scene.traverse((m) => {
      if (!(m instanceof Mesh || m instanceof Points)) return
      if (m.parent !== this.model) {
        m.geometry.dispose()
        m.material.map?.dispose()
      }
      m.material.dispose()
    })
    if (this.sky.material.map !== this.day) this.day.dispose()
    if (this.sky.material.map !== this.night) this.night?.dispose()
  }
}
