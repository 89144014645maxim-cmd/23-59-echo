// Renderer core: shared uniforms, the dynamic light map, lit material injection, HDR post chain.
import * as THREE from 'three';

export let W = 180; export const setW = w => { W = w; }, MAXH = 420;   // the field may grow: later halls are larger
export const F = { H: 390, B: 390 };                       // field height in sim pixels, set on resize
export const X = x => (x - W / 2) / 10, Z = y => (y - F.H / 2) / 10, ZB = y => (y - F.B / 2) / 10; /* ZB: scenery is built at its base size and scaled as a whole */
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k;
export const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
const cc = new Map();
export const col = s => { let c = cc.get(s); if (!c) cc.set(s, c = new THREE.Color(s)); return c; };

/* Light map: a top-down HDR texture of the arena. Every glow in the game is one additive quad in it,
   and every lit material reads colour + direction from it, so the number of lights costs nothing. */
export const LB = new THREE.Vector4(-15, -27, 1 / 30, 1 / 54);
export const U = {
  uLM: { value: null }, uLB: { value: LB }, uT: { value: 0 }, uRim: { value: new THREE.Color('#5b74c8') },
  uFlash: { value: new THREE.Color(0, 0, 0) }, uDec: { value: null }, uGob: { value: new THREE.Vector4(0, 1, 0, 0) }, uWet: { value: 0 }, uFogC: { value: new THREE.Color('#0a0d1c') }
};

export const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float vor(vec2 p){vec2 n=floor(p),f=fract(p);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 o=h22(n+g);vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
`;
export const LMGLSL = `
uniform sampler2D uLM;uniform vec4 uLB;
float lumi(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 lmAt(vec2 p){vec3 c=texture2D(uLM,(p-uLB.xy)*uLB.zw).rgb;return c/(1.+max(dot(c,vec3(.3,.59,.11))-1.,0.)*.5);}
vec3 lmDir(vec2 p,out vec3 ld){vec3 c=lmAt(p);float d=.8,l=lumi(c);
 ld=normalize(vec3(lumi(lmAt(p+vec2(d,0.)))-lumi(lmAt(p-vec2(d,0.))),.42*l+.02,lumi(lmAt(p+vec2(0.,d)))-lumi(lmAt(p-vec2(0.,d)))));return c;}
`;

/* what the big light has to pass on its way down: arched windows, turning gears, drifting clouds.
   It scales the real directional light, so characters are lit by the pattern and cast shadows inside it */
const GOBO = `
uniform vec4 uGob;
float gH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
float gGear(vec2 q,float R,float n,float a,float s){float r=length(q);if(r>R*1.25)return 0.;float t=atan(q.y,q.x)+a;float th=R*(.9+.1*smoothstep(-.25,.25,sin(t*n)));float o=smoothstep(th+s,th-s,r);float k=abs(fract(t*.9549)-.5);float sp=smoothstep(.13-s*.1,.13+s*.1,k)*smoothstep(R*.24-s,R*.24+s,r)*smoothstep(R*.74+s,R*.74-s,r);return o*(1.-sp);}
vec3 gobo(vec3 w){if(uGob.y<.01)return vec3(1.);vec2 p=w.xz+vec2(.5,-.66)*w.y;float c;vec3 tn=vec3(1.);
 if(uGob.x<.5){p=mat2(.94,.34,-.34,.94)*p;vec2 g=vec2(p.x+2.3,p.y+3.);float col=floor(g.x/6.4);vec2 f=vec2(mod(g.x,6.4)-3.2,mod(g.y+col*4.1,14.)-7.);float h=max(abs(f.x)-1.25,max(-f.y-3.4,f.y-1.6));float ar=length(vec2(f.x,(f.y+3.4)*.85))-1.25;h=f.y<-3.4?ar:h;float o=smoothstep(.13,-.13,h);o*=smoothstep(.05,.16,abs(f.x))*smoothstep(.05,.15,abs(mod(f.y+3.4,1.6)-.8));c=.2+3.1*o*(.45+.8*gN(p*.13+uGob.w*.05));vec2 pn=vec2(floor(f.x/1.3+4.),floor((f.y+3.4)/1.6)+col*3.);float hh=gH(pn+7.);vec3 gl=hh<.3?vec3(1.5,.75,.35):hh<.55?vec3(.4,.85,1.6):hh<.75?vec3(1.35,.45,.75):vec3(.55,1.25,.85);tn=mix(vec3(1.),gl,.62*o);}
 else if(uGob.x<1.5){float a=uGob.z;float g=gGear(p-vec2(-4.6,-6.),5.4,20.,a,.12);g=max(g,gGear(p-vec2(4.1,.9),4.9,18.,-a*1.111+.17,.12));g=max(g,gGear(p-vec2(-4.,8.6),4.4,16.,a*1.25,.12));c=.35+2.3*(1.-g)*(.55+.6*gN(p*.2));}
 else if(uGob.x>5.5){float a=uGob.w*.045;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float s=0.;for(int i=0;i<2;i++){float k=.62+float(i)*.55;vec2 g=q*k+float(i)*7.;vec2 id=floor(g);float h=gH(id);vec2 f=abs(fract(g)-.5-(vec2(gH(id+3.),gH(id+9.))-.5)*.5);s+=step(.45,h)*smoothstep(.10,.0,f.x*f.y*10.+length(f)*.42)*(.6+.4*sin(uGob.w*1.7+h*60.));}float r=length(q);float rg=smoothstep(.10,.0,abs(r-6.6))+smoothstep(.07,.0,abs(r-3.6))*.7;c=.42+.55*gN(q*.35)+2.3*s+rg*.9;tn=mix(vec3(1.),vec3(1.,.92,1.2),.7);}
 else if(uGob.x>4.5){vec2 q=mat2(.90,.43,-.43,.90)*p;float a=abs(mod(q.x+1.4,5.2)-2.6);float o=smoothstep(1.25,.7,a);c=.40+1.75*o*(.6+.5*gN(vec2(q.x*.7+uGob.w*.06,q.y*.16)))*(.75+.25*gN(vec2(q.x*2.4-uGob.w*.3,q.y*.5)));tn=mix(vec3(1.),vec3(1.22,1.02,.74),.7*o);}
 else if(uGob.x>3.5){vec2 q=p*.62+vec2(uGob.w*.12,uGob.w*.09);float a=0.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*1.7+uGob.w*.7+f*2.),cos(q.x*1.5-uGob.w*.6+f*3.))*.42;a+=1.-abs(sin(q.x*1.3+q.y*1.1+f));}a/=3.;c=.38+3.*pow(a,2.6);tn=mix(vec3(1.),vec3(.7,1.15,1.2),.6);}
 else if(uGob.x>2.5){vec2 q=mat2(.92,.39,-.39,.92)*p;vec2 f=mod(q+vec2(0.,.6),vec2(2.4,3.6));float fr=smoothstep(.06,.17,min(f.x,2.4-f.x))*smoothstep(.06,.17,min(f.y,3.6-f.y));vec2 l=p*1.35+vec2(sin(uGob.w*.5)*.12,cos(uGob.w*.4)*.1);float lf=gN(l)*.55+gN(l*2.4+5.)*.45;c=.3+2.*fr*smoothstep(.34,.52,lf)*(.5+.7*gN(p*.16));tn=mix(vec3(1.),vec3(1.12,1.1,.8),.6);}
 else{vec2 q=p*.17+vec2(uGob.w*.10,uGob.w*.035);float n=gN(q)*.6+gN(q*2.3+4.)*.28+gN(q*5.1)*.12;c=.25+2.1*smoothstep(.36,.66,n);}
 return mix(vec3(1.),c*tn,uGob.y);}
