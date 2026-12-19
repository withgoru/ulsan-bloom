"""Materials, atmospheric scattering, light spread and the boat-level reflection.
All passes run in linear light until the final film curve.
"""

screen = """
#version 330
out vec2 uv;
void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=p;
    gl_Position=vec4(p*2.-1.,0.,1.);
}
"""
common = """
uniform float clock;
uniform vec3 eye;
uniform mat4 vp;
uniform sampler2D noiseTex;
float noise(vec2 p){return texture(noiseTex,p/256.).r;}
float clouds(vec2 p){
    float c=0.,gain=.53;
    mat2 spin=mat2(1.72,1.03,-1.03,1.72);
    for (int i=0;i<5;++i){
        c+=gain*noise(p);
        p=spin*p+36.;
        gain*=.498;
    }
    return c;
}
float fog(float d){
    return 1.-exp(-d*.00097);
}
vec3 haze(vec3 colour,vec3 p,float d){
    float k=fog(d);
    vec3 mist=mix(vec3(.005,.019,.079),vec3(.023,.045,.115),smoothstep(45.,1200.,d));
    mist+=vec3(.037,.008,.001)*(1.-smoothstep(-770.,-100.,p.x));
    vec3 aerial=mix(colour,mist,k*.694);
    return mix(aerial,vec3(.012,.025,.059),smoothstep(1040.,1830.,d));
}
"""
sky = (
    "#version 330\n"
    + common
    + """
uniform mat4 inverseVP;
in vec2 uv;
out vec4 colour;
void main(){
    vec4 p=inverseVP*vec4(uv*2.-1.,1.,1.);
    vec3 d=normalize(p.xyz/p.w-eye);
    float v=max(.0,d.y);
    vec2 u=d.xz/(v+.023);
    float wisps=clouds(u*.91+vec2(.014*clock,1.62));
    float layer=clouds(u*.51+vec2(-.006*clock,-3.2));
    vec3 top=vec3(.0017,.034,.235);
    vec3 edge=mix(vec3(.0655,.121,.321),vec3(.325,.126,.058),
                  .45*pow(max(0.,dot(d,normalize(vec3(-.9,0.,-.35)))),4.));
    vec3 tone=mix(top,edge,exp(-v*6.51));
    tone*=(.85+.32*smoothstep(.33,.76,layer));
    tone=mix(tone,edge*.83,smoothstep(.47,.76,wisps)*.57);
    float ridge=.012+.059*clouds(3.*d.xz)+.018*clouds(19.*d.xz)+.003*noise(d.xz*245.);
    if(d.y<ridge)tone=mix(vec3(.019,.042,.097),tone,.11);
    ridge=.002+.037*clouds(11.2*d.xz)+.012*clouds(36.*d.xz);
    if(d.y<ridge) tone=vec3(.012,.025,.059);
    colour=vec4(tone,1.);
}
"""
)
opaque_vert = (
    "#version 330\n"
    + common
    + """
in vec3 pos, norm, origin, ex, ey, ez, tint;
in float kind, speed;
out vec3 p, n, albedo, local;
flat out int finish;
void main(){
    vec3 offset=origin;
    if(speed!=0.)offset.x=mod(offset.x+clock*speed+450.,631.)-450.;
    p=offset+mat3(ex,ey,ez)*pos;
    n=norm.x*normalize(ex)+norm.y*normalize(ey)+norm.z*normalize(ez);
    local=pos;
    albedo=tint;
    finish=int(kind);
    gl_Position=vp*vec4(p,1.);
}
"""
)
opaque_frag = (
    "#version 330\n"
    + common
    + """
uniform sampler3D irradiance;
uniform vec3 fieldStart, fieldSize;
in vec3 p, n, albedo, local;
flat in int finish;
out vec4 colour;
void main(){
    vec3 normal=normalize(n), v=normalize(eye-p);
    float dist=length(eye-p);
    vec3 base=albedo;
    float metallic=.27;
    if(finish==4){
        float t=atan(local.x,local.z)*2.866;
        if(abs(normal.y)>.25 || (abs(fract(t)-.5)>.036 && abs(local.y)<.45 && abs(local.y)>.04)) discard;
    }
    if(finish==1){
        // Brushed metal shell segments joined at horizontal welds.
        float weld=abs(fract(p.y*.58)-.5);
        base*=mix(.52,1.,smoothstep(.001,.024,weld))*(.91+.153*noise(vec2(p.y*4.,3.8)));
        metallic=.87;
    }
    if(finish==2){
        float stripe=sin((abs(normal.x)>.8?p.z:p.x)*15.);
        if(p.y>1.) base*=1.+.227*stripe*(1.-smoothstep(36.,229.,dist));
        if(abs(normal.y)>.9&&p.y<1.)base*=.74+.55*noise(p.xz*.69);
        metallic=.08;
    }
    if(finish==5){
        vec2 s=vec2(abs(normal.x)>.63?p.z:p.x,p.y);
        if(normal.y<.01&&fract(s.y/3.5)>.56&&fract(s.x/2.85)>.48){
            float a=noise(floor(s/vec2(2.85,3.5)));
            base+=a>.68?vec3(.5,.418,.27)*(a-.5)*14.:vec3(.0);
            if(a>.68){
                colour=vec4(haze(base*.55,p,dist),1.);
                return;
            }
        }
    }
    vec3 q=(p+normal*.51-fieldStart)/fieldSize;
    vec3 power=texture(irradiance,q).rgb;
    float occ=smoothstep(-2.,8.,p.y);
    vec3 dusk=vec3(.009,.022,.082)*(.43+.6*normal.y+.26*normal.x)*(.5+.5*occ);
    vec3 amb=vec3(.004,.005,.011);
    vec3 c=(dusk+amb)*base;
    c+=.008*max(normal.y,0.)*vec3(.29,.43,.91);
    float shine=pow(1.-abs(dot(v,normal)),3.);
    c+=.32*metallic*vec3(.069,.131,.274)*(shine+max(reflect(-v,normal).y,0.));
    if(dist<890. && max(power.r,max(power.g,power.b))>.001){
        vec3 size=vec3(1.8)/fieldSize;
        vec3 L=texture(irradiance,q+normal*size).rgb;
        vec3 D=texture(irradiance,q-normal*size).rgb;
        float k=dot(L-D,vec3(.33))/(dot(L+D,vec3(.33))+.031);
        float diff=clamp(.44+1.43*k,.067,1.61);
        c+=base*power*diff*(normal.y>.9&&p.y<.3?2.69:.825);
        vec3 R=texture(irradiance,q+reflect(-v,normal)*size*1.72).rgb;
        c+=metallic*(pow(max(R-power,vec3(0.)),vec3(1.08))*.54+shine*power*.44);
    }
    if(finish==3)c=base*1.91;
    colour=vec4(haze(c,p,dist),1.);
}
"""
)
lights_vert = (
    "#version 330\n"
    + common
    + """
uniform float focal;
in vec3 origin, tint;
in float flux, diameter, pulse, speed;
out vec3 energy;
out float outer, inner, motion;
void main(){
    vec3 p = origin;
    if(speed!=0.)p.x=mod(p.x+speed*clock+450.,631.)-450.;
    float dist=length(p-eye);
    p+=normalize(eye-p)*.163;
    float blink=pulse<=0.?1.:.36+.64*smoothstep(-.54,.73,sin(3.23*clock+pulse*.7));
    inner=clamp(diameter*focal*1.18/dist,1.864,5.4);
    outer=inner*13.;
    motion=abs(speed)>.001?dot(normalize(eye-p),vec3(0,0,1)):0.;
    energy=tint*flux*blink*min(2.46,293./dist)*(1.-.69*fog(dist));
    gl_Position=vp*vec4(p,1.);
    gl_PointSize=outer*2.;
}
"""
)
lights_frag = """
#version 330
in vec3 energy;
in float outer, inner, motion;
out vec4 colour;
void main(){
    vec2 p=(2.*gl_PointCoord-1.)*outer/inner;
    if(abs(motion)>.01)p.x*=1./(1.+2.1*abs(motion));
    float r=length(p);
    vec2 m=abs(p);
    float core=exp(-3.12*r*r)*24.;
    vec2 thin=m*inner;
    float spikes=(exp(-thin.x*1.85-.36*m.y)+1.3*exp(-thin.y*1.85-.36*m.x));
    float halo=.419*exp(-r*.815)+spikes*.352;
    colour=vec4(energy*(core+halo),1.);
}
"""
steam_vert = (
    "#version 330\n"
    + common
    + """
uniform vec3 right, up;
in vec2 pos;
in vec3 origin;
in float radius,seed;
out vec2 coord;
out float amp, identity, age;
void main(){
    age=fract(seed+clock*.109);
    vec3 p=origin;
    p.x+=age*(6.+age*22.)+sin(7.*age+seed*132.)*3.*age;
    p.z-=age*(2.+seed*3.4);
    p.y+=age*(35.-age*16.+seed*4.)+radius*.8;
    float r=radius*(1.65+5.2*age);
    p+=r*(pos.x*right*1.23+pos.y*up);
    coord=pos;
    amp=(.245-.1*age)*(1.-smoothstep(.55,1.,age))*(1.-fog(length(eye-p))*.78);
    identity=seed*14.;
    gl_Position=vp*vec4(p,1.);
}
"""
)
steam_frag = (
    "#version 330\n"
    + common
    + """
in vec2 coord;
in float amp,identity,age;
out vec4 colour;
void main(){
    float f=clouds(coord*vec2(3.1,2.55)+vec2(identity-age*2.,identity+age*.6));
    float a=smoothstep(.0,.038,age)*amp*(1.-smoothstep(.12,1.,length(coord)+.32-.67*f))*smoothstep(.26,.6,f);
    vec3 c=mix(vec3(.602,.49,.325),vec3(.23,.274,.406),smoothstep(.01,.76,age))*(f+.47);
    colour=vec4(c,a);
}
"""
)
water = (
    "#version 330\n"
    + common
    + """
uniform mat4 inverseVP;
uniform sampler2D reflection;
in vec2 uv;
out vec4 colour;
void main(){
    vec4 p=inverseVP*vec4(uv*2.-1.,1.,1.);
    vec3 d=normalize(p.xyz/p.w-eye);
    if(d.y>-.006)discard;
    vec3 hit=eye+d*((-1.37-eye.y)/d.y);
    if(hit.x<185.||hit.z< -676.)discard;
    vec4 clip=vp*vec4(hit,1.);
    gl_FragDepth=clip.z/clip.w*.5+.5;
    vec2 q=hit.xz*vec2(2.61,.43)+vec2(.83*clock,.13*clock);
    float ripple=clouds(q*.41)*.91+noise(q)-.953;
    float fine=noise(q*vec2(2.54,1.5))-.5;
    vec2 j=vec2(fine*.003,(ripple+.31*fine)*.026);
    vec3 c=texture(reflection,uv+j).rgb;
    c+=texture(reflection,uv+j*1.34).rgb;
    c+=texture(reflection,uv+j*.65).rgb;
    vec3 tint=vec3(.005,.016,.043)*(.8+.61*ripple);
    colour=vec4(tint+c*.17,1.);
}
"""
)
blur = """
#version 330
in vec2 uv;
uniform sampler2D image;
uniform vec2 offset;
uniform bool first;
out vec4 colour;
void main() {
    vec3 p=texture(image,uv).rgb*.227027;
    p+=.316216*(texture(image,uv+offset*1.384615).rgb+texture(image,uv-offset*1.384615).rgb);
    p+=.070270*(texture(image,uv+offset*3.230769).rgb+texture(image,uv-offset*3.230769).rgb);
    if(first){
        float energy=max(p.r,max(p.g,p.b));
        p*=smoothstep(.091,.384,energy);
    }
    colour=vec4(p,1.);
}
"""
finish = """
#version 330
in vec2 uv;
out vec4 colour;
uniform sampler2D frame,nearGlow,softGlow,hazeGlow;
void main(){
    vec3 base=texture(frame,uv).rgb;
    vec3 light=texture(nearGlow,uv).rgb*.36+texture(softGlow,uv).rgb*.37+texture(hazeGlow,uv).rgb*.32;
    base+=light;
    float radius=length((uv-.5)*vec2(1.2,1.));
    base*=1.186*(1.-.31*smoothstep(.26,.93,radius));
    // Soft highlight rolloff with some desaturation in the white cores.
    base=base/(base+.813);
    base=pow(base,vec3(.486));
    base=mix(vec3(dot(base,vec3(.254,.667,.079))),base,1.212);
    base=base*1.13-.075;
    colour=vec4(base,1.);
}
"""
