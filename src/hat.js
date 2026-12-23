// The hat: a felt cone on a chain of six springy joints (it lags, whips and flops), crumpled folds that deepen where it bends,
// and a brim of sixteen linked flaps that catch the air. Deformed on the CPU, so the shadow bends too.
import * as THREE from 'three';
import { clamp, TAU, lit, stdMat } from './core.js';
import { FAB, DYE } from './cloth.js';
import { starGeo } from './tik.js';
const NB = 7, HB = [0, .2, .42, .62, .82, 1.0, 1.17], NS = 40, NF = 16, _i = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
/* rest shape: leans back, then the tip droops to the side */
const REST = [[0, 0, 0], [0, .20, -.01], [.02, .41, -.05], [.065, .59, -.12], [.145, .745, -.215], [.255, .835, -.31], [.385, .83, -.375]].map(p => new THREE.Vector3(...p)), D0 = REST.map((p, i) => i ? p.clone().sub(REST[i - 1]) : UP.clone()), L0 = D0.map(d => d.length());
/* rows: [height on the bones, radius, brim 0..1 or -1, side] */
const ROW = []; for (const [b, y] of [[.0, -.014], [.3, -.016], [.62, -.018], [.9, -.018], [1, -.008], [.985, .012], [.8, .016], [.5, .018], [.22, .024], [.06, .038]]) ROW.push([y, .455 + b * .335, b]); for (let i = 0; i <= 26; i++) { const u = i / 26, h = .05 + u * 1.12; ROW.push([h, .462 * Math.pow(1 - u, .80) * (1 - .10 * Math.sin(u * 3.14)) + .026 * (1 - u * .2), -1]); }
ROW.push([1.19, .002, -1]); const NR = ROW.length;
const VP = 'attribute vec3 aT;varying vec3 vT;uniform vec4 uA;';
export class Hat {
  constructor(uA, tint, dy) {
    const n = NR * NS, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.t = new Float32Array(n * 3); this.r = new Float32Array(n); this.y = new Float32Array(n);
    for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const k = j * NS + i, a = i / NS * TAU, [h, r, b] = ROW[j], cr = b < 0 ? Math.exp(-(((h - .47) / .07) ** 2)) * .05 * Math.sin(a * 2 + 1) + Math.exp(-(((h - .66) / .06) ** 2)) * .06 * Math.sin(a * 3 + 2.6) + Math.exp(-(((h - .3) / .06) ** 2)) * .03 * Math.sin(a * 2 + 4) + Math.sin(a * 5 + h * 9) * .008 : 0; this.r[k] = r * (1 + cr) - (b < 0 && h > .25 && h < 1 ? .018 * (.5 + .5 * Math.sin(h * 40)) * (.6 + .4 * Math.sin(a + h * 7)) : 0); this.y[k] = h + (b < 0 ? .02 * Math.sin(a * 2 + h * 11) * clamp((h - .2) * 3, 0, 1) * (1 - h * .6) : 0); this.t[k * 3] = i / NS; this.t[k * 3 + 1] = h; this.t[k * 3 + 2] = b < 0 ? 0 : (j < 5 ? -1 - b : 1 + b); }
    const at = (k, a) => g.setAttribute(k, new THREE.BufferAttribute(a, 3)); at('position', this.p); at('normal', this.q); at('aT', this.t); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const ix = []; for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NS; i++) { const a = j * NS + i, b = j * NS + (i + 1) % NS; ix.push(a, a + NS, b, b, a + NS, b + NS); } g.setIndex(ix);
    this.m = new THREE.Mesh(g, lit(stdMat({ color: tint, envMapIntensity: .4 }), { rim: 1.15, key: 'hat', u: { uA, ...dy }, vp: VP, vm: 'vT=aT;vFl=uA.y;vCold=uA.w;', fp: 'varying vec3 vT;' + DYE + FAB + 'float gM,hH;', pre: `gM=0.;float an=vT.x*6.2832,hy=vT.y;vec3 bc;roughnessFactor=.9;float fz=fuzz(vec2(vT.x*30.,hy*14.));
      if(abs(vT.z)>.5){float b=abs(vT.z)-1.;bc=mix(vec3(.075,.045,.36),vec3(.13,.085,.55),b);if(vT.z<0.)bc=vec3(.050,.028,.21);float e=smoothstep(.955,.975,b);bc=mix(bc,vec3(1.,.55,.14),e);gM=e;float st=smoothstep(.012,.004,abs(b-.88))*step(.4,fract(vT.x*72.))*step(0.,vT.z);bc=mix(bc,vec3(1.,.72,.32),st*.85);hH=twill(vec2(vT.x*150.,b*30.))*.004;}
      else{bc=mix(vec3(.080,.050,.40),vec3(.20,.13,.78),smoothstep(.1,1.15,hy));vec2 g=vec2(vT.x*7.,hy*6.2),id=floor(g+vec2(mod(floor(g.y),2.)*.5,0.));vec2 c=vec2(fract(g.x+mod(id.y,2.)*.5),fract(g.y))-.5;float r1=h11(mod(id.x,7.)*3.7+id.y*11.3);c+=(vec2(r1,h11(r1*91.+3.))-.5)*.4;float s=r1>.45?gstar(c*(1.4+r1)*(hy>.7?.8:1.)):0.;if(r1>.30&&r1<.42)s=smoothstep(.02,-.02,length(c)-.17)*smoothstep(-.02,.02,length(c-vec2(.08,.04))-.15);s*=step(.24,hy)*step(hy,1.02);gM=s;bc=mix(bc,vec3(1.,.60,.17),s);
       /* a patch sewn on by hand */vec2 p=vec2((vT.x-.095)*2.9,hy-.40);p=mat2(.96,.28,-.28,.96)*p;float pd=max(abs(p.x)-.115,abs(p.y)-.095);if(pd<.03){float in_=smoothstep(.006,-.004,pd);bc=mix(bc,mix(vec3(.62,.13,.26),vec3(.80,.24,.34),step(.5,fract((p.x+p.y)*9.)))*(.85+.3*fz),in_);gM*=1.-in_;float sx=step(.5,fract(p.x*22.)),sy=step(.5,fract(p.y*22.));float st=(abs(p.x)>abs(p.y)*1.2?sy:sx)*smoothstep(.022,.014,abs(pd));bc=mix(bc,vec3(1.,.86,.55),st);}
       hH=twill(vec2(vT.x*130.*max(.25,1.-hy*.7),hy*56.))*.004;}
      bc=dye(bc,1.);bc*=.80+.36*fz;roughnessFactor=mix(.9,.42,gM);diffuseColor.rgb*=bc;`, nrm: 'normal=bmp(normal,hH*(1.-gM)+gM*.006);', em: 'totalEmissiveRadiance+=diffuseColor.rgb*gM*.28+uPc*gM*uPw*(.22+1.5*pow(.5+.5*sin(vT.y*8.+vT.x*12.566-uT*3.1),7.));', post: '{float ndv=1.-max(dot(wn,wv),0.);totalEmissiveRadiance+=diffuseColor.rgb*(lc*.55+uRim*.55)*ndv*ndv*hf;}' }));
    this.st = new THREE.Mesh(starGeo(.095), lit(stdMat({ color: tint, envMapIntensity: .8 }), { rig: 1, rim: 1, u: { uA } })); this.m.castShadow = this.st.castShadow = true; for (const o of [this.m, this.st]) { o.frustumCulled = false; o.matrixAutoUpdate = false; } this.m.receiveShadow = false;
    this.X = REST.map(() => new THREE.Vector3()); this.V = REST.map(() => new THREE.Vector3()); this.L = REST.map(() => new THREE.Vector3()); this.Q = REST.map(() => new THREE.Quaternion()); this.sX = new THREE.Vector3(); this.sV = new THREE.Vector3(); this.f = new Float32Array(NF); this.fv = new Float32Array(NF); this.O = new THREE.Vector3(); this.OV = new THREE.Vector3(); this.fresh = true; this.sl = new THREE.Vector3();
  }
  /* M: world matrix of the head's hat bone; wind in world units; air: 0..1 how hard the brim is lifted */
  update(M, S, dt, wx, wz, t, lift, vx, vy, vz) {
    const X = this.X, V = this.V; _i.copy(M).invert(); _a.setFromMatrixPosition(M); if (this.fresh || _a.distanceTo(this.O) > 3) { REST.forEach((p, i) => { X[i].copy(p).applyMatrix4(M); V[i].set(0, 0, 0); }); this.sX.copy(X[NB - 1]).y -= .12 * S; this.sV.set(0, 0, 0); this.O.copy(_a); this.OV.set(0, 0, 0); this.fresh = false; }
    _q.setFromRotationMatrix(_i.clone().invert().scale(_c.setScalar(1 / S))); const dx = _a.x - this.O.x, dy = _a.y - this.O.y, dz = _a.z - this.O.z; this.O.copy(_a);
    if (dt > 1e-4) {
      for (let i = 1; i < NB; i++) { const k = .62 - i * .05; X[i].x += dx * k; X[i].y += dy * k; X[i].z += dz * k; } this.sX.x += dx * .55; this.sX.y += dy * .55; this.sX.z += dz * .55;
      const m = clamp(Math.ceil(dt / .0086), 1, 3), h = dt / m; for (let s = 0; s < m; s++) {
        X[0].copy(REST[0]).applyMatrix4(M); _q2.copy(_q); const w = wx + Math.sin(t * 2.1) * .25;
        for (let i = 1; i < NB; i++) {
          const u = i / (NB - 1), v = V[i], x = X[i]; v.x += (w * u * 2.6 - vx * u * .55) * h; v.z += (wz * u * 2.6 - vz * u * .55) * h; v.y -= 5.2 * u * h; v.multiplyScalar(Math.exp(-(2.2 + 1.2 * (1 - u)) * h)); _b.copy(x); x.addScaledVector(v, h);
          // the joint pulls back to its sewn angle, carried by the joint below
          _a.copy(D0[i]).multiplyScalar(S).applyQuaternion(_q2).add(X[i - 1]); const kk = 1 - Math.exp(-[0, 900, 260, 130, 85, 60, 46][i] * h * (i < 2 ? 1 : 1)); x.lerp(_a, Math.min(1, kk)); _c.subVectors(x, X[i - 1]); const l = _c.length() || 1e-4; _c.multiplyScalar(1 / l); x.copy(X[i - 1]).addScaledVector(_c, L0[i] * S); v.subVectors(x, _b).multiplyScalar(1 / h).clampLength(0, 22);
          _a.copy(D0[i]).normalize().applyQuaternion(_q2); _q2.premultiply(new THREE.Quaternion().setFromUnitVectors(_a, _c));
        }
        const p = this.sX, T = X[NB - 1], R = .13 * S; this.sV.y -= 15 * h; this.sV.x += (w * 1.4 - vx * .3) * h; this.sV.z -= vz * .3 * h; this.sV.multiplyScalar(Math.exp(-1.6 * h)); _b.copy(p); p.addScaledVector(this.sV, h); _c.subVectors(p, T); const l = _c.length() || 1e-4; p.copy(T).addScaledVector(_c, R / l); this.sV.subVectors(p, _b).multiplyScalar(1 / h).clampLength(0, 12);
        /* the brim */
        _c.set(vx, vy, vz).applyQuaternion(_a.set(0, 0, 0) && this.iq(_q)); for (let i = 0; i < NF; i++) { const a = i / NF * TAU, c = Math.cos(a), z = Math.sin(a), hd = (_c.x * c + _c.z * z) * .055, tg = clamp(hd - _c.y * .06 + lift * .35 + Math.sin(t * 5 + i * 1.7) * .02 * Math.min(1, Math.abs(w)), -.42, .5), nb = (this.f[(i + 1) % NF] + this.f[(i + NF - 1) % NF]) * .5; this.fv[i] += ((tg - this.f[i]) * 190 + (nb - this.f[i]) * 240 - this.fv[i] * 9) * h; this.f[i] = clamp(this.f[i] + this.fv[i] * h, -.5, .62); }
      }
    }
    this.mesh(M, S);
  }
  iq(q) { return _q2.copy(q).invert(); }
  mesh(M, S) {
    const L = this.L, Q = this.Q, { p, q, r, y } = this; for (let i = 0; i < NB; i++) L[i].copy(this.X[i]).applyMatrix4(_i); Q[0].identity(); for (let i = 1; i < NB; i++) { _a.subVectors(L[i], L[i - 1]).normalize(); const pq = Q[i - 1]; _b.copy(UP).applyQuaternion(pq); Q[i].copy(pq).premultiply(_q2.setFromUnitVectors(_b, _a)); }
    let j0 = -1; const C = _a, A = _b, T = _c, ax = new THREE.Vector3(), az = new THREE.Vector3(), qq = _q;
    for (let j = 0; j < NR; j++) {
      const [h, R, b] = ROW[j]; if (b >= 0) { for (let i = 0; i < NS; i++) { const k = (j * NS + i) * 3, a = i / NS * TAU, f = i / NS * NF, i0 = Math.floor(f), w = f - i0, s = w * w * (3 - 2 * w), v = this.f[i0 % NF] * (1 - s) + this.f[(i0 + 1) % NF] * s, bb = Math.pow(b, 1.45), rr = r[j * NS + i] * (1 + .035 * Math.sin(a * 3 + 1.2) * b), dn = -.10 * bb + .045 * Math.sin(a * 3 + .6) * bb + .03 * Math.sin(a * 5 + 2) * bb - Math.max(0, Math.sin(a)) * .02 * bb; p[k] = Math.cos(a) * (rr - Math.abs(v) * .06 * bb); p[k + 2] = Math.sin(a) * (rr - Math.abs(v) * .06 * bb); p[k + 1] = h + .03 + dn + v * .34 * bb; } continue; }
      for (let i = 0; i < NS; i++) {
        const k = j * NS + i, hh = clamp(y[k], 0, 1.17); let s = 1; while (s < NB - 1 && hh > HB[s]) s++; const u = clamp((hh - HB[s - 1]) / (HB[s] - HB[s - 1]), 0, 1), us = u * u * (3 - 2 * u); C.lerpVectors(L[s - 1], L[s], u); // round the elbow of every joint
        if (s < NB - 1 && u > .5) { const e = (u - .5) * .5; C.addScaledVector(A.subVectors(L[s + 1], L[s]).sub(T.subVectors(L[s], L[s - 1])), e * e * .5); } else if (s > 1 && u < .5) { const e = (.5 - u) * .5; C.addScaledVector(A.subVectors(L[s], L[s - 1]).sub(T.subVectors(L[s - 1], L[s - 2])), e * e * .5); }
        qq.slerpQuaternions(u < .5 ? Q[Math.max(0, s - 1)] : Q[s], u < .5 ? Q[s] : Q[Math.min(NB - 1, s + 1)], u < .5 ? u + .5 : u - .5); const a = i / NS * TAU; ax.set(Math.cos(a) * r[k], 0, Math.sin(a) * r[k]).applyQuaternion(qq); p[k * 3] = C.x + ax.x; p[k * 3 + 1] = C.y + ax.y; p[k * 3 + 2] = C.z + ax.z;
      }
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const o = (j * NS + i) * 3, l = (j * NS + (i + NS - 1) % NS) * 3, n = (j * NS + (i + 1) % NS) * 3, u = (Math.max(0, j - 1) * NS + i) * 3, d = (Math.min(NR - 1, j + 1) * NS + i) * 3, x1 = p[n] - p[l], y1 = p[n + 1] - p[l + 1], z1 = p[n + 2] - p[l + 2], x2 = p[d] - p[u], y2 = p[d + 1] - p[u + 1], z2 = p[d + 2] - p[u + 2]; let x = y2 * z1 - z2 * y1, yy = z2 * x1 - x2 * z1, z = x2 * y1 - y2 * x1; const m = Math.sqrt(x * x + yy * yy + z * z) || 1; q[o] = x / m; q[o + 1] = yy / m; q[o + 2] = z / m; }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.sl.copy(this.sX).applyMatrix4(_i); A.subVectors(L[NB - 1], this.sl).normalize(); this.st.matrix.compose(this.sl, _q.setFromUnitVectors(UP, A), T.setScalar(1)); this.tip = this.X[NB - 1];
  }
}
