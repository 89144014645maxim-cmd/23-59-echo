// Surfaces of the guardians: fur, feathers, petals, old brass, wet skin, living eyes. The bodies come refined from tools/boss (js/bossgeo.js);
// until that file is there, or without it, the plain parts of src/foes*.js are drawn instead.
import * as THREE from 'three';
import { lit, stdMat } from './core.js';
const N3 = `float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=vec4(0.,157.,113.,270.)+dot(i,vec3(1.,157.,113.));vec4 a=fract(sin(h)*43758.5),b=fract(sin(h+1.)*43758.5);vec4 m=mix(a,b,f.x);return mix(mix(m.x,m.y,f.y),mix(m.z,m.w,f.y),f.z);}`;
const VP = `attribute vec4 aX;varying vec3 vO;varying vec3 vX;flat out float vPt;uniform float uShell;`;
const V0 = `vO=position;vX=vec3(aX.y,aX.z*2.-1.,aX.w);vPt=aX.x;
#ifdef FUR
{float L=(aX.z*2.-1.)*uShell;transformed+=normal*L;transformed.y-=L*uShell*.5;transformed.x+=sin(uT*2.3+position.y*3.+position.z*2.)*L*.16;}
#endif`;
const FP = `varying vec3 vO;varying vec3 vX;flat in float vPt;uniform float uShell;uniform vec4 uGz,uRg;float bH,bE,bS;${N3}
float dt_(float f){return clamp(1.15-fwidth(f)*.9,0.,1.);}`;
const PRE = `{int pt=int(vPt+.5);vec3 o=vO;float ao=vX.x,u=vX.y,v=vX.z;bH=0.;bE=0.;bS=0.;vec3 c=diffuseColor.rgb;float n1=bn(o*4.),n2=bn(o*17.);
#ifdef FUR
{vec3 q=o*vec3(50.,15.,50.)+vec3(0.,bn(o*vec3(9.,2.,9.))*3.,0.);vec3 id=floor(q),f=fract(q)-.5;float r=fract(sin(dot(id,vec3(12.99,78.23,37.72)))*43758.5),d=length(f+(r-.5)*.35);float lim=(1.1-uShell)*(.36+.4*r);if(d>lim||u<.02)discard;c*=(.22+1.15*uShell*uShell)*(.7+.6*r)*(.72+.5*bn(o*2.3));bS=uShell*.7;roughnessFactor=.72;}
#else
if(pt==0){bH=(n2*.6+bn(o*46.)*.4)*.012;c*=.9+.2*n1;}
else if(pt==1){c*=.5+.25*n2;roughnessFactor=.9;}
else if(pt==2){float b=v*34.-abs(u)*7.,k=dt_(b);bH=(sin(b*3.14)*.002+.012*(1.-u*u))*k;c*=1.+.07*sin(b*3.14)*k;float s=smoothstep(.13,.03,abs(u))*(1.-v*.6);c=mix(c,c*1.7+.04,s*.6);c*=.62+.5*smoothstep(0.,.45,v);c*=1.-.35*smoothstep(.75,1.,abs(u));bS=.35;roughnessFactor=.62;}
else if(pt==3){float b=u*15.*(1.-.45*v),k=dt_(b);bH=sin(b*3.14+v*2.)*.0015*k+n1*.02;c*=.95+.05*sin(b*3.14+v*2.)*k+.1*(n1-.5);c=mix(c*vec3(.62,.42,.5),c,smoothstep(0.,.5,v));c=mix(c,c*1.25+vec3(.10,.04,.05),smoothstep(.72,1.,max(abs(u),v)));bS=.9;roughnessFactor=.5;}
else if(pt==4){float w=smoothstep(.35,.75,n1*.6+n2*.4);bH=(n2*.4+bn(o*41.)*.6)*.004;roughnessFactor=mix(roughnessFactor,roughnessFactor+.28,w);c*=.72+.4*n1;c=mix(c,c*vec3(.36,.42,.36),(1.-ao)*.8*w);}
else if(pt==5){float g=o.x*9.+bn(o*vec3(3.,1.2,3.))*7.;bH=sin(g*3.)*.006+n2*.006;c*=.78+.24*sin(g*3.)*dt_(g)+.18*n1;roughnessFactor=.68;}
else if(pt==6){float a=(o.x+o.z)*62.,b=o.y*62.,k=dt_(a+b);bH=sin(a)*sin(b)*.0035*k;c*=.96+.05*sin(a)*sin(b)*k+.14*(n1-.5);bS=.55;roughnessFactor=.88;}
else if(pt==7){float w=bn(o*7.)*.6+n2*.4,cr=smoothstep(.035,.0,abs(bn(o*3.1)-.5));bH=w*.02-cr*.02;c*=.78+.36*w;c*=1.-.45*cr;roughnessFactor=.8;}
else if(pt==8){float s=bn(o*6.+vec3(0.,uT*.05,0.)),r=smoothstep(.62,.66,s)-smoothstep(.72,.78,s);bH=n2*.012+bn(o*40.)*.006;c=mix(c,c*vec3(1.5,1.6,1.7)+.03,r*.7);c*=.86+.28*n1;bE=r*uGz.w;roughnessFactor=.2+.16*n2;}
else if(pt==9){float b=v*13.-abs(u)*8.,k=dt_(b);bH=sin(b*3.14)*.006*k;c*=.86+.18*sin(b*3.14)*k;c=mix(c,c*1.5,smoothstep(.12,.02,abs(u))*.6);roughnessFactor=.45;}
else if(pt==10){float g=bn(o*vec3(5.,5.,5.))*3.+dot(o,vec3(5.,16.,7.));bH=sin(g*2.4)*.008;c*=.82+.2*sin(g*2.4)*dt_(g)+.15*n2;roughnessFactor=.34;}
else if(pt==11){roughnessFactor=.06;bE=.35+.35*sin(uT*2.+o.x*5.);c*=.8+.6*n1;}
else if(pt==12){vec2 q=vec2(u,v*2.-1.);float r=length(q),a=atan(q.x,q.y)/6.28318,m=abs(fract(a*12.+.5)-.5)/12.*6.28318*r,m2=abs(fract(a*60.+.5)-.5)/60.*6.28318*r;float k=smoothstep(.034,.02,m)*step(.6,r)*step(r,.86)+smoothstep(.012,.006,m2)*step(.8,r)*step(r,.88)*.8+smoothstep(.016,.006,abs(r-.92));c*=1.-.22*r*r-.12*n1;c=mix(c,vec3(.035,.014,.02),clamp(k,0.,1.));roughnessFactor=.3;}
else if(pt==13){float b=o.y*70.,k=dt_(b);c*=.9+.1*sin(b*2.)*k;roughnessFactor=.9;}
else if(pt==14){float b=v*5.,rw=floor(b),f=fract(b),x=u*4.+rw*.5,g=min(f,min(fract(x),1.-fract(x))*1.6);bH=smoothstep(0.,.18,g)*.03+f*.02;c*=.55+.5*smoothstep(0.,.2,g)*(.75+.5*fract(sin(rw*7.+floor(x)*3.)*99.));roughnessFactor=.75;}
else if(pt==14){bH=n2*.012+bn(o*60.)*.008;c*=.82+.3*n1;bS=1.1;roughnessFactor=.85;}
else if(pt==15){c*=.96+.08*n1;bS=.45;ao=max(ao,.62);roughnessFactor=.46;}
else if(pt==16){float b=u*9.+bn(vec3(v*3.,u*2.,o.x*4.))*2.5,k=dt_(b*1.4);bH=sin(b*3.14)*.006*k;c*=(.6+.6*v)*(1.+.2*sin(b*3.14)*k);bS=.6;roughnessFactor=.55;}
else if(pt>=20){vec2 d=vec2(u,v*2.-1.)-uGz.xy;float r=length(d)/.60,a=atan(d.x,d.y);vec2 q=d/.60;float fb=bn(vec3(cos(a)*7.,sin(a)*7.,r*2.4))*.6+bn(vec3(cos(a)*19.,sin(a)*19.,r*5.))*.4;float in_=1.-smoothstep(.95,1.05,r);vec3 i=c*(.42+1.05*fb)*(1.+.9*smoothstep(.2,-.9,q.y))*(1.-.78*smoothstep(.7,1.,r));i+=c*.7*smoothstep(.18,.0,abs(r-.52+fb*.14))*.5;float p,k=uGz.z;if(pt==20)p=length(q)-.46*k;else if(pt==21)p=length(q*vec2(3.2/k,1.15))-.86;else if(pt==22)p=length(q*vec2(1.2,2.9/k))-.86;else{float s=atan(q.x,q.y);p=length(q)-(.44+.2*cos(s*5.))*k;}i=mix(vec3(.004,.003,.008),i,smoothstep(-.03,.06,p));if(pt==24)p=length(q*vec2(3.2/k,1.15))-.86;vec3 sc=(pt==24?vec3(.05,.01,.05):vec3(.93,.89,.86))*(1.-.4*smoothstep(1.,1.75,r));float gl=vMat.x;c=mix(sc,i,in_);vec2 h=vec2(u,v*2.-1.);float hl=smoothstep(.20,.13,length(h-vec2(-.22,.30)))+.55*smoothstep(.10,.05,length(h-vec2(.24,-.2)));bE=gl*in_*smoothstep(-.03,.06,p)*1.6+hl*2.2;c=mix(c,vec3(1.),min(hl,1.));roughnessFactor=.06;ao=1.;}
#endif
c*=mix(.42,1.,ao);diffuseColor.rgb=c;}`;
const NRM = `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(bH),hy=dFdy(bH);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2)*1.6);}`;
const EM = 'totalEmissiveRadiance+=diffuseColor.rgb*bE*1.4;', POST = `float bf=pow(1.-max(dot(wn,wv),0.),2.4);float A=mix(.35,1.,vX.x);reflectedLight.directDiffuse*=A;reflectedLight.indirectDiffuse*=A;reflectedLight.directSpecular*=A;reflectedLight.indirectSpecular*=A;totalEmissiveRadiance+=(diffuseColor.rgb*.8+.05)*bf*bS*(lc+uRim);totalEmissiveRadiance+=vec3(1.9,1.1,.6)*uHit*(bf*1.3+.08)+uRg.rgb*uRg.w*(bf*1.15+.05);`;
export const BU = { uGz: { value: new THREE.Vector4(0, 0, 1, 0) }, uRg: { value: new THREE.Vector4(1, .2, .1, 0) }, uHit: { value: 0 } };
export const bossMat = shell => { const m = lit(stdMat({ envMapIntensity: shell ? .5 : .95, side: shell ? THREE.FrontSide : THREE.DoubleSide }), { rig: 1, dissolve: 1, rim: shell ? 1.5 : 1.2, u: { ...BU, uShell: { value: shell || 0 } }, vp: VP, vm0: V0, fp: FP + 'uniform float uHit;', pre: PRE, nrm: NRM, em: EM, post: POST, key: shell ? 'bfur' : 'bbody' }); if (shell) m.defines.FUR = ''; return m; };
/* the bytes travel deflated, component by component */
export async function bossGeo(t) {
  const src = window.BOSSGEO && window.BOSSGEO[t]; if (!src || !window.DecompressionStream) return null; const [h, b64] = src, s = atob(b64), Z = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) Z[i] = s.charCodeAt(i); const B = new Uint8Array(await new Response(new Blob([Z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); let o = 0;
  const n = h.n, take = (T, len, k = 1) => { const w = T.BYTES_PER_ELEMENT, m = len / k, a = new T(len), b = new Uint8Array(a.buffer); for (let c = 0; c < k; c++) for (let y = 0; y < w; y++) { let p = 0; for (let i = 0; i < m; i++) b[(i * k + c) * w + y] = p = p + B[o++] & 255; } return a; }, f = (k, g) => { const a = new Float32Array(k.length); for (let i = 0; i < k.length; i++) a[i] = g(k[i], i); return a; }, G = new THREE.BufferGeometry(), A = (k, a, q) => G.setAttribute(k, new THREE.BufferAttribute(a, q));
  A('position', f(take(Uint16Array, n * 3, 3), (v, i) => h.lo[i % 3] + v / 65535 * h.sz[i % 3]), 3); const ix = new Uint16Array(take(Uint16Array, h.i)); A('aRig', f(take(Int16Array, n * 4, 4), v => v / 1000), 4); A('normal', f(take(Int8Array, n * 3, 3), v => v / 127), 3); A('color', f(take(Uint8Array, n * 3, 3), v => (v / 200) ** 2), 3); A('aMat', f(take(Uint8Array, n * 3, 3), (v, i) => i % 3 ? v / 255 : v / 60), 3); A('aX', f(take(Uint8Array, n * 4, 4), (v, i) => i % 4 ? v / 255 : v), 4); G.setIndex(new THREE.BufferAttribute(ix, 1)); delete window.BOSSGEO[t];
  const x = G.attributes.aX.array, L = []; for (let i = 0; i < h.body; i += 3) if ([0, 1, 2].every(j => x[ix[i + j] * 4] === 1) && [0, 1, 2].some(j => x[ix[i + j] * 4 + 2] > .515)) L.push(ix[i], ix[i + 1], ix[i + 2]); let F = null; if (L.length) { F = new THREE.BufferGeometry(); for (const k in G.attributes) F.setAttribute(k, G.attributes[k]); F.setIndex(L); } return { G, F };
}
