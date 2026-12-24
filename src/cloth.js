// Real cloth for the hero: position-based dynamics on a small grid (a cape or a closed skirt), drawn twice as fine through Catmull-Rom.
// Pins follow the body, legs and torso push the fabric out, air resists along the normal, so folds appear by themselves.
import * as THREE from 'three';
import { lit, stdMat, clamp, NOISE } from './core.js';
const v3 = new THREE.Vector3();
export class Cloth {
  /* nx columns, ny rows; rest(i,j) -> local rest point; o: loop, give (extra width for folds), bend, drag, air */
  constructor(nx, ny, rest, o = {}) {
    this.nx = nx; this.ny = ny; this.o = { give: 1.06, bend: .12, drag: 1.4, air: 5, ...o }; const lp = this.lp = !!o.loop, n = this.n = nx * ny; this.R = new Float32Array(n * 3); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.R.set(rest(i, j), (j * nx + i) * 3);
    this.X = new Float32Array(n * 3); this.P = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.pin = new Float32Array(nx * 3); this.pin0 = new Float32Array(nx * 3); const A = [], L = [], K = [], R = this.R, id = (i, j) => j * nx + (lp ? (i + nx) % nx : i), add = (a, b, k, g = 1) => { A.push(a, b); L.push(Math.hypot(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]) * g); K.push(k); };
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { add(id(i, j - 1), id(i, j), 1); if (lp || i < nx - 1) { add(id(i, j), id(i + 1, j), .9, this.o.give); add(id(i, j - 1), id(i + 1, j), .3); add(id(i + 1, j - 1), id(i, j), .3); } if (j > 1) add(id(i, j - 2), id(i, j), this.o.bend); if (lp || i < nx - 2) add(id(i, j), id(i + 2, j), this.o.bend * .6, this.o.give); }
    this.A = new Uint16Array(A); this.L = new Float32Array(L); this.K = new Float32Array(K); this.tl = new Float32Array(n); for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const a = id(i, j) * 3, b = id(i, j - 1) * 3; this.tl[id(i, j)] = this.tl[id(i, j - 1)] + Math.hypot(R[a] - R[b], R[a + 1] - R[b + 1], R[a + 2] - R[b + 2]); }
    const ux = this.ux = lp ? nx * 2 : nx * 2 - 1, uy = this.uy = ny * 2 - 1, m = ux * uy, g = this.g = new THREE.BufferGeometry(); this.H = new Float32Array(ux * ny * 3); this.p = new Float32Array(m * 3); this.q = new Float32Array(m * 3); this.t = new Float32Array(m * 3);
    for (let j = 0; j < uy; j++) for (let i = 0; i < ux; i++) { const k = (j * ux + i) * 3; this.t[k] = i / (lp ? ux : ux - 1); this.t[k + 1] = j / (uy - 1); this.t[k + 2] = 1; }
    const at = (k, a) => g.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage)); at('position', this.p); at('normal', this.q); at('aT', this.t); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m * 3).fill(1), 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(m * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const ix = []; for (let j = 0; j < uy - 1; j++) for (let i = 0; i < (lp ? ux : ux - 1); i++) { const a = j * ux + i, b = j * ux + (i + 1) % ux; ix.push(a, a + ux, b, b, a + ux, b + ux); } g.setIndex(ix); this.bx = this.by = this.bz = this.yw = 0; this.fresh = true;
  }
  /* put everything back to the rest shape */
  reset(M) { for (let i = 0; i < this.n; i++) { v3.fromArray(this.R, i * 3).applyMatrix4(M).toArray(this.X, i * 3); } this.P.set(this.X); this.V.fill(0); this.pin0.set(this.X.subarray(0, this.nx * 3)); this.fresh = false; }
  /* M: world matrix of the body, S: scale, C: capsules [ax,ay,az,ar,bx,by,bz,br]…, w: wind, vel: how fast the body moves */
  step(dt, M, S, yaw, C, floor, wx, wy, wz) {
    const { X, P, V, N, nx, n, A, L, K, o, pin, pin0 } = this, e = M.elements; for (let i = 0; i < nx; i++) v3.fromArray(this.R, i * 3).applyMatrix4(M).toArray(pin, i * 3);
    let dx = e[12] - this.bx, dy = e[13] - this.by, dz = e[14] - this.bz, da = yaw - this.yw; da -= Math.round(da / 6.2832) * 6.2832; if (this.fresh || Math.hypot(dx, dy, dz) > 3) { this.reset(M); dx = dy = dz = da = 0; } this.bx = e[12]; this.by = e[13]; this.bz = e[14]; this.yw = yaw; if (dt < 1e-4) return;
    // most of the travel is shared with the body, the rest is left for inertia: the cloth trails but never tears off
    const sp = Math.hypot(dx, dz) / dt, ki = 1 - Math.min(.42, 3.4 / Math.max(sp, 1)), kr = 1 - Math.min(.55, 3.2 / Math.max(Math.abs(da) / dt, 1)), c = Math.cos(da * kr), s = Math.sin(da * kr), ox = e[12] - dx, oz = e[14] - dz;
    for (let i = nx; i < n; i++) { const k = i * 3, x = X[k] - ox, z = X[k + 2] - oz, a = V[k], b = V[k + 2]; X[k] = ox + x * c + z * s + dx * ki; X[k + 1] += dy * .7; X[k + 2] = oz + z * c - x * s + dz * ki; V[k] = a * c + b * s; V[k + 2] = b * c - a * s; }
    const m = clamp(Math.ceil(dt / .0086), 1, 3), h = dt / m, dr = Math.exp(-o.drag * h), G = -13.5 * S * h, air = Math.min(1, o.air * h); wx -= dx / dt * .3; wz -= dz / dt * .3; wy -= dy / dt * .3;
    for (let q = 1; q <= m; q++) {
      for (let k = 0; k < nx * 3; k++) X[k] = pin0[k] + (pin[k] - pin0[k]) * q / m;
      for (let k = nx * 3; k < n * 3; k += 3) { const f = ((wx - V[k]) * N[k] + (wy - V[k + 1]) * N[k + 1] + (wz - V[k + 2]) * N[k + 2]) * air; V[k] = (V[k] + N[k] * f) * dr; V[k + 1] = (V[k + 1] + N[k + 1] * f) * dr + G; V[k + 2] = (V[k + 2] + N[k + 2] * f) * dr; P[k] = X[k]; P[k + 1] = X[k + 1]; P[k + 2] = X[k + 2]; X[k] += V[k] * h; X[k + 1] += V[k + 1] * h; X[k + 2] += V[k + 2] * h; }
      for (let it = 0; it < 4; it++) {
        for (let u = 0, l = L.length; u < l; u++) { const a = A[u * 2] * 3, b = A[u * 2 + 1] * 3, x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-5, pa = a < nx * 3, r = L[u] * S; let f = (d - r) / d * K[u]; if (d < r) f *= .55; f *= pa ? 1 : .5; if (!pa) { X[a] += x * f; X[a + 1] += y * f; X[a + 2] += z * f; } X[b] -= x * f; X[b + 1] -= y * f; X[b + 2] -= z * f; }
        if (it & 1) for (let k = nx * 3; k < n * 3; k += 3) {
          for (let u = 0; u < C.length; u += 8) { const ax = C[u], ay = C[u + 1], az = C[u + 2], bx = C[u + 4] - ax, by = C[u + 5] - ay, bz = C[u + 6] - az, x = X[k] - ax, y = X[k + 1] - ay, z = X[k + 2] - az, w = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz + 1e-6), 0, 1), r = C[u + 3] + (C[u + 7] - C[u + 3]) * w, px = x - bx * w, py = y - by * w, pz = z - bz * w, d = px * px + py * py + pz * pz; if (d < r * r) { const l = Math.sqrt(d) || 1e-4, f = (r - l) / l; X[k] += px * f; X[k + 1] += py * f; X[k + 2] += pz * f; } }
          if (X[k + 1] < floor) X[k + 1] = floor;
        }
      }
      for (let i = nx; i < n; i++) { const k = i * 3, a = (i % nx) * 3, x = X[k] - X[a], y = X[k + 1] - X[a + 1], z = X[k + 2] - X[a + 2], d = Math.sqrt(x * x + y * y + z * z), r = this.tl[i] * S * 1.04; if (d > r) { const f = r / d; X[k] = X[a] + x * f; X[k + 1] = X[a + 1] + y * f; X[k + 2] = X[a + 2] + z * f; } if (o.lim !== undefined) { const t = X[a + 1] - this.tl[i] * S * o.lim; if (X[k + 1] > t && t > floor) X[k + 1] = t; } /* a hem may fly out, but never over the belt or the head */ V[k] = clamp((X[k] - P[k]) / h, -14, 14); V[k + 1] = clamp((X[k + 1] - P[k + 1]) / h, -14, 14); V[k + 2] = clamp((X[k + 2] - P[k + 2]) / h, -14, 14); }
    }
    pin0.set(pin);
  }
  /* the smooth surface, its normals and how deep every point sits in a fold */
  mesh() {
    const { X, N, H, p, q, t, nx, ny, ux, uy, lp } = this, g = this.g.attributes;
    for (let j = 0; j < ny; j++) for (let i = 0; i < ux; i++) { const o = (j * ux + i) * 3, a = i >> 1; if (!(i & 1)) { const b = (j * nx + a) * 3; H[o] = X[b]; H[o + 1] = X[b + 1]; H[o + 2] = X[b + 2]; continue; } const w = k => (j * nx + (lp ? (k + nx) % nx : clamp(k, 0, nx - 1))) * 3, b = w(a - 1), c = w(a), d = w(a + 1), e = w(a + 2); for (let k = 0; k < 3; k++) H[o + k] = (X[c + k] + X[d + k]) * .5625 - (X[b + k] + X[e + k]) * .0625; }
    for (let j = 0; j < uy; j++) { const a = j >> 1, r = k => clamp(k, 0, ny - 1) * ux * 3, b = r(a - 1), c = r(a), d = r(a + 1), e = r(a + 2), o = j * ux * 3; for (let k = 0; k < ux * 3; k++) p[o + k] = j & 1 ? (H[c + k] + H[d + k]) * .5625 - (H[b + k] + H[e + k]) * .0625 : H[c + k]; }
    for (let j = 0; j < uy; j++) for (let i = 0; i < ux; i++) {
      const o = (j * ux + i) * 3, l = (j * ux + (lp ? (i + ux - 1) % ux : Math.max(0, i - 1))) * 3, r = (j * ux + (lp ? (i + 1) % ux : Math.min(ux - 1, i + 1))) * 3, u = (Math.max(0, j - 1) * ux + i) * 3, d = (Math.min(uy - 1, j + 1) * ux + i) * 3, ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]; let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const m = Math.sqrt(x * x + y * y + z * z) || 1; x /= m; y /= m; z /= m; q[o] = x; q[o + 1] = y; q[o + 2] = z;
      const w = Math.sqrt(ax * ax + ay * ay + az * az) || 1, cv = ((p[l] + p[r]) * .5 - p[o]) * x + ((p[l + 1] + p[r + 1]) * .5 - p[o + 1]) * y + ((p[l + 2] + p[r + 2]) * .5 - p[o + 2]) * z; t[o + 2] += (clamp(1 - cv / w * 5, .3, 1.25) - t[o + 2]) * .5;
      if (!(i & 1) && !(j & 1)) { const k = ((j >> 1) * nx + (i >> 1)) * 3; N[k] = x; N[k + 1] = y; N[k + 2] = z; }
    }
    g.position.needsUpdate = g.normal.needsUpdate = g.aT.needsUpdate = true;
  }
}

