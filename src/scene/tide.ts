import {
  Color,
  DataTexture,
  LinearFilter,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three'
import { random } from '../world.ts'

// A low-resolution second camera mirrors the actual cast, skyline and lights.
// Ripples perturb projected coordinates, not the positions of the swimmers.
export class Tide {
  private mirror = new PerspectiveCamera()
  private reflected = new WebGLRenderTarget(448, 252)
  private noise: DataTexture
  readonly surface: Mesh<PlaneGeometry, ShaderMaterial>
  constructor(scene: Scene) {
    const rng = random(516)
    this.noise = new DataTexture(
      Uint8Array.from({ length: 256 * 256 * 4 }, () => rng() * 256),
      256,
      256,
    )
    this.noise.wrapS = this.noise.wrapT = RepeatWrapping
    this.noise.magFilter = this.noise.minFilter = LinearFilter
    this.noise.needsUpdate = true
    this.surface = new Mesh(
      new PlaneGeometry(220, 64),
      new ShaderMaterial({
        uniforms: {
          reflected: { value: this.reflected.texture },
          grains: { value: this.noise },
          matrix: { value: new Matrix4() },
          time: { value: 0 },
          wave: { value: new Vector3() },
          rain: { value: 0 },
          daylight: { value: 0 },
          deep: { value: new Color('#07192e') },
        },
        vertexShader: `
        varying vec4 lookup;
        varying vec3 point;
        uniform mat4 matrix;
        void main(){
          vec4 w=modelMatrix*vec4(position,1.);
          lookup=matrix*w;
          point=w.xyz;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
        fragmentShader: `
        varying vec4 lookup;
        varying vec3 point;
        uniform sampler2D reflected,grains;
        uniform float time,rain,daylight;
        uniform vec3 wave,deep;
        float ripples(vec2 p){
          vec2 drift=vec2(.047,.22)*time;
          float s=texture2D(grains,(p*vec2(.81,3.7)+drift)*.008).r;
          float f=texture2D(grains,(p*vec2(1.27,8.1)+s*.494-drift)*.011).g;
          float k=texture2D(grains,(p*vec2(1.9,11.6)+f*.566+drift)*.023).b;
          return (s+.64*f+.32*k)-.98;
        }
        void main(){
          float d=length(point-cameraPosition);
          vec3 view=normalize(cameraPosition-point);
          vec2 p=point.xz, uv=lookup.xy/lookup.w*.5+.5;
          float r=length((p-wave.xy)*vec2(.48,1.));
          float shimmer=ripples(p);
          float caustic=sin(7.2*r+shimmer*4.2+sin(p.x*5.1+p.y)-6.1*time);
          float wake=wave.z*exp(-.54*r);
          float w=shimmer+caustic*wake*.52;
          float rough=ripples(p*.64+1.6);
          float drips=texture2D(grains,p*.143+time*.012).r;
          float distortion=(.48+.52*smoothstep(.15,7.,d))*(1.+rain*.74);
          uv+=vec2(rough*.017,(w+.3*rough)*.064+rain*(drips-.5)*.036)*distortion;
          vec3 sky=texture2D(reflected,clamp(uv,.001,.999)).rgb;
          float fresnel=pow(1.-abs(view.y),2.);
          vec3 tint=mix(deep,vec3(.027,.11,.145),daylight);
          vec3 river=mix(tint,sky,clamp(.62+fresnel*.29-.11*w,.35,.94));
          river+=vec3(.032,.19,.29)*wake*max(0.,w+caustic*.31+.28);
          river+=vec3(.24,.52,.57)*pow(clamp(w+.21*rough,0.,1.),6.);
          river+=vec3(.09,.15,.19)*smoothstep(.79,1.,drips)*rain;
          gl_FragColor=vec4(river,1.);
          #include <colorspace_fragment>
        }`,
      }),
    )
    this.surface.rotation.x = -Math.PI / 2
    scene.add(this.surface)
  }
  draw(
    renderer: WebGLRenderer,
    scene: Scene,
    sky: Mesh,
    eye: PerspectiveCamera,
    focus: Vector3,
    time: number,
  ) {
    const mirror = this.mirror,
      previous = renderer.getRenderTarget()
    mirror.copy(eye)
    mirror.position.y *= -1
    mirror.lookAt(focus.x, -focus.y, focus.z)
    mirror.updateMatrixWorld()
    const u = this.surface.material.uniforms
    u.matrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    u.time.value = time
    this.surface.visible = false
    sky.position.copy(mirror.position)
    renderer.setRenderTarget(this.reflected)
    renderer.render(scene, mirror)
    this.surface.visible = true
    sky.position.copy(eye.position)
    renderer.setRenderTarget(previous)
    renderer.render(scene, eye)
  }
  dispose() {
    this.noise.dispose()
    this.reflected.dispose()
  }
}
