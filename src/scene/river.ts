import {
  PerspectiveCamera,
  WebGLRenderTarget,
  type Scene,
  type ShaderMaterial,
  type WebGLRenderer,
  type Mesh,
} from 'three'
import type { Pose } from '../world.ts'

// Refresh the reflection when the viewer moves. Ripples animate separately
// without repeatedly rendering a second scene on a stationary phone.
export class Reflection {
  private view = new PerspectiveCamera()
  private target?: WebGLRenderTarget
  private last?: Pose
  private material: ShaderMaterial

  constructor(material: ShaderMaterial) {
    this.material = material
  }
  reset() {
    this.last = undefined
  }
  draw(
    renderer: WebGLRenderer,
    scene: Scene,
    sky: Mesh,
    camera: PerspectiveCamera,
    pose: Pose,
    draft: boolean,
  ) {
    const { x, z, yaw, pitch } = pose
    if (this.last) {
      const t = this.last
      if (draft || (t.x === x && t.z === z && t.pitch === pitch && t.yaw === yaw)) return
    }
    const view = this.view
    view.copy(camera)
    view.position.y = -0.64 - camera.position.y
    view.rotation.set(-pitch, -yaw, 0, 'YXZ')
    view.updateMatrixWorld()
    const dest = (this.target ??= new WebGLRenderTarget(560, 320))
    sky.position.copy(view.position)
    renderer.setRenderTarget(dest)
    renderer.render(scene, view)
    renderer.setRenderTarget(null)
    sky.position.copy(camera.position)
    const { reflected, reflectionView } = this.material.uniforms
    reflected.value = dest.texture
    reflectionView.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
    this.last = { ...pose }
  }
  dispose() {
    this.target?.dispose()
  }
}
