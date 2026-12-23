// Warnings on the floor: one language for every guardian. Dark-backed red fill creeps from the source to the edge, the rim is bright, the blow itself flashes white-hot.
import * as THREE from 'three';
import { U, NOISE, X, Z, rnd, clamp, TAU, col as C, damp } from './core.js';
import { G as GT, SHEET } from './fx.js';
import { BU } from './bossmat.js';
const MAX = 48;
export class Tele {
  constructor(scene) {
    const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); for (const k of ['iA', 'iB', 'iC']) g.setAttribute(k, this[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
    /* iA: x, z, angle, shape (0 circle, 1 lane, 2 cone, 3 running ring, 4 sign, 5 wash) · iB: size along, size across, progress, heat · iC: extra (half angle | width | sign), gap, alpha, - */
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, uniforms: U,
      vertexShader: `attribute vec4 iA,iB,iC;varying vec2 p;flat out vec4 a,b,c;void main(){a=iA;b=iB;c=iC;vec2 q=position.xy;if(iA.w>.5&&iA.w<1.5)q=vec2((q.x*.5+.5)*(iB.x+.6)-.3,q.y*(iB.y+.3));else q*=iB.x+(iA.w>2.5&&iA.w<3.5?iC.x+.9:.4);p=q;float s=sin(iA.z),k=cos(iA.z);gl_Position=projectionMatrix*viewMatrix*vec4(iA.x+q.x*k-q.y*s,.07,iA.y+q.x*s+q.y*k,1.);}`,
      fragmentShader: `varying vec2 p;flat in vec4 a,b,c;uniform float uT;${NOISE}
      float star(vec2 q,float r){float n=atan(q.x,q.y),s=1.2566;n=mod(n+s*.5,s)-s*.5;vec2 v=length(q)*vec2(sin(abs(n)),cos(n));vec2 A=vec2(0.,r),B=vec2(sin(.6283),cos(.6283))*r*.44,e=B-A,w=v-A;float d=length(w-e*clamp(dot(w,e)/dot(e,e),0.,1.));return e.x*w.y-e.y*w.x<0.?-d:d;}
      void main(){float R=b.x,k=b.z,h=b.w,l=length(p),d,fill=0.,mk=0.,ar=c.z;vec3 red=vec3(1.,.13,.05),rim=vec3(1.,.42,.16);
      if(a.w<.5){d=l-R;fill=smoothstep(R*k+.05,R*k-.05,l);mk=smoothstep(.05,.0,abs(l-R*k))*.8+smoothstep(.06,.02,abs(l-R*.55))*.25*step(.5,fract(atan(p.y,p.x)*1.9099+uT*.3));}
      else if(a.w<1.5){vec2 q=vec2(max(-p.x,p.x-R),abs(p.y)-b.y);d=max(q.x,q.y);fill=step(p.x,R*k);float ch=fract((p.x-abs(p.y)*.6)*.55-uT*1.7);mk=smoothstep(.0,.12,ch)*smoothstep(.42,.3,ch)*.35+smoothstep(.12,0.,abs(p.x-R*k))*.8;}
      else if(a.w<2.5){float n=abs(atan(p.y,p.x))-c.x;d=max(l-R,l*sin(clamp(n,-1.5,1.5)));fill=step(l,R*k);mk=smoothstep(.12,0.,abs(l-R*k))*.8+smoothstep(.0,.2,fract(l*.5-uT*1.4))*smoothstep(.5,.3,fract(l*.5-uT*1.4))*.25;}
      else if(a.w<3.5){float n=abs(atan(p.y,p.x));float w=c.x;d=abs(l-R)-w;if(c.y>0.)d=max(d,l*sin(clamp(c.y-n,-1.5,1.5)));float gl=c.y>0.?smoothstep(.12,.0,abs(l-R))*step(n,c.y)*(.5+.5*sin(uT*9.)):0.;float t=vn(vec2(atan(p.y,p.x)*7.,uT*5.));float body=smoothstep(.02,-.1,d);float hs=mix(.35+.3*k,1.,h);vec3 o=mix(red,vec3(1.,.55,.18),h)*body*hs*(.75+.5*t)+vec3(1.,.8,.5)*smoothstep(.1,0.,abs(d))*hs+vec3(.5,1.6,1.)*gl;gl_FragColor=vec4(o*ar,(body*.5+gl*.2)*ar);return;}
      else if(a.w<4.5){d=l-R;vec2 q=vec2(p.x,-p.y);float s;vec3 cl;if(c.x<.5){cl=vec3(1.,.62,.12);float n=atan(q.y,q.x);s=min(l-R*.3,max(abs(l-R*.5)-R*.12,abs(sin(n*4.))*l-.07));}else if(c.x<1.5){cl=vec3(.25,.66,1.);s=max(l-R*.6,R*.52-length(q-vec2(R*.3,R*.06)));}else{cl=vec3(.72,.36,1.);s=star(q,R*.68);}
        float in_=smoothstep(.03,-.03,d),sy=smoothstep(.03,-.03,s),run=step(fract(atan(p.x,p.y)/6.28318+.5),1.-k);float rg=smoothstep(.09,.03,abs(d+.1));float dk=in_*.6;gl_FragColor=vec4((cl*(in_*.16+sy*1.5+rg*(run*1.6+.25)+smoothstep(.5,0.,d)*step(0.,d)*.25*(.6+.4*sin(uT*5.))))*ar,max(dk,sy*.9)*ar);return;}
      else{d=l-R;float n=vn(p*.8+uT*.4);gl_FragColor=vec4(red*(.16+.12*n)*k*ar*smoothstep(0.,-3.,d),.12*k*ar);return;}
      float in_=smoothstep(.03,-.03,d);if(d>.35)discard;float e=smoothstep(.085,.03,abs(d+.05)),out_=smoothstep(.3,0.,d)*step(0.,d);float pulse=.85+.15*sin(uT*(8.+14.*k));
      vec3 o=red*in_*(.1+fill*(.34+.3*k)*pulse)+rim*(e*1.35+mk*in_)+red*out_*.3;float al=in_*(.26+.2*fill)+e*.5+out_*.12;
      if(h>0.){o=mix(o,vec3(1.5,.5,.12)*in_*(.35+.5*vn(p*1.7+uT*3.))+vec3(1.9,1.35,.8)*e,h);al=mix(al,in_*.4+e*.4,h);}
      gl_FragColor=vec4(o*ar,al*ar);}` });
    const o = this.m = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; o.layers.set(1); scene.add(o); this.n = 0;
  }
  put(s, x, z, a, L, w, k, hot, c = 0, gap = 0, al = 1) { if (this.n >= MAX) return; const i = this.n++; this.iA.setXYZW(i, x, z, a, s); this.iB.setXYZW(i, L, w, k, hot); this.iC.setXYZW(i, c, gap, al, 0); }
  flush() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; for (const a of [this.iA, this.iB, this.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } this.n = 0; }
}
const KC = { root: '#7dd850', whip: '#ff86b0', cage: '#ff5a90', tent: '#5ab8ff', ink: '#5a6cff', paw: '#ffc060', stab: '#c88cff', swoop: '#a8b0ff', dash: '#ff3050', charge: '#ffd890', dial: '#ffb050', shout: '#ffd070', swing: '#ffc070', bell: '#ff5070', egg: '#ffd060', slam: '#ffc880', axe: '#9ae0ff' };
export const TELE = {
  /* warnings of this frame */
  teleDraw(S, al, t, sdt) {
    const T = this.tele, lm = this.lm; for (const q of S.tel || []) {
      const n = q.t + al; if (n < 0) continue; const k = clamp(n / q.T, 0, 1), hot = n >= q.T ? clamp(1 - (n - q.T) / Math.max(q.on, 6) * .75, .15, 1) : 0, x = q.fol ? X(q.e.x) : X(q.x), z = q.fol ? Z(q.e.y) : Z(q.y), ap = Math.min(1, n / 5);
      if (q.safe !== undefined) { T.put(4, x, z, 0, q.r / 10, 0, Math.min(1, n / (q.T - 20)), 0, q.sym, 0, ap); lm.add(x, z, 3.4, ['#ffb040', '#6ab8ff', '#c080ff'][q.sym], .9); continue; }
      if (q.s === 'w') { const R = (q.r0 + Math.max(0, n - q.T) * q.v) / 10, end = q.v > 0 ? clamp((q.R / 10 - R) / 2, 0, 1) : clamp((R - q.R / 10) / .6, 0, 1); T.put(3, x, z, q.a || 0, R, 0, k, n >= q.T ? 1 : 0, q.w / 10, q.g || 0, ap * end); if (n >= q.T && sdt > 0) { const thorn = q.k === 'cage', c = thorn ? '#ff5a90' : '#ffb060'; for (let i = 0; i < 3; i++) { const a = rnd(0, TAU); if (q.g && Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) < q.g) continue; const px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; if (Math.random() < .5) this.fx.sparks(px, .15, pz, 1, c, 3, { g: 7, up: 1.3 }); if (thorn && Math.random() < .5) this.fx.debris(px, pz, 1, '#7a2a48', 3); } } lm.add(x, z, R + 1.5, '#ff6a30', .35 * end); continue; }
      if (q.s === 'c') { T.put(0, x, z, 0, q.r / 10, 0, k, hot, 0, 0, ap); lm.add(x, z, q.r / 10 * 1.5, '#ff4020', .35 + .5 * k); } else if (q.s === 'l') T.put(1, x, z, q.a, q.len / 10, q.w / 10, k, hot, 0, 0, ap); else T.put(2, x, z, q.a, q.r / 10, 0, k, hot, q.h, 0, ap);
      if (q.egg && !hot) { const b = Math.min(1, n / 14), w = Math.sin(n * (.25 + .5 * k)) * .12 * k; this.foes.add(9, x, Math.max(0, (1 - b) * 5), z, w * 2, .62 * (1 + .2 * k * Math.abs(Math.sin(n * .3))), { T: t * 6, roll: w, flash: k > .7 ? (Math.sin(n * .9) * .5 + .5) * .5 : 0 }); this.fx.gr.put(GT.shade, x, z, .7, 0, 0, 0, 0, .5); }
    }
  },
  /* the blow lands */
  telHit(q) {
    const f = this.fx, x = X(q.x), z = Z(q.y), c = KC[q.k] || '#ffb060', cs = Math.cos(q.a || 0), sn = Math.sin(q.a || 0);
    if (q.s === 'c') { const r = q.r / 10, big = q.big ? 1.5 : 1; f.ground(GT.ring, x, z, .4, r * 1.35, c, 1.2, .4); if (!q.big) f.kick(x, z, .8, { out: 1 }); f.debris(x, z, Math.round(6 * big), '#6a6488', 5); f.sparks(x, .3, z, Math.round(14 * big), c, 7, { g: 9, up: 1.4 }); f.light(x, z, r * 2.2, c, 1.3 * big, .28); f.dec.put(x, z, r * .75, .6, 0, 0); if (q.k === 'egg') f.explode(x, z, r); if (q.big) this.stomp(q.x, q.y, Math.min(20, q.r)); if (q.k === 'ink') f.splash(x, z, 1.2, 1.4); }
    else if (q.s === 'l') { const L = q.len / 10, n = Math.min(12, Math.ceil(L / 1.5)); for (let i = 1; i <= n; i++) { const u = i / n * L, px = x + cs * u, pz = z + sn * u; if (Math.abs(px) > 11 * this.fs || Math.abs(pz) > 18 * this.fs) break; if (q.k === 'root' || q.k === 'tent') { this.spike(px * 10 + this.G.W / 2, pz * 10 + this.G.H / 2, q.k === 'root' ? 4 : 3); } else { f.sparks(px, .2, pz, 4, c, 5, { g: 8, up: 1.2 }); if (i % 2) f.kick(px, pz, .6); } } f.light(x + cs * L * .4, z + sn * L * .4, 5, c, 1.2, .25); if (q.k === 'stab') f.ground(GT.wave, x, z, .4, 2.4, c, 1, .3); }
    else if (q.s === 'k') { const R = q.r / 10; for (let i = 0; i < 26; i++) { const a = q.a + rnd(-q.h, q.h), u = rnd(.5, R * .8); f.sparks(x + Math.cos(a) * u, .6, z + Math.sin(a) * u, 1, c, 6, { dir: Math.atan2(Math.cos(a), Math.sin(a)), b: .4 }); } for (let i = 1; i < 4; i++) f.haze.push({ x: x + cs * R * i * .2, z: z + sn * R * i * .2, r: .5 + i * .2, a: .16, l: .35, m: .35 }); f.light(x + cs * R * .4, z + sn * R * .4, R * .8, c, 1.3, .3); if (q.k === 'dial') for (let i = 1; i < 7; i++) f.kick(x + cs * R * i / 7, z + sn * R * i / 7, .7); }
  },
  riddle(e, ok, q) { const f = this.fx, x = X(e.x), z = Z(e.y), c = ok ? '#ffe08a' : '#ff5038'; f.ground(GT.ring, X(q.x), Z(q.y), .5, ok ? 4 : 14, c, 1.4, .7); f.light(X(q.x), Z(q.y), 9, c, 1.6, .5); f.sparks(x, 2, z, 40, c, 8); if (!ok) for (let i = 0; i < 10; i++) f.kick(rnd(-8, 8), rnd(-10, 10), 1); },
  /* the look of a duelist: wind-up glows red, an open one glows gold with stars over its head; returns pose offsets */
  duel(e, x, z, t, sdt, q) {
    const wd = e.wd || 0, sk = e.sk || 0, up = e.up || 0, od = e.tired > 0, D = e._d || (e._d = { wd: 0, sk: 0, od: 0 }); D.wd = damp(D.wd, wd, 18, sdt); D.sk = sk > D.sk ? sk : damp(D.sk, sk, 14, sdt); D.od = damp(D.od, od ? 1 : 0, 7, sdt); D.up = damp(D.up || 0, up, 26, sdt);
    q.y += D.up * 3.4; q.sq += -.17 * D.wd * (1 - Math.min(1, D.up)) + .2 * D.sk - .1 * D.od + Math.sin(t * 2.6) * .035 * D.od; q.pitch += -.24 * D.wd + .34 * D.sk + .26 * D.od; q.roll += Math.sin(t * 46) * .03 * D.wd * D.wd + Math.sin(t * 1.7) * .12 * D.od; if (e.mv) q.act = Math.max(D.wd, D.sk); else if (od) q.act = 0;
    const g = this.G; if (e === g.lead || !g.lead || g.lead.type !== e.type) this.duelGlow(e, D.od, D.wd, t);
    if (od) this.stars(x, q.y, z, t, e);
  },
  /* magic about the hero: the star of the hat and the lantern draw light in the air, runes wake up around him as the run grows */
  heroAura(S, h, la, t, sdt, hx, hz, play) {
    const f = this.fx, st = this.tik.hat && this.tik.hat.sX, lp = this.tik.lanP, A = this.hA || (this.hA = { a: [], b: [] }), P = clamp((this.pw - .3) / .45, 0, 1); if (!st || h.dead > .3) { A.a.length = A.b.length = 0; return; }
    if (sdt > 0) for (const [L, p, n] of [[A.a, st, 15], [A.b, lp, 11]]) { if (L.length && Math.hypot(L[0] - p.x, L[2] - p.z) > 6) L.length = 0; L.unshift(p.x, p.y, p.z); if (L.length > n * 3) L.length = n * 3; }
    const mv = clamp(h.run + h.dash, 0, 1.4); if (A.a.length > 9) f.rb.add(A.a, u => .085 * (1 - u) * (.6 + mv), C('#ffcf5a'), u => (1 - u) * (.35 + 1.3 * mv)); if (A.b.length > 9) f.rb.add(A.b, u => .13 * (1 - u) * (.4 + mv), C(la.b), u => (1 - u) * (.2 + 1.1 * mv));
    f.sp.glow(st.x, st.y, st.z, .34 + .06 * Math.sin(t * 5), C('#ffd060'), .7 + .4 * P); if (Math.random() < sdt * (2 + 12 * mv)) f.add({ t: 0, x: st.x, y: st.y, z: st.z, vx: rnd(-.3, .3), vy: rnd(-.5, .1), vz: rnd(-.3, .3), g: .7, d: .5, l: rnd(.5, 1), s: .035, c: C('#ffe08a'), b: 3.4, tr: .02 });
    if (P > .25 && play) { const n = P > .75 ? 5 : P > .5 ? 4 : 3, k = (P - .25) / .75, c = C(la.b); f.gr.put(GT.seal, hx, hz, 1.25 + .3 * k, 0, c.r * .7, c.g * .7, c.b * .7, .22 + .28 * k, 1, 0, 1.4); for (let i = 0; i < n; i++) { const a = t * 1.5 + i / n * TAU, x = hx + Math.cos(a) * 1.02, z = hz + Math.sin(a) * 1.02, y = .75 + Math.sin(t * 2.4 + i * 2) * .18; f.kit.put('star4', x, y, z, 0, t * 2 + i, 0, .2 + .1 * k); f.sp.glow(x, y, z, .2, c, .7); } }
    if (h.dash > .4 && Math.random() < sdt * 60) f.sparks(hx, .5, hz, 1, la.b, 3);
  },
  /* the toll: a great bell of light swings over the hero, its tongue strikes twice, then it rings itself to pieces */
  tollStart(x, z) {
    if (!this.tb) {
      const P = [[.0, 1.30], [.16, 1.29], [.42, 1.22], [.60, 1.02], [.66, .70], [.72, .30], [.84, -.08], [1.06, -.36], [1.16, -.44], [1.12, -.50], [.98, -.42], [.76, -.10]].map(q => new THREE.Vector2(q[0], q[1])), g = new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(44), 56);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, a: { value: 1 }, uT: U.uT }, vertexShader: 'varying vec3 n,p,o;void main(){o=position;vec4 w=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=w.xyz;gl_Position=projectionMatrix*w;}',
        fragmentShader: `varying vec3 n,p,o;uniform float k,a,uT;${NOISE}void main(){float f=1.-abs(dot(normalize(n),normalize(-p)));float an=atan(o.x,o.z);float bd=smoothstep(.030,.012,abs(o.y+.30))+smoothstep(.024,.010,abs(o.y-.80))+smoothstep(.024,.010,abs(o.y-.92));float mk=smoothstep(.86,.97,cos(an*12.))*smoothstep(.10,.07,abs(o.y-.02));float sw=pow(.5+.5*sin(o.y*9.-uT*13.),8.);float ds=vn(vec2(an*5.,o.y*6.+3.));float gone=smoothstep(k-.12,k+.02,ds);float ed=smoothstep(.10,.0,abs(ds-k))*step(.02,k);vec3 c=vec3(1.5,.86,.26)*(pow(f,1.7)*1.5+.10)+vec3(1.7,1.15,.5)*(bd*.75+mk*.9+sw*.16)+vec3(2.2,1.5,.7)*ed*1.6;gl_FragColor=vec4(c*a*gone,1.);}` });
      const o = this.tb = new THREE.Group(), b = new THREE.Mesh(g, m), t = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10).scale(1, 1.25, 1).translate(0, -1.62, 0), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, depthTest: false, blending: THREE.AdditiveBlending })), rod = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.5, 6).translate(0, -.8, 0), t.material); const tg = new THREE.Group(); tg.position.y = 1.15; tg.add(t, rod); o.add(b, tg); o.bm = m; o.tg = tg; o.traverse(q => { q.frustumCulled = false; q.renderOrder = 6; q.layers.set(1); }); this.scene.add(o);
    }
    this.tq = { x, z, t: 0 };
  },
  tollTick(dt, hx, hz) {
    const q = this.tq, o = this.tb; if (!o) return; if (!q) { o.visible = false; return; } q.t += dt; const t = q.t, D = 1.25; if (t > D) { this.tq = null; o.visible = false; return; }
    const inn = Math.min(1, t / .13), s = 2.7 * (1 - Math.pow(1 - inn, 3)) * (1 + .10 * Math.exp(-t * 7) * Math.sin(t * 46)), w = Math.sin(t * 10.5) * .42 * Math.exp(-t * 1.1); o.visible = true; o.position.set(hx, 4.6 + t * .6, hz - .9); o.scale.setScalar(s * (1 + t * .10)); o.rotation.set(-.12, t * .5, w); o.tg.rotation.z = -Math.sin(t * 10.5 - .9) * .75 * Math.exp(-t * .8); o.bm.uniforms.k.value = Math.max(0, (t - .62) / (D - .62)) * 1.1; o.bm.uniforms.a.value = .95; o.tg.children[0].material.opacity = Math.max(0, 1 - Math.max(0, t - .6) * 2.2);
    if (t > .6 && Math.random() < dt * 90) this.fx.sparks(hx + rnd(-1.6, 1.6), 4 + rnd(-.6, 1.6), hz - .5, 1, '#ffd890', 4, { g: 2.5, b: 1.4 });
  },
  duelGlow(e, od, wd, t) { BU.uRg.value.set(...(od > .02 ? [1.5, 1, .35] : [1.9, .28, .12]), od > .02 ? (.55 + .3 * Math.sin(t * 8)) * od : wd * wd * 1.1); BU.uHit.value = (e.flash || 0) / 4 * (e.fk ?? 1) * .55; },
  stars(x, y, z, t, e) { const f = this.fx, k = Math.min(1, e.tired / 12), hh = y + ({ 7: 3.3, 8: 2.8, 12: 2.1, 13: 2.8, 25: 3.3, 29: 3, 35: 2.9, 38: 3, 39: 3.9, 3: 5.2 }[e.type] || 3); for (let i = 0; i < 5; i++) { const a = t * 3.2 + i * TAU / 5; f.kit.put('star4', x + Math.cos(a) * .95, hh + Math.sin(a * 2) * .1, z + Math.sin(a) * .5, 0, t * 3 + i, 0, .42 * k); f.sp.glow(x + Math.cos(a) * .95, hh, z + Math.sin(a) * .5, .32, C('#ffd860'), .8 * k); } f.gr.put(GT.cd, x, z, (e.r || 10) / 10 * 1.9, 0, 2.2, 1.55, .5, .95, e.tm ? e.tired / e.tm : 1); this.lm.add(x, z, 4.4, '#ffd070', .9 * k); }
};