/* threads: a height for the weave that fades out before it can shimmer */
/* the wardrobe: violet cloth takes uDa, red wool takes uDb; trim, skin and gold keep their colours. w: 1 cloth, 2 wool */
export const DYE = 'uniform vec3 uDa,uDb,uPc;uniform float uDo,uPw;vec3 dye(vec3 c,float w){float m=max(c.r,max(c.g,c.b))+1e-4,v=smoothstep(.40,.62,(c.b-max(c.r,c.g))/m),r=smoothstep(.74,.86,(c.r-max(c.g,c.b))/m)*step(1.5,w);c=mix(c,uDa*min(1.5,.35+c.b*1.35),v*uDo);return mix(c,uDb*(.25+c.r*.8),r*uDo);}';
export const FAB = NOISE + `
vec3 bmp(vec3 n,float h){vec3 p=-vViewPosition,dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}
/* fine twill: slanting ribs of thread, melting into plain cloth before they could flicker */
float twill(vec2 q){q*=vec2(1.9,1.35);vec2 f=fwidth(q);float a=smoothstep(.42,.10,max(f.x,f.y));if(a<=0.)return .5;float d=q.x+q.y*.5,r=.5+.5*cos(6.2832*d),y=.5+.5*cos(6.2832*(q.y+floor(d)*.37));return mix(.5,r*(.66+.34*y),a);}
/* knitting: two plump legs of every stitch, with threads twisted in them */
float knit(vec2 q){vec2 f=fwidth(q);float a=smoothstep(.40,.10,max(f.x,f.y*.8));if(a<=0.)return .55;float x=fract(q.x)-.5,s=abs(x),y=fract(q.y+s*1.5)-.5;float l=sqrt(max(0.,1.-pow(abs(s-.25)/.25,2.)))*sqrt(max(0.,1.-4.*y*y*.92));l*=.86+.14*cos(6.2832*(q.y*3.+s*5.));return mix(.55,l,a);}
float gstar(vec2 p){p=abs(p);return smoothstep(.16,.13,pow(p.x,.62)+pow(p.y,.62)-.22);}
float fuzz(vec2 q){return vn(q*3.)*.6+vn(q*9.)*.4;}`;
const VP = 'attribute vec3 aT;varying vec3 vT;uniform vec4 uA;', VM = 'vT=aT;vFl=uA.y;vCold=uA.w;';
/* k: size of the piece in threads; look(): colour of the outer side; the lining is on the back */
export const clothMat = (key, uA, tint, W, H, body, dy) => lit(stdMat({ side: THREE.DoubleSide, color: tint, envMapIntensity: .5 }), { rim: 1.1, key, u: { uA, ...dy }, vp: VP, vm: VM, fp: 'varying vec3 vT;' + DYE + FAB + 'float gM;', pre: `vec2 th=vT.xy*vec2(${W.toFixed(1)},${H.toFixed(1)});gM=0.;float fz=fuzz(th*.045);vec3 bc=vec3(1.);roughnessFactor=.86;{${body}}bc=dye(bc,1.);bc*=mix(.42,1.,clamp(vT.z,0.,1.))*(1.+max(vT.z-1.,0.)*.9)*(.9+.2*fz);diffuseColor.rgb*=bc;`, nrm: 'normal=bmp(normal,twill(th)*.0045*(1.-gM*.6)+gM*.006);', em: 'totalEmissiveRadiance+=diffuseColor.rgb*gM*.10+uPc*gM*uPw*(.22+1.5*pow(.5+.5*sin(vT.y*7.+vT.x*5.-uT*3.1),7.));', post: '{float ndv=1.-max(dot(wn,wv),0.);totalEmissiveRadiance+=diffuseColor.rgb*(lc*.55+uRim*.5)*pow(ndv,2.)*(1.-gM)*hf;}' });
