import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Color,
  type Scene,
  type Vector3,
} from 'three'
import { type Point } from '../world.ts'
import { Batch, color, v } from './mesh.ts'

type Paint = string | Color

// Work in metres relative to each building's footprint, then place the whole
// assembly once. The opaque parts of a landmark share one indexed draw call.
export class Structure extends Batch {
  readonly root = new Group()
  show(scene: Scene, origin: Point, angle = 0, range = 79) {
    const body = this.build(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
    body.geometry.computeBoundingSphere()
    this.root.add(body)
    this.root.position.set(origin.x, 0, origin.z)
    this.root.rotation.y = -angle
    this.root.updateMatrixWorld()
    if (range > 0) {
      this.root.userData.range = range
      this.root.userData.sphere = body.geometry.boundingSphere!.clone().applyMatrix4(this.root.matrixWorld)
    }
    scene.add(this.root)
  }

  riverHaze(city = false) {
    // Across the open river the normal garden fog would swallow the roof.
    // Fade this bank into each look's own sky before the camera's far plane.
    this.root.userData.movingRange = this.root.userData.range
    this.root.traverse((obj) => {
      if (!(obj instanceof Mesh && obj.material instanceof MeshBasicMaterial)) return
      obj.material.customProgramCacheKey = () => (city ? 'river-city' : 'river-bend')
      obj.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <fog_fragment>',
          `
        #ifdef USE_FOG
          float mist = ${city ? '.75*smoothstep(8.,103.,vFogDepth) + .25*smoothstep(83.,107.,vFogDepth)' : '.58*smoothstep(16.,141.,vFogDepth) + .62*smoothstep(77.,108.,vFogDepth)'};
          gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,min(1.,mist));
        #endif`,
        )
      }
    })
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, paint: Paint) {
    const a = v(x - w / 2, y - h / 2, z - d / 2),
      b = v(x + w / 2, y - h / 2, z - d / 2),
      c = v(x + w / 2, y - h / 2, z + d / 2),
      e = v(x - w / 2, y - h / 2, z + d / 2)
    const above = (u: Vector3) => v(u.x, u.y + h, u.z)
    const A = above(a),
      B = above(b),
      C = above(c),
      E = above(e)
    this.quad(a, b, c, e, color(paint, 0.46))
    this.quad(a, b, B, A, color(paint, 0.63), color(paint, 0.82))
    this.quad(b, c, C, B, color(paint, 0.43), color(paint, 0.65))
    this.quad(c, e, E, C, color(paint, 0.81), color(paint, 0.92))
    this.quad(e, a, A, E, color(paint, 0.74), color(paint, 0.97))
    this.quad(A, B, C, E, color(paint, 1.1))
  }

  // Four continuous faces along a curved steel box girder. Using the same
  // sections on both ends of every segment leaves the bend free of cracks.
  girder(points: Vector3[], axis: Vector3, width: number, depth: number, paint: Paint) {
    const side = axis.clone().multiplyScalar(width / 2)
    const section = (i: number) => {
      const tangent = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)])
      const normal = axis
        .clone()
        .cross(tangent)
        .normalize()
        .multiplyScalar(depth / 2)
      return [
        points[i].clone().sub(side).sub(normal),
        points[i].clone().add(side).sub(normal),
        points[i].clone().add(side).add(normal),
        points[i].clone().sub(side).add(normal),
      ]
    }
    let last = section(0)
    this.quad(last[0], last[1], last[2], last[3], color(paint, 0.72))
    for (let i = 1; i < points.length; i++) {
      const next = section(i)
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4
        this.quad(last[k], last[j], next[j], next[k], color(paint, [0.54, 1, 1.12, 0.77][k]))
      }
      last = next
    }
    this.quad(last[0], last[1], last[2], last[3], color(paint, 0.8))
  }

  panel(canvas: HTMLCanvasElement, x: number, y: number, z: number, w: number, h: number, angle = 0) {
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    const mesh = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }))
    mesh.position.set(x, y, z)
    mesh.rotation.y = angle
    this.root.add(mesh)
    return mesh
  }
}