`;
/* rig: per-vertex procedural animation, so whole creatures stay one instanced mesh */
const RIG_PARS = `
attribute vec3 aMat;varying vec3 vMat;varying vec3 vWP;varying float vFl;varying float vCold;uniform float uT;
#ifdef USE_RIG
attribute vec4 aRig;
#ifdef USE_INSTANCING
attribute vec4 iA;attribute vec4 iB;attribute vec4 iC;varying float vBorn;varying vec3 vTint;
#else
uniform vec4 uA;uniform vec3 uBend;
#endif
mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
/* one step of a leg: x = foot along the stride (1 front .. -1 back), y = lift; 62% of the cycle the foot stands still on the ground */
vec2 stp(float p){p=fract(p);if(p<.62)return vec2(1.-p/.31,0.);float q=(p-.62)/.38;return vec2(q*q*(3.-2.*q)*2.-1.,sin(3.14159*q));}
#endif
`;
const RIG = `
vMat=aMat;vFl=0.;vCold=0.;
#ifdef USE_RIG
{float k=aRig.x,amp=aRig.y,ph=aRig.z,pv=aRig.w;
#ifdef USE_INSTANCING
float T=iA.x,gait=floor(iC.z)/64.,P=fract(iC.z),hurt=floor(iC.w*.25)*.01,wink=mod(iC.w,4.),act=floor(iA.y*.5)/64.,trn=floor(iA.z*.125),dir=iA.z-trn*8.-3.2;trn*=.02;vFl=mod(iA.y,2.);vCold=iB.w;vBorn=iA.w;vTint=iB.rgb;
#else
float T=uA.x,gait=1.,wink=1.;vFl=uA.y;vCold=uA.w;
#endif
if(k<.5){}
else if(k<1.5){float s=sign(transformed.x);float x=abs(transformed.x)-pv;float w=T+ph-max(x,0.)*.95;float a=amp*(sin(w)+.22*sin(w*2.+.6))+amp*.1;transformed.x=s*(pv+x*cos(a));transformed.y+=x*sin(a);}
#ifdef USE_INSTANCING
else if(k<2.5){float S=3.2*amp*pv;vec2 st=stp(P+ph*.15915);float w=clamp((pv-transformed.y)/pv,0.,1.2),q=clamp(transformed.y/pv,0.,1.);vec2 mv=vec2(sin(dir),cos(dir))*S*.5*st.x*gait+trn*vec2(transformed.z,-transformed.x)*st.x;
 transformed.y+=st.y*min(1.,gait*1.6+abs(trn)*2.)*(pv*.42-transformed.z*.7*(1.-q))*w-.16*S*gait*abs(sin(P*6.28318))*w*w;transformed.xz+=mv*w;transformed.xz+=normalize(transformed.xz+1e-4)*hurt*.12*w;}
else if(k>9.5){
 if(k<10.5){float S=abs(pv);vec2 st=stp(P+ph),o=normalize(transformed.xz+1e-4);vec2 mv=vec2(sin(dir),cos(dir))*S*.5*st.x*gait+trn*vec2(transformed.z,-transformed.x)*st.x;
  float mg=min(1.,gait*1.5+abs(trn)*2.5),idl=max(0.,sin(uT*1.1+ph*47.)-.9)*10.*(1.-min(1.,mg*2.)),lf=max(st.y*mg,idl*.45),fr=pv>0.?act*smoothstep(.25,.95,transformed.z):0.,jt=.5+.5*sin(ph*61.);
  vec3 ft=vec3(mv,0.).xzy;ft.y=lf*(.34*S+.1)+hurt*.3*jt+fr*.95-.09*S*gait*abs(sin(P*6.28318));ft.xz+=o*hurt*.2+vec2(0.,fr*.35)+o*lf*.05;
  vec3 kn=vec3(mv.x*.52,lf*(.28*S+.08)+hurt*(.16+.2*jt)+fr*.62,mv.y*.52);kn.xz+=o*(hurt*.1-lf*.03);
  transformed+=amp<1.?kn*amp:mix(kn,ft,amp-1.);}
 else if(k<11.5){float d=pv-transformed.z;transformed.x-=(trn*2.2+sin(P*6.28318+ph)*gait*.1)*amp*d;transformed.y+=(sin(P*12.566+ph)*gait*.09+hurt*.35)*amp*d;}
 else if(k<12.5){float s=sign(transformed.x),a=amp*(act+.05*sin(T*.8+s));vec2 c=vec2(s*ph,pv);transformed.xy-=c;transformed.xy=r2(-s*a)*transformed.xy;transformed.xy+=c;}
 else if(k<14.5){transformed.x+=sin(T*1.3+transformed.z*2.2+transformed.x*2.)*amp*.06;float a=amp*act;transformed.yz-=vec2(pv,ph);transformed.yz=r2(a)*transformed.yz;transformed.yz+=vec2(pv,ph);}
 else if(k<15.5){float s=sign(transformed.x);vec2 c=vec2(s*ph,pv);transformed.xz-=c;transformed.xz=r2(-s*amp*act)*transformed.xz;transformed.xz+=c;transformed.y+=act*abs(amp)*.12;}
 else{float s=sign(transformed.x),x=abs(transformed.x)-pv,a=amp*sin(uT*46.+ph)*act;transformed.x=s*(pv*act+x*act*cos(a));transformed.y+=x*act*sin(a);}
}
#else
else if(k<2.5){float a=amp*sin(T+ph)*gait;transformed.y+=max(0.,cos(T+ph))*gait*.09;transformed.y-=pv;transformed.yz=r2(a)*transformed.yz;transformed.y+=pv;}
#endif
else if(k<3.5){transformed.x+=sin(T-transformed.y*3.+ph)*amp;transformed.z+=cos(T*.8-transformed.y*2.6+ph)*amp;}
else if(k<4.5){transformed.xz=r2(T*amp+ph)*transformed.xz;}
else if(k<5.5){transformed.y-=pv;transformed.xy=r2(T*amp+ph)*transformed.xy;transformed.y+=pv;}
else if(k<6.5){transformed.y+=sin(T+ph)*amp;}
else if(k<7.5){float s=1.+sin(T+ph)*amp;transformed.xz*=1./sqrt(s);transformed.y=pv+(transformed.y-pv)*s;}
else if(k>8.6&&k<9.5){transformed.y=pv+(transformed.y-pv)*wink;}
#ifndef USE_INSTANCING
else if(k<8.5){transformed.xz+=uBend.xy*amp;transformed.y-=dot(uBend.xy,uBend.xy)*amp*.25;transformed.z+=sin(T*2.+transformed.x*4.)*uBend.z*amp;}
#else
{float hb=max(transformed.y,0.);transformed.xz+=iC.xy*hb*hb/(1.+hb*.35);transformed.y-=dot(iC.xy,iC.xy)*hb*hb*.3;}
#endif
}
#endif
`;
const FRAG_PARS = `
varying vec3 vMat;varying vec3 vWP;varying float vFl;varying float vCold;uniform vec3 uRim;uniform vec3 uFlash;uniform float uT;
${LMGLSL}${GOBO}
#if defined(USE_RIG)&&defined(USE_INSTANCING)
varying float vBorn;varying vec3 vTint;
#endif
#ifdef DISSOLVE
${NOISE}
#endif
`;
export function lit(mat, o = {}) {
  mat.defines = { ...(mat.defines || {}), ...(o.rig ? { USE_RIG: '' } : {}), ...(o.dissolve ? { DISSOLVE: '' } : {}) };
  const own = mat.userData.u = { uA: { value: new THREE.Vector4(0, 0, 0, 0) }, uBend: { value: new THREE.Vector3() }, ...(o.u || {}) };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RIG_PARS + (o.vp || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vm0 || '') + RIG + (o.vm || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
      {vec4 w0=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w0=instanceMatrix*w0;
      #endif
      vWP=(modelMatrix*w0).xyz;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_PARS + (o.fp || ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*vMat.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*vMat.z;' + (o.pre || ''))
      .replace('#include <normal_fragment_maps>', (o.nrm || ''))
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*vMat.x;
      #if defined(USE_RIG)&&defined(USE_INSTANCING)
      diffuseColor.rgb*=vTint;
      #ifdef DISSOLVE
      if(vBorn<.999){float n=vn(vWP.xz*5.+vWP.y*3.)*.6+vn(vWP.xy*9.)*.4;float e=n-(1.-vBorn);if(e<0.)discard;totalEmissiveRadiance+=mix(vec3(2.6,.7,4.),vec3(1.6,.9,2.),.5)*smoothstep(.14,.0,e)*(1.-vBorn*.6);}
      #endif
      #endif
      ${o.em || ''}`)
      .replace('#include <lights_fragment_begin>', 'vec3 gobM=gobo(vWP);' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=gobM;'))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 wn=inverseTransformDirection(normal,viewMatrix),ld;vec3 lc=lmDir(vWP.xz,ld);float hf=1./(1.+max(vWP.y-.9,0.)*.5);
      float nl=clamp(dot(wn,ld)*.6+.4,0.,1.);vec3 wv=normalize(cameraPosition-vWP);
      reflectedLight.directDiffuse+=material.diffuseContribution*lc*nl*hf;
      vec3 hv=normalize(ld+wv);float a=material.roughness*material.roughness+.004;float nh=max(dot(wn,hv),0.);float dd=nh*nh*(a*a-1.)+1.;
      reflectedLight.directSpecular+=material.specularColor*lc*min(a*a/(dd*dd)*.32,14.)*max(dot(wn,ld),0.)*hf;
      float fr=pow(1.-max(dot(wn,wv),0.),3.);
      totalEmissiveRadiance+=(uRim*max(wn.y*.6+.4,0.)*${(o.rim ?? .8).toFixed(2)}+lc*.35*hf)*fr*(diffuseColor.rgb*.7+.3)*(1.-metalnessFactor*.5);
      reflectedLight.directDiffuse+=material.diffuseContribution*uFlash*max(wn.y*.7+.3,0.);
      totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(1.7,1.5,1.25)*(.45+.55*fr+.35*max(wn.y,0.)),clamp(vFl,0.,1.)*.72);
      if(vCold>.01){float fz=smoothstep(.2,1.,fr*1.6+wn.y*.5);reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,(vec3(.05,.16,.27)+material.diffuseContribution*vec3(.35,.7,1.))*(min(lc,vec3(1.))+.45),vCold*.6);totalEmissiveRadiance+=vec3(.12,.5,.8)*fz*vCold*.42;}
      ${o.post || ''}}`);
  };
  const key = 'lit' + JSON.stringify([!!o.rig, !!o.dissolve, o.key || '', o.rim ?? .8]);
  mat.customProgramCacheKey = () => key;
  return mat;
}
/* shadows follow the same rig, so walking legs cast walking shadows */
export function rigDepth() { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.defines = { USE_RIG: '' }; m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RIG_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + RIG); }; m.customProgramCacheKey = () => 'rigd'; return m; }
/* an arthropod leg: hip > knee > ankle > foot. aRig = [10, place along the leg, phase, stride]; feet stay planted while the body walks over them */
const SA = new THREE.Vector3(), SB = new THREE.Vector3(), SQ = new THREE.Quaternion(), SU = new THREE.Vector3(0, 1, 0);
export function limb(P, hip, knee, ankle, foot, r, ph, S, o = {}) {
  const sg = (a, b, ra, rb, u0, u1, c, c2, n) => { SA.set(...a); SB.set(...b).sub(SA); const L = SB.length(), D = SB.clone().normalize(), g = new THREE.CylinderGeometry(rb, ra, L * 1.03, n, 1); g.translate(0, L / 2, 0); g.applyQuaternion(SQ.setFromUnitVectors(SU, D)); g.translate(...a); P.push(part(g, { ro: .35, ...o, c, c2, rig: (x, y, z) => [10, u0 + (u1 - u0) * clamp(((x - a[0]) * D.x + (y - a[1]) * D.y + (z - a[2]) * D.z) / L, 0, 1), ph, S] })); };
  const n = o.n || 6, c = o.c || '#4a2a6e', c2 = o.c2 || c, j = o.j; sg(hip, knee, r, r * .82, .02, 1, c, c2, n); sg(knee, ankle, r * .78, r * .46, 1, 1.68, c2, c, n); sg(ankle, foot, r * .42, r * .12, 1.68, 2, c, o.tip || c, Math.max(4, n - 1));
  const ball = (p, q, u) => P.push(part(new THREE.SphereGeometry(q, 7, 5), { c: j || c2, ro: .3, me: j ? 1 : 0, p, rig: [10, u, ph, S] })); ball(knee, r * 1.12, 1); if (j) ball(ankle, r * .62, 1.68);
  if (o.hair) for (let i = 0; i < o.hair; i++) { const k = .25 + i / o.hair * .7, a = i * 2.4, up = i % 2, A = up ? knee : hip, B = up ? ankle : knee, g = new THREE.ConeGeometry(r * .16, r * 2, 3); g.rotateZ(Math.sin(a) * .9); g.rotateX(Math.cos(a) * .9); g.translate(mix(A[0], B[0], k) + Math.sin(-a) * r * .9, mix(A[1], B[1], k) + r * .7, mix(A[2], B[2], k) + Math.cos(a) * r * .9); P.push(part(g, { c: o.hc || '#9a78c8', ro: .8, rig: [10, up ? 1 + k * .68 : k, ph, S] })); }
}
/* bake colour, emissive/roughness/metal and rig data into a geometry; helpers used by every model */
export function part(g, o = {}) {
  if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  if (o.s) Array.isArray(o.s) ? g.scale(...o.s) : g.scale(o.s, o.s, o.s);
  if (o.r) { g.rotateX(o.r[0] || 0); g.rotateY(o.r[1] || 0); g.rotateZ(o.r[2] || 0); }
  if (o.p) g.translate(...o.p);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), m = new Float32Array(n * 3), rg = new Float32Array(n * 4), P = g.attributes.position;
  g.userData.o = o; const A = col(o.c || '#fff'), B = o.c2 ? col(o.c2) : A; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
  for (let i = 0; i < n; i++) {
    const k = o.c2 ? clamp((P.getY(i) - y0) / (y1 - y0 || 1), 0, 1) : 0, ao = o.ao ? mix(o.ao, 1, clamp((P.getY(i) - y0) / (y1 - y0 || 1) * 1.6, 0, 1)) : 1;
    c[i * 3] = mix(A.r, B.r, k) * ao; c[i * 3 + 1] = mix(A.g, B.g, k) * ao; c[i * 3 + 2] = mix(A.b, B.b, k) * ao;
    m[i * 3] = o.e || 0; m[i * 3 + 1] = o.ro ?? .75; m[i * 3 + 2] = o.me || 0;
    if (o.rig) { const q = typeof o.rig === 'function' ? o.rig(P.getX(i), P.getY(i), P.getZ(i)) : o.rig; for (let j = 0; j < 4; j++) rg[i * 4 + j] = q[j] || 0; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 3)); g.setAttribute('aRig', new THREE.BufferAttribute(rg, 4));
  return g;
}
export const stdMat = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: .55, ...o });

const FSV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function fsMat(fs, u, o = {}) { return new THREE.ShaderMaterial({ vertexShader: FSV, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o }); }
const fsGeo = new THREE.BufferGeometry(); fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); fsGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false; const fsScene = new THREE.Scene(); fsScene.add(fsMesh); const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export function blit(r, mat, target) { fsMesh.material = mat; r.setRenderTarget(target); r.render(fsScene, fsCam); }

/* light map renderer */
export class LightMap {
  constructor(max = 160) {
    this.max = max; this.n = 0; this.rt = new THREE.WebGLRenderTarget(128, 232, { type: THREE.HalfFloatType, depthBuffer: false }); U.uLM.value = this.rt.texture;
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
    this.a = new Float32Array(max * 4); this.c = new Float32Array(max * 3);
    g.setAttribute('iP', this.ia = new THREE.InstancedBufferAttribute(this.a, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iC', this.ic = new THREE.InstancedBufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.ShaderMaterial({
      uniforms: U, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: 'attribute vec4 iP;attribute vec3 iC;varying vec2 q;varying vec3 c;uniform vec4 uLB;void main(){q=position.xy;c=iC;vec2 w=iP.xy+position.xy*iP.z;gl_Position=vec4((w-uLB.xy)*uLB.zw*2.-1.,0.,1.);}',
      fragmentShader: 'varying vec2 q;varying vec3 c;void main(){float d=dot(q,q);if(d>1.)discard;float w=1.-d;gl_FragColor=vec4(c*w*w/(1.+5.*d),1.);}'
    });
    this.s = new THREE.Scene(); const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.s.add(o);
  }
  begin() { this.n = 0; }
  add(x, z, r, c, i) { if (this.n >= this.max || i <= .01) return; const n = this.n++, a = this.a, q = this.c; a[n * 4] = x; a[n * 4 + 1] = z; a[n * 4 + 2] = r; const k = typeof c === 'string' ? col(c) : c; q[n * 3] = k.r * i; q[n * 3 + 1] = k.g * i; q[n * 3 + 2] = k.b * i; }
  render(r) { this.g.instanceCount = this.n; this.ia.needsUpdate = this.ic.needsUpdate = true; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(this.s, fsCam); }
}

/* HDR post: 5-level bloom pyramid, shock-wave refraction, heat haze, light shafts, filmic grade */
export class Post {
  constructor() {
    const T = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.foes = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.m = [0, 1, 2, 3, 4].map(T); this.u = [0, 1, 2, 3].map(T);
    const t = { value: null }, px = { value: new THREE.Vector2() }, b = { value: null }, w = { value: 1 };
    this.down = fsMat(`varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;vec3 s(vec2 o){return min(texture2D(t,v+o*px).rgb,vec3(14.));}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.1875;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.9,l);}gl_FragColor=vec4(max(c,vec3(0.)),1.);}`, { t, px, th: { value: 0 } });
    this.up = fsMat(`varying vec2 v;uniform sampler2D t,b;uniform vec2 px;uniform float w;vec3 s(vec2 o){return texture2D(b,v+o*px).rgb;}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1.,0.))+s(vec2(-1.,0.))+s(vec2(0.,1.))+s(vec2(0.,-1.)))*.125+(s(vec2(1.,1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.))+s(vec2(-1.,-1.)))*.0625;gl_FragColor=vec4(texture2D(t,v).rgb+c*w,1.);}`, { t, b, px, w });
    this.cu = { fo: { value: this.foes.texture }, fpx: { value: new THREE.Vector2() }, fk: { value: 0 }, fn: { value: 8 }, bs: { value: this.m[4].texture }, bh: { value: new THREE.Vector4() }, dk: { value: 0 }, dm: { value: new THREE.Vector4() }, t: { value: null }, b: { value: null }, wv: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, ht: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, A: { value: 1 }, T: { value: 0 }, ca: { value: 0 }, rw: { value: 0 }, gd: { value: 0 }, ev: { value: new THREE.Vector4() }, hurt: { value: 0 }, sat: { value: 1.05 }, rays: { value: .3 }, src: { value: new THREE.Vector2(.5, .5) }, gain: { value: new THREE.Vector3(1, 1, 1) }, lift: { value: new THREE.Vector3() }, flash: { value: new THREE.Vector4() }, ex: { value: 1 }, rain: { value: 0 }, fade: { value: 0 }, dof: { value: 0 } };
    this.comp = fsMat(`varying vec2 v;uniform sampler2D t,b,fo,bs;uniform vec4 bh,dm;uniform float dk;uniform vec2 fpx;uniform float fk,fn;uniform vec4 wv[6],ht[6],flash;uniform float A,T,ca,rw,hurt,sat,rays,ex,rain,fade,dof,gd;uniform vec4 ev;uniform vec2 src;uniform vec3 gain,lift;${NOISE}
      vec3 aces(vec3 x){x*=.62;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 p=v;vec2 k=vec2(1.,1./A);float hol=0.,core=0.;if(bh.w>0.){vec2 d=vec2(v.x,v.y*A)-bh.xy;float l=length(d)+1e-4,q=smoothstep(bh.z*.85,bh.z*1.7,l);float e=bh.w*bh.z*bh.z/l*q*smoothstep(bh.z*9.,bh.z*2.,l);core=smoothstep(bh.z*1.5,bh.z*1.25,l)*bh.w;float w=bh.w*.5*exp(-l/bh.z*.5)*q;p-=(d/l*e+vec2(-d.y,d.x)*w)*k;hol=smoothstep(bh.z*9.,bh.z*1.2,l);}
      for(int i=0;i<6;i++){vec4 w=wv[i];if(w.w>0.){vec2 d=vec2(v.x,v.y*A)-w.xy;d.y*=1.18;float l=length(d)+1e-4,x=(l-w.z)/.07;if(abs(x)<1.)p-=d/l*k*sin(x*3.1416)*(1.-x*x)*w.w;}
       vec4 h=ht[i];if(h.w>0.){vec2 d=vec2(v.x,v.y*A)-h.xy;d.y*=.55;float f=smoothstep(h.z,0.,length(d))*h.w;if(f>0.)p+=(vec2(vn(vec2(v.x*42.,v.y*A*30.-T*5.)),vn(vec2(v.x*42.+9.,v.y*A*30.-T*6.)))-.5)*.011*f;}}
      if(rain>0.){vec2 g2=vec2(v.x*6.,v.y*A*4.5);vec2 id=floor(g2),f=fract(g2)-.5;float h=h21(id);float tt=fract(T*.06+h*7.);vec2 d=f-vec2((h-.5)*.5,.42-tt*.95);float r=.06+.07*fract(h*13.);float m=smoothstep(r,r*.3,length(d*vec2(1.,.7)))*step(.72,h);p-=d*m*.05*rain;}
      /* time runs back: the picture is wound around the dial, tighter near the middle */
      float rl=0.;vec2 rd=vec2(0.);if(rw>.001){rd=vec2(v.x-.5,(v.y-.52)*A);rl=length(rd)+1e-4;float a=rw*1.5*exp(-rl*3.4),cs=cos(a),sn=sin(a);vec2 q=vec2(rd.x*cs-rd.y*sn,rd.x*sn+rd.y*cs)*(1.-rw*.16*exp(-rl*1.6));p=vec2(.5,.52)+q*k;p.x+=(h21(vec2(floor(v.y*70.),floor(T*24.)))-.5)*.010*rw*step(.82,h21(vec2(floor(v.y*22.),floor(T*12.))));}
      vec2 o=(v-.5)*ca;vec3 c=texture2D(t,p).rgb;if(ca>.0005){c.r=texture2D(t,p+o).r;c.b=texture2D(t,p-o).b;}
      if(dof>.01){vec2 q=v-vec2(.5,.52);float f=smoothstep(.34,.8,length(q*vec2(1.05,A*.5)))*dof;vec3 s=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*.0042*f;s+=min(texture2D(t,p+vec2(cos(a),sin(a)/A)*r).rgb,vec3(6.));}c=mix(c,s/12.,min(1.,f*2.));}
      c=min(c,vec3(24.));vec3 bl=texture2D(b,p).rgb;c+=bl*.17*(1.-core*.85);/* the eye adapts: where the glare piles up everything is stopped down, so shapes stay readable */ c/=1.+max(dot(texture2D(bs,v).rgb,vec3(.33))-.16,0.)*1.5;
      if(rays>.01){vec2 s=(src-p)/10.,z=p+s*h21(gl_FragCoord.xy)*.5;vec3 a=vec3(0.);float w=1.;for(int i=0;i<10;i++){z+=s*.8;a+=texture2D(b,z).rgb*w;w*=.84;}c+=a*.03*rays;}
      /* threats are drawn a second time without any effects over them: ink contour, then their own colours back through fire and smoke */
      if(fk>0.){vec4 f=texture2D(fo,p);int fi=int(fn);float d1=0.,d2=0.;vec3 hue=vec3(0.);for(int i=0;i<fi;i++){float a=float(i)*6.2832/fn;vec2 q=vec2(cos(a),sin(a))*fpx;float s1=texture2D(fo,p+q).a;vec4 s2=texture2D(fo,p+q*2.6);d1=max(d1,s1);d2+=s2.a;hue+=s2.rgb;}
       float out1=d1*(1.-f.a),out2=smoothstep(0.,.5*fn,d2)*(1.-d1);hue/=max(d2,.01);hue/=max(max(hue.r,max(hue.g,hue.b)),.12);
       c+=hue*out2*.3*fk;c=mix(c,vec3(.006,.003,.018),out1*.88*fk);
       float dl=abs(dot(c,vec3(.33))-dot(f.rgb,vec3(.33)));c=mix(c,f.rgb+c*(1.-f.a),f.a*fk*(.3+.55*smoothstep(.06,.7,dl)));}
      /* a great spell stops the whole picture down except for what glows and the stage around it */ if(dm.w>.01){vec2 d=vec2(v.x,v.y*A)-dm.xy;d.y*=1.15;float l=max(c.r,max(c.g,c.b));c*=mix(1.,mix(.3,1.,max(smoothstep(dm.z*1.7,dm.z*.35,length(d))*.55,smoothstep(.7,2.6,l))),dm.w);}
      c*=ex*(1.-dk*(1.-hol*.75));float L=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(L),c,sat),0.)*gain+lift*(1./(1.+L*4.));
      if(rw>.001){float an=atan(rd.y,rd.x),g1=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g1)*vec3(.62,.94,1.2),rw*.42);
       /* rings of seconds fall to the centre, sixty marks spin the wrong way */
       float ph=rl*15.+T*7.,rg=pow(.5+.5*sin(ph*2.),14.)*smoothstep(.06,.3,rl)*smoothstep(1.3,.5,rl);float mk=smoothstep(.72,.95,cos((an+T*2.6)*60.))*smoothstep(.022,.008,abs(rl-.40))+smoothstep(.90,.99,cos((an+T*2.6)*12.))*smoothstep(.040,.016,abs(rl-.41));
       float ry=pow(vn(vec2(an*9.+T*2.2,rl*2.-T*3.)),4.)*smoothstep(.12,.7,rl);c+=(vec3(.18,.75,1.)*(rg*.30+ry*.5)+vec3(1.5,.95,.35)*mk*.9)*rw;}
      /* an event of the strike: its own air around the lantern */
      if(ev.w>.001){vec2 d=(v-src)*vec2(1.,A);float l=length(d),q=smoothstep(.20,.95,l),n=fbm(vec2(v.x*2.6+T*.05,v.y*A*2.2-T*.08));c*=mix(1.,.40,q*ev.w);c+=ev.rgb*(q*(.015+.42*n*n)+.012)*ev.w*(.9+.1*sin(T*1.7));}
      /* the golden minute: light pours in from the edges */
      if(gd>.001){vec2 d=vec2(v.x-.5,(v.y-.5)*A);float l=length(d*vec2(1.25,.8)),an=atan(d.y,d.x),r1=pow(vn(vec2(an*7.,l*2.2-T*2.4)),3.)*smoothstep(.36,.85,l),dl=smoothstep(.42,.9,l);c=mix(c,c*vec3(1.12,1.03,.86),gd*.7);c+=vec3(1.5,.80,.20)*(r1*.85+dl*(.17+.04*sin(T*9.)))*gd;}
      c=aces(c);{vec2 fd=vec2(v.x-.5,(v.y-.5)*A);c=mix(c,flash.rgb,flash.a*clamp(1.15-length(fd)*.95,.12,1.));}
      float r=length((v-.5)*vec2(1.02,1.12));c*=1.-smoothstep(.36,.86,r)*.5;c=mix(c,vec3(.75,.05,.1),smoothstep(.3,.72,r)*hurt);
      c=pow(c,vec3(1./2.2));c+=(h21(gl_FragCoord.xy+fract(T)*97.)-.5)*.016;c*=1.-fade;gl_FragColor=vec4(c,1.);}`, this.cu);
  }
  size(w, h, msaa) { this.w = w; this.h = h; if (this.scene.samples !== msaa) { this.scene.dispose(); this.scene.samples = msaa; } this.scene.setSize(w, h); const k = w > 900 || !msaa ? .5 : .75, fs = msaa ? 4 : 0; if (this.foes.samples !== fs) { this.foes.dispose(); this.foes.samples = fs; } this.cu.fn.value = msaa ? 8 : 4; this.foes.setSize(Math.round(w * k), Math.round(h * k)); this.cu.fpx.value.set(1, 1).multiplyScalar(Math.max(1.15, w / 520) ).divide(new THREE.Vector2(w, h)); let a = w, b = h; this.m.forEach((q, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); q.setSize(a, b); if (i < 4) this.u[i].setSize(a, b); }); }
  render(r, target = null) {
    const d = this.down.uniforms, u = this.up.uniforms; let s = this.scene.texture, w = this.w, h = this.h;
    this.m.forEach((q, i) => { d.t.value = s; d.px.value.set(1 / w, 1 / h); d.th.value = i ? 0 : .85; blit(r, this.down, q); s = q.texture; w = q.width; h = q.height; });
    let b = this.m[4]; for (let i = 3; i >= 0; i--) { u.t.value = this.m[i].texture; u.b.value = b.texture; u.px.value.set(1 / b.width, 1 / b.height); u.w.value = .95; blit(r, this.up, this.u[i]); b = this.u[i]; }
    this.cu.t.value = this.scene.texture; this.cu.b.value = b.texture; blit(r, this.comp, target);
  }
}
