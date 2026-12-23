// Destruction: a dying creature comes apart into pieces of its own model. The mesh is cut once per type into shell shards;
// every flight (crack, burst, gravity, two bounces, tumbling, burning away) is closed-form in the vertex shader, so a crowd costs no CPU.
import * as THREE from 'three';
import { lit, stdMat, rnd, clamp } from './core.js';
import { SCALE, HOVER } from './foes.js';

const GROW = { 50: 30, 51: 28, 52: 30, 53: 26, 40: 40, 41: 38, 42: 42, 43: 40, 44: 44, 45: 40, 46: 34, 47: 40, 48: 6, 25: 34, 29: 34, 35: 36, 38: 36, 7: 30, 8: 30, 12: 28, 1: 20, 10: 20, 6: 9, 30: 6, 31: 6, 32: 3 };
/* cut: farthest-point seeds over triangle centres, each triangle joins its nearest seed */
function cut(src, n) {
  const g = src.index ? src.toNonIndexed() : src.clone(); for (const k of ['iA', 'iB', 'iC']) g.deleteAttribute(k);
  const P = g.attributes.position.array, T = P.length / 9, C = new Float32Array(T * 3), D = new Float32Array(T).fill(1e9), own = new Uint8Array(T), S = [];
  for (let i = 0; i < T; i++) for (let a = 0; a < 3; a++) C[i * 3 + a] = (P[i * 9 + a] + P[i * 9 + 3 + a] + P[i * 9 + 6 + a]) / 3;
  let next = Math.random() * T | 0; for (let s = 0; s < n; s++) { S.push(next); let far = -1; const x = C[next * 3], y = C[next * 3 + 1], z = C[next * 3 + 2]; for (let i = 0; i < T; i++) { const dx = C[i * 3] - x, dy = C[i * 3 + 1] - y, dz = C[i * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < D[i]) { D[i] = d; own[i] = s; } const w = D[i] * (.55 + .45 * Math.abs(Math.sin(i * 12.9898))); if (w > far) { far = w; next = i; } } }
  const M = new Float32Array(n * 4), out = new Float32Array(T * 12); let lo = 1e9, hi = -1e9; for (let i = 0; i < T; i++) { const o = own[i] * 4; M[o] += C[i * 3]; M[o + 1] += C[i * 3 + 1]; M[o + 2] += C[i * 3 + 2]; M[o + 3]++; lo = Math.min(lo, C[i * 3 + 1]); hi = Math.max(hi, C[i * 3 + 1]); }
  for (let i = 0; i < T; i++) { const o = own[i] * 4, c = M[o + 3] || 1; for (let k = 0; k < 3; k++) { const q = (i * 3 + k) * 4; out[q] = M[o] / c; out[q + 1] = M[o + 1] / c; out[q + 2] = M[o + 2] / c; out[q + 3] = own[i] + .5; } }
  g.setAttribute('aCh', new THREE.BufferAttribute(out, 4)); g.userData.mid = (lo + hi) / 2; return g;
}
const PARS = `attribute vec4 aCh,iS,iV,iG;varying vec4 vGl;varying float vIn;
float sh(float n){return fract(sin(n*91.345+iV.w*47.13)*4375.85);}
mat3 rotA(vec3 a,float t){float c=cos(t),s=sin(t),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+s*a.z,o*a.x*a.z-s*a.y,o*a.x*a.y-s*a.z,o*a.y*a.y+c,o*a.y*a.z+s*a.x,o*a.x*a.z+s*a.y,o*a.y*a.z-s*a.x,o*a.z*a.z+c);}
/* iS: age, life, mode, floor (local) · iV: push xyz, seed · iG: glow colour, scale */
mat3 bR;vec3 bO;float bS;
void brk(){float id=aCh.w,h1=sh(id),h2=sh(id+17.),h3=sh(id+31.),h4=sh(id+53.),md=iS.z,g=(md>1.5&&md<2.5?3.2:md>.5&&md<1.5?9.:15.)/iG.w;
 vec3 d=aCh.xyz-vec3(0.,iS.w+.55,0.);d.xz+=vec2(h1-.5,h2-.5)*.35;d=normalize(d+vec3(0.,.12,0.));float tt=max(0.,iS.x-.055-h4*.03),cr=smoothstep(0.,.055,iS.x);
 vec3 v=d*(1.4+3.4*h1)*vec3(1.,.75,1.)+iV.xyz*(.35+.9*h2)+vec3(0.,1.4+3.4*h3,0.);v/=iG.w;
 float fl=iS.w+.1,y0=max(0.,aCh.y-fl),t1=(v.y+sqrt(v.y*v.y+2.*g*y0))/g,y,hr=tt,sq=1.;
 if(tt<t1)y=y0+v.y*tt-.5*g*tt*tt;else{float tb=tt-t1,vb=(g*t1-v.y)*(md>3.5?.08:.36),t2=2.*vb/g;hr=t1+(1.-exp(-tb*4.))*.2;if(tb<t2)y=vb*tb-.5*g*tb*tb;else{float tc=tb-t2,vc=vb*.3;y=max(0.,vc*tc-.5*g*tc*tc);}if(md>3.5)sq=mix(1.,.3,smoothstep(0.,.12,tb));}
 vec3 p=vec3(aCh.x+v.x*hr,fl+y,aCh.z+v.z*hr);if(md>1.5&&md<2.5){p.x+=sin(tt*5.+id)*.22*tt;p.z+=cos(tt*4.+id*2.)*.22*tt;}
 bR=rotA(normalize(vec3(h1-.5,h2-.5,h3-.5)+1e-3),(4.+11.*h2)*hr*(md>3.5?.3:1.));bS=smoothstep(iS.y,iS.y*(.62+.2*h4),iS.x)*sq;bO=p+d*cr*.05*step(tt,.001);
 vIn=exp(-tt*2.6)*cr;vGl=vec4(iG.rgb,smoothstep(0.,.5,tt)*(md>.5&&md<1.5?.8:.42));}
`;
const NRM = '\n{brk();objectNormal=bR*objectNormal;}\n', POS = '\ntransformed=bO+bR*((transformed-aCh.xyz)*bS);\n';
const MAX = 14;
export class Breaker {
  constructor(scene, foes) {
    this.scene = scene; this.foes = foes; this.b = {}; this.l = []; this.d = new THREE.Object3D();
    const m = this.mat = lit(stdMat({ envMapIntensity: .6, side: THREE.DoubleSide }), { rig: 1, rim: .9, key: 'brk', fp: 'varying vec4 vGl;varying float vIn;', em: 'diffuseColor.rgb*=1.-vGl.a;if(!gl_FrontFacing){diffuseColor.rgb*=.35;totalEmissiveRadiance=vGl.rgb*(.05+1.7*vIn*vIn);}else totalEmissiveRadiance=totalEmissiveRadiance*(.25+.75*vIn)+vGl.rgb*vIn*.12;' });
    const f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = s.vertexShader.replace('attribute vec4 iC;', '\n#define iC vec4(0.,0.,0.,1.)\n').replace('#include <common>', '#include <common>\n' + PARS).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + NRM).replace('#include <project_vertex>', POS + '#include <project_vertex>'); };
    this.dm = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); this.dm.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\nbrk();' + POS); }; this.dm.customProgramCacheKey = () => 'brkd';
  }
  pool(t) {
    let b = this.b[t]; if (b) return b; const src = this.foes.b[t]; if (!src) return null; const g = cut(src.m.geometry, GROW[t] || 15), at = (k, n = 4) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    const A = at('iA'), B = at('iB'), S = at('iS'), Vv = at('iV'), Gg = at('iG'), m = new THREE.InstancedMesh(g, this.mat, MAX); m.customDepthMaterial = this.dm; m.castShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.scene.add(m); return this.b[t] = { m, A, B, S, V: Vv, G: Gg, n: 0 };
  }
  /* mode: 0 shatter, 1 charred, 2 spirit (drifts up), 3 ice, 4 goo */
  add(t, x, y, z, yaw, s, o = {}) {
    if (this.l.length >= (this.cap || 26) || !this.pool(t)) return false; const c = Math.cos(yaw), n = Math.sin(yaw), px = o.vx || 0, pz = o.vz || 0;
    this.l.push({ t, x, y, z, yaw, S: SCALE[t] * s, a: 0, l: o.l || 1.25, md: o.md || 0, vx: px * c - pz * n, vz: px * n + pz * c, vy: o.vy || 0, k: rnd(0, 9), c: o.c, T: o.T || 0, w: o.wait || 0, cold: o.md === 3 ? 1 : 0, tint: o.tint }); return true;
  }
  clear() { this.l.length = 0; }
  update(dt) {
    for (const t in this.b) this.b[t].n = 0;
    for (let i = this.l.length; i--;) {
      const q = this.l[i], b = this.b[q.t]; if (q.w > 0) q.w -= dt; else q.a += dt; if (q.a >= q.l) { this.l.splice(i, 1); continue; } if (b.n >= MAX) continue; const d = this.d, k = b.n++; d.position.set(q.x, q.y, q.z); d.rotation.set(0, q.yaw, 0); d.scale.setScalar(q.S); d.updateMatrix(); b.m.setMatrixAt(k, d.matrix);
      b.A.setXYZW(k, q.T, clamp(.8 - q.a * 9, 0, 1), 0, 1); const u = q.tint; b.B.setXYZW(k, u ? u.r : 1, u ? u.g : 1, u ? u.b : 1, q.cold); b.S.setXYZW(k, q.a, q.l, q.md, -q.y / q.S); b.V.setXYZW(k, q.vx, q.vy, q.vz, q.k); b.G.setXYZW(k, q.c.r, q.c.g, q.c.b, q.S);
    }
    for (const t in this.b) { const b = this.b[t]; b.m.count = b.n; b.m.visible = b.n > 0; if (b.n) { b.m.instanceMatrix.needsUpdate = true; for (const k of ['A', 'B', 'S', 'V', 'G']) b[k].needsUpdate = true; } }
  }
}
export { HOVER };
