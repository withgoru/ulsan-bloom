import {
  AlwaysDepth,
  DepthTexture,
  Mesh,
  NearestFilter,
  OrthographicCamera,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type WebGLRenderer,
} from 'three'

// On slow devices, reuse the stationary view while animating birds and coins.
// Retain the depth too, so a coin can never shine through a tree or a sign.
// This buffer is allocated only when there is a moving subject in view.
export class Backdrop {
  private target = new WebGLRenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1),
    colorSpace: SRGBColorSpace,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  })
  private view = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private size = new Vector2()
  private screen = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthFunc: AlwaysDepth,
      uniforms: { picture: { value: this.target.texture }, distanceMap: { value: this.target.depthTexture } },
      vertexShader: `
      varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
      fragmentShader: `
      varying vec2 tex;
      uniform sampler2D picture, distanceMap;
      void main(){
        gl_FragColor=texture2D(picture,tex);
        gl_FragDepth=texture2D(distanceMap,tex).r;
        #include <colorspace_fragment>
      }`,
    }),
  )
  valid = false

  draw(renderer: WebGLRenderer, scene: Scene, camera: Camera, moving: Scene) {
    if (!this.valid) {
      const output = renderer.getRenderTarget()
      const { x, y } = renderer.getDrawingBufferSize(this.size)
      this.target.setSize(x, y)
      moving.visible = false
      renderer.setRenderTarget(this.target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(output)
      moving.visible = true
      moving.fog = scene.fog
      this.valid = true
    }
    renderer.render(this.screen, this.view)
    renderer.autoClear = false
    renderer.render(moving, camera)
    renderer.autoClear = true
  }
  dispose() {
    this.target.dispose()
    this.screen.geometry.dispose()
    this.screen.material.dispose()
  }
}
