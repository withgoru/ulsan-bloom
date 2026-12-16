import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, type Scene } from 'three'

// One draw call for the glints in the water, dust, shooting stars and lamps.
// The centre is a small disc. A few of the brightest stars get diffraction rays.
export class Sparks {
  private pos: BufferAttribute
  private rgba: BufferAttribute
  private size: BufferAttribute
  private n = 0
  private geometry = new BufferGeometry()
  constructor(scene: Scene, count: number) {
    this.pos = new BufferAttribute(new Float32Array(count * 3), 3)
    this.rgba = new BufferAttribute(new Float32Array(count * 4), 4)
    this.size = new BufferAttribute(new Float32Array(count), 1)
    this.geometry.setAttribute('position', this.pos)
    this.geometry.setAttribute('tint', this.rgba)
    this.geometry.setAttribute('radius', this.size)
    const dots = new Points(
      this.geometry,
      new ShaderMaterial({
        depthWrite: false,
        transparent: true,
        blending: AdditiveBlending,
        vertexShader: `
        attribute vec4 tint;
        attribute float radius;
        varying vec4 rgb;
        varying float rays;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          rgb=tint;
          rays=step(.23,radius);
          gl_PointSize=clamp(860.*radius/max(.1,-p.z),1.2,96.);
          gl_Position=projectionMatrix*p;
        }`,
        fragmentShader: `
        varying vec4 rgb;
        varying float rays;
        void main(){
          vec2 p=abs(gl_PointCoord*2.-1.);
          float d=length(p);
          float glint=exp(-d*4.2)*.57+exp(-d*d*116.);
          glint+=rays*exp(-min(p.x,p.y)*55.)*pow(max(0.,1.-d),2.);
          gl_FragColor=vec4(rgb.rgb,rgb.a*glint*(1.-smoothstep(.81,1.,d)));
          #include <colorspace_fragment>
        }`,
      }),
    )
    dots.frustumCulled = false
    dots.renderOrder = 5
    scene.add(dots)
  }
  add(x: number, y: number, z: number, size: number, alpha: number, colour: readonly number[]) {
    if (y < 0.004 || alpha <= 0.002 || size < 0.0001) return
    this.pos.setXYZ(this.n, x, y, z)
    this.rgba.setXYZW(this.n, colour[0], colour[1], colour[2], alpha)
    this.size.setX(this.n++, size)
  }
  flush() {
    this.geometry.setDrawRange(0, this.n)
    this.pos.needsUpdate = this.rgba.needsUpdate = this.size.needsUpdate = true
    this.n = 0
  }
}
