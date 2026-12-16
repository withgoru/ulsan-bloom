import {
  PerspectiveCamera,
  Scene,
  Texture,
  Vector3,
  type Material,
  type Mesh,
  type WebGLRenderer,
} from 'three'
import type { Film } from '../films.ts'
import { Rain } from './rain.ts'
import { Pod } from './pod.ts'
import { scenery } from './starlight.ts'
import { Tide } from './tide.ts'

// The special view has its own lens. Ground navigation, the user's camera
// and the daylight/ink reflection cache remain untouched during the shot.
export class RiverFilm {
  private scene = new Scene()
  private camera = new PerspectiveCamera(42, 1, 0.1, 380)
  private sky: ReturnType<typeof scenery>['sky']
  private tide: Tide
  private focus = new Vector3()
  private cast: Pod | Rain
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  readonly kind: Film
  constructor(kind: Film) {
    this.kind = kind
    const { sky, lamps } = scenery(this.scene, kind === 'stone')
    this.sky = sky
    this.tide = new Tide(this.scene)
    this.cast =
      kind === 'stone'
        ? new Rain(this.scene, sky.material, this.tide.surface.material)
        : new Pod(this.scene, lamps)
  }
  render(renderer: WebGLRenderer, aspect: number, t: number) {
    const camera = this.camera
    camera.aspect = aspect
    if (this.cast instanceof Rain) this.cast.stone.illuminate(renderer)
    this.cast.update(t, camera, this.focus, this.tide.surface.material.uniforms.wave.value, this.calm)
    camera.lookAt(this.focus)
    camera.updateProjectionMatrix()
    this.tide.draw(renderer, this.scene, this.sky, camera, this.focus, t)
  }
  dispose() {
    this.tide.dispose()
    const materials = new Set<Material & { map?: Texture }>()
    this.scene.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.geometry) return
      mesh.geometry.dispose()
      for (const mat of [mesh.material].flat()) materials.add(mat)
    })
    for (const mat of materials) {
      mat.map?.dispose()
      mat.dispose()
    }
    this.sky.material.uniforms.atlas.value.dispose()
    if (this.cast instanceof Rain) this.cast.stone.dispose()
  }
}
