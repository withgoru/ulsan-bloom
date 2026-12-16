import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial, type Scene } from 'three'
import { random, type Point } from '../world.ts'

// The lights sit at real depths among the culms. Depth testing keeps both
// leaves and stems in front of the more distant points.
export class Fireflies {
  age = -1
  private material = new ShaderMaterial({
    uniforms: { age: { value: 0 }, colour: { value: new Color() }, height: { value: 720 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float seed;
      uniform float age,height;
      varying float light;
      void main(){
        vec3 p=position;
        float t=age*(.88+seed*.31);
        p.x+=.46*sin(t*1.2+seed*73.);
        p.y-=t;
        p.z+=.52*cos(t*1.58+seed*156.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float d=max(.15,-eye.z);
        float rise=smoothstep(.0,1.22,age);
        float fade=1.-smoothstep(4.5,6.67,age);
        light=rise*fade*smoothstep(0.,1.4,p.y)*(.77+.23*sin(t*5.+seed*54.));
        gl_PointSize=clamp((.18+.25*seed)*height*projectionMatrix[1][1]/d,3.,122.);
      }`,
    fragmentShader: `
      uniform vec3 colour;
      varying float light;
      void main(){
        vec2 delta=gl_PointCoord-vec2(.5);
        float d=length(delta)*2.;
        if(d>1.) discard;
        float core=1.-smoothstep(.045,.155,d);
        float dust=(1.-smoothstep(.09,.85,d))*.3;
        float glint=pow(max(0.,1.-abs(delta.x*delta.y)*190.),3.)*(1.-d);
        float alpha=(.93*core+dust+.63*glint+.25*(1.-d))*light;
        vec3 rgb=mix(colour,vec3(1.,.98,.83),.72*core);
        gl_FragColor=vec4(rgb,min(1.,alpha));
        #include <colorspace_fragment>
      }`,
  })
  private lights: Points
  constructor(moving: Scene) {
    const geometry = new BufferGeometry()
    const rng = random(27138)
    const positions = [],
      seeds = []
    for (let i = 0; i < 429; i++) {
      const angle = rng() * 2 * Math.PI,
        d = Math.sqrt(rng()) * 9
      positions.push(Math.cos(angle) * d, 3.5 + rng() * 12, Math.sin(angle) * d)
      seeds.push(rng())
    }
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('seed', new Float32BufferAttribute(seeds, 1))
    this.lights = new Points(geometry, this.material)
    this.lights.frustumCulled = false
    this.lights.visible = false
    moving.add(this.lights)
  }
  ignite(place: Point, colour: string) {
    this.lights.position.set(place.x, 0, place.z)
    this.material.uniforms.colour.value.set(colour)
    this.age = 0
  }
  private get glowing() {
    return this.age >= 0 && this.age <= 6.67
  }
  // The camera can be completely still when the first light appears.
  // Draw once more when it goes out to erase the previous frame.
  get needsFrame() {
    return this.glowing || this.lights.visible
  }
  update(height: number) {
    this.lights.visible = this.glowing
    this.material.uniforms.age.value = this.age
    this.material.uniforms.height.value = height
  }
  dispose() {
    this.lights.geometry.dispose()
    this.material.dispose()
  }
}
