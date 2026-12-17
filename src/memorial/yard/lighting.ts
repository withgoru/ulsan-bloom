import {
  DepthTexture,
  DoubleSide,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  OrthographicCamera,
  WebGLRenderTarget,
  type Group,
  type Scene,
  type WebGLRenderer,
} from 'three'

// The park's shadow map spans several buildings. Use a small sun frustum
// for the inspection views so even a pipe or a railing can cast a shadow.
export class YardLight {
  private solid = new MeshDepthMaterial({ side: DoubleSide, colorWrite: false })
  private sun = new OrthographicCamera(-5.6, 5.6, 5.6, -5.6, 0.1, 37)
  private depth = new WebGLRenderTarget(1536, 1536, { depthTexture: new DepthTexture(1536, 1536) })
  private transform = { value: new Matrix4() }
  private shade: { value: DepthTexture | null } = { value: null }

  include(root: Group) {
    const materials = new Set<MeshBasicMaterial>()
    root.traverse((obj) => {
      if (obj instanceof Mesh && obj.material instanceof MeshBasicMaterial) materials.add(obj.material)
    })
    for (const mat of materials) {
      // The formed plates share normals across samples. Keep a hard crease
      // on all the separate deck plates and the crane's box girders.
      const smooth = Boolean(mat.userData.smoothShell)
      const vary = smooth ? 'varying vec3 plateNormal;\n' : ''
      mat.customProgramCacheKey = () => (smooth ? 'yard-shell' : 'yard-light')
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.sunSpace = this.transform
        shader.uniforms.shadowDepth = this.shade
        shader.vertexShader =
          vary +
          'varying vec3 world;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\n world=(modelMatrix*vec4(transformed,1.)).xyz;' +
              (smooth ? 'plateNormal=mat3(modelMatrix)*normal;' : ''),
          )
        shader.fragmentShader =
          vary +
          `
          varying vec3 world;
          uniform mat4 sunSpace;
          uniform sampler2D shadowDepth;
          float exposureAt(vec3 p){
            vec3 sc=(sunSpace*vec4(p,1.)).xyz*.5+.5;
            if(max(abs(sc.x-.5),abs(sc.y-.5))>.499)return 1.;
            float z=sc.z-.00021;
            float light=0.;
            for(int j=0;j<4;j++){
              vec2 uv=sc.xy+(vec2(float(j%2),float(j/2))-.5)/1536.;
              light+=.25*smoothstep(-.00016,.00010,texture2D(shadowDepth,uv).x-z);
            }
            return light;
          }
        ` +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec3 n=${smooth ? 'normalize(plateNormal)*(gl_FrontFacing?1.:-1.)' : 'normalize(cross(dFdx(world),dFdy(world)))'};
          vec3 light=normalize(vec3(-.33,1.,-.52));
          float ndl=max(0.,dot(n,light));
          float sun=exposureAt(world+n*.004+light*(.015*(1.-ndl)+.002));
          float ao=mix(.66,1.,sun);
          vec3 ambient=vec3(.754,.793,.896)+n.y*.035;
          outgoingLight*=ambient*ao+vec3(.35,.323,.28)*sun*ndl;
          vec3 viewDir=normalize(cameraPosition-world);
          float shine=pow(max(0.,dot(n,normalize(viewDir+light))),34.);
          outgoingLight+=sun*shine*${smooth ? '.026' : '.079'};
          #include <opaque_fragment>`,
          )
      }
    }
  }
  bake(renderer: WebGLRenderer, models: Scene, yard: boolean) {
    const old = renderer.getRenderTarget()
    const height = yard ? 2 : 0.5
    this.sun.zoom = yard ? 0.68 : 1
    this.sun.position.set(-5.28, 16 + height, -8.32)
    this.sun.lookAt(0, height, 0)
    this.sun.updateProjectionMatrix()
    this.sun.updateMatrixWorld()
    this.transform.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse)
    const prior = models.overrideMaterial
    models.overrideMaterial = this.solid
    try {
      renderer.setRenderTarget(this.depth)
      renderer.render(models, this.sun)
    } finally {
      renderer.setRenderTarget(old)
      models.overrideMaterial = prior
      this.shade.value = this.depth.depthTexture
    }
  }
  dispose() {
    this.solid.dispose()
    this.depth.dispose()
  }
}
