import {
  AlwaysDepth,
  CanvasTexture,
  DepthTexture,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type WebGLRenderer,
} from 'three'
import { random } from '../world.ts'
import { sheet } from '../canvas.ts'

function paper() {
  const c = sheet(512),
    rand = random(1483)
  const pixels = c.createImageData(512, 512)
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = rand() * 255
    pixels.data[i + 1] = rand() * 255
    pixels.data[i + 2] = rand() * 255
    pixels.data[i + 3] = 255
  }
  c.putImageData(pixels, 0, 0)
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 512,
      y = rand() * 512
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (rand() - 0.5) * 17, y + (rand() - 0.5) * 6)
    c.lineWidth = 0.41 + rand() * 0.68
    c.strokeStyle = i % 2 ? '#ffffff63' : '#1111115c'
    c.stroke()
  }
  const t = new CanvasTexture(c.canvas)
  t.wrapS = t.wrapT = RepeatWrapping
  return t
}

// Silhouette pressure comes from discontinuities in camera depth. Pigment
// density and the feathered edges use paper grain at three different scales.
export class InkWash {
  private dest = new WebGLRenderTarget(1, 1, {
    depthTexture: new DepthTexture(1, 1),
    colorSpace: SRGBColorSpace,
  })
  private page = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private fibre = paper()
  private pixel = new Vector2(1, 1)
  private size = new Vector2()
  private sheet = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthWrite: true,
      depthFunc: AlwaysDepth,
      uniforms: {
        scale: { value: 1 },
        picture: { value: this.dest.texture },
        depthImage: { value: this.dest.depthTexture },
        fibre: { value: this.fibre },
        pixel: { value: this.pixel },
      },
      vertexShader: `
      varying vec2 tex;
      void main(){
        tex=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
      fragmentShader: `
      uniform sampler2D picture,depthImage,fibre;
      uniform vec2 pixel;
      uniform float scale;
      varying vec2 tex;

      void main(){
        vec2 sheet=gl_FragCoord.xy/(512.*scale);
        vec3 grain=texture2D(fibre,sheet).rgb-.5;
        vec3 bleed=texture2D(fibre,sheet*.14).rgb-.5;
        float pooling=texture2D(fibre,sheet*.033).g-.5;
        vec2 p=tex+pixel*(.92*bleed.rg+.48*grain.rg);
        float d=texture2D(depthImage,tex).x;
        gl_FragDepth=d;
        vec3 base=texture2D(picture,p).rgb;
        vec3 sum=vec3(0.);
        float contour=0.;
        for(int i=0;i<4;i++){
          vec2 v=(i<2?vec2(pixel.x,0.):vec2(0.,pixel.y))*(i%2==0?1.:-1.);
          vec2 n=p+v*(1.26+bleed.b*.95);
          float z=texture2D(depthImage,n).r;
          contour+=smoothstep(.024,.25,(z-d)/max(.0006,1.-d));
          sum+=texture2D(picture,n).rgb;
        }
        vec3 rgb=sRGBTransferOETF(vec4(mix(base,sum*.25,.37),1.)).rgb;
        float light=dot(rgb,vec3(.23,.66,.11));
        float wash=pooling*.104+bleed.g*.083+grain.r*.042;
        float x=clamp((light-.156)*1.34+wash,0.,1.);
        float warm=smoothstep(.012,.20,rgb.r-rgb.g);
        float green=smoothstep(.012,.12,rgb.g-rgb.b);
        float colorant=clamp((max(rgb.r,rgb.g)-rgb.b)*3.5,0.,1.);
        vec3 stone=vec3(.49,.584,.57);
        vec3 jade=mix(stone,vec3(.44,.592,.466),green);
        vec3 mid=mix(jade,vec3(.741,.462,.297),warm);
        vec3 dark=vec3(.105,.151,.163);
        vec3 silk=vec3(.985,.962,.891);
        vec3 c=mix(dark,mid,smoothstep(-.06,.58,x));
        c=mix(c,silk,smoothstep(.41,1.05,x));
        c=mix(c,rgb,.17+.12*colorant);
        float line=clamp(contour*.57,0.,1.)*clamp(.66+bleed.r*.66+grain.r*.38,0.,1.);
        c=mix(c,dark,line*.8);
        if(d>.999999)c=rgb;
        c+=grain.g*.057+bleed.b*.03+pooling*.034;
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  )

  render(renderer: WebGLRenderer, draw: () => void, camera: Camera, art?: Mesh, scale = 1) {
    const { x, y } = renderer.getDrawingBufferSize(this.size)
    this.dest.setSize(x, y)
    // Line width and paper grain keep their on-screen size in a larger still.
    this.pixel.set(scale / x, scale / y)
    this.sheet.material.uniforms.scale.value = scale
    if (art) art.visible = false
    renderer.setRenderTarget(this.dest)
    draw()
    renderer.setRenderTarget(null)
    renderer.render(this.sheet, this.page)
    // Reuse the original drawing with the scene's depth, so shrubs may still
    // occlude it without the ink treatment changing the user's chosen colours.
    if (art) {
      art.visible = true
      renderer.autoClear = false
      renderer.render(art, camera)
      renderer.autoClear = true
    }
  }

  dispose() {
    this.dest.dispose()
    this.fibre.dispose()
    this.sheet.geometry.dispose()
    this.sheet.material.dispose()
  }
}
