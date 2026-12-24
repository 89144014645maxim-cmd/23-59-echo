// Spark's glow: a dye for the firefly, a ribbon behind the dash and little shapes that fall out of both.
import * as THREE from 'three';
import { X, Z, rnd, clamp, TAU, col as C } from './core.js';
const P = Math.PI;
/* white shapes on glass; the instance colour dyes them */
const DRAW = {
  star: g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * P / 5 - P / 2, r = i % 2 ? 11 : 27; g.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.stroke(); g.fill(); },
  petal: g => { g.beginPath(); g.moveTo(32, 60); g.bezierCurveTo(4, 40, 10, 8, 26, 8); g.lineTo(32, 16); g.lineTo(38, 8); g.bezierCurveTo(54, 8, 60, 40, 32, 60); g.fill(); },
  snow: g => { g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.translate(32, 32); g.rotate(i * P / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -27); g.moveTo(-8, -22); g.lineTo(0, -14); g.lineTo(8, -22); g.stroke(); g.restore(); } },
  leaf: g => { g.beginPath(); g.moveTo(32, 62); g.bezierCurveTo(2, 40, 14, 14, 32, 3); g.bezierCurveTo(50, 14, 62, 40, 32, 62); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 56); g.lineTo(32, 16); g.moveTo(32, 42); g.lineTo(44, 32); g.moveTo(32, 42); g.lineTo(20, 32); g.stroke(); },
  heart: g => { g.beginPath(); g.moveTo(32, 58); g.bezierCurveTo(-8, 30, 8, 2, 32, 18); g.bezierCurveTo(56, 2, 72, 30, 32, 58); g.fill(); },
  note: g => { g.beginPath(); g.ellipse(22, 49, 12, 9, -.4, 0, TAU); g.fill(); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, 47); g.lineTo(32, 8); g.quadraticCurveTo(50, 14, 48, 30); g.stroke(); },
  moon: g => { g.beginPath(); g.arc(32, 32, 27, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(45, 25, 23, 0, TAU); g.fill(); },
  drop: g => { g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, TAU); g.stroke(); g.beginPath(); g.arc(23, 23, 6, 0, TAU); g.fill(); },
  fly: g => { for (const s of [-1, 1]) { g.save(); g.translate(32, 32); g.scale(s, 1); g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(6, -26, 32, -28, 29, -8); g.bezierCurveTo(27, 4, 12, 6, 0, 4); g.bezierCurveTo(16, 6, 24, 16, 17, 25); g.bezierCurveTo(8, 30, 1, 16, 0, 4); g.fill(); g.restore(); } },
  gear: g => { g.beginPath(); g.arc(32, 32, 18, 0, TAU); g.fill(); g.lineWidth = 9; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(i * P / 4) * 27, 32 + Math.sin(i * P / 4) * 27); g.stroke(); } g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(32, 32, 8, 0, TAU); g.fill(); },
};
const N = 90, V = {}, vivid = (h, g) => V[h + g] || (V[h + g] = (c => { const m = Math.max(c.r, c.g, c.b); return new THREE.Color(Math.pow(c.r / m, g), Math.pow(c.g / m, g), Math.pow(c.b / m, g)); })(C(h)));
export class Aura {
  constructor(scene, bug) {
    this.bug = bug; this.map0 = bug.material.map; this.k = null; this.L = []; this.T = []; this.cam = null; this.img = {}; this.show = 0;
    const m = this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), N); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.count = 0; m.visible = false; m.renderOrder = 13; m.layers.set(1); scene.add(m); this.o = new THREE.Object3D(); this.q = new THREE.Quaternion(); this.ax = new THREE.Vector3(0, 0, 1); this.tc = new THREE.Color();
  }
  tex(k) { if (this.img[k]) return this.img[k]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; DRAW[k](g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return this.img[k] = t; }
  /* the firefly keeps her face: only the hue of the picture turns */
  dye(c) { const s = this.map0.image, k = 'bug' + c; if (this.img[k]) return this.img[k]; const n = document.createElement('canvas'); n.width = s.width; n.height = s.height; const g = n.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'color'; g.fillStyle = c; g.fillRect(0, 0, n.width, n.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(s, 0, 0); const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; return this.img[k] = t; }
  set(a) { this.k = a; this.L.length = this.T.length = 0; this.bug.material.map = a ? this.dye(a.c) : this.map0; if (a) { this.m.material.map = this.tex(a.s); this.m.material.needsUpdate = true; } }
  drop(x, y, z, vx, vy, vz, l, s) { if (!this.k || this.L.length >= N) return; this.L.push({ x, y, z, vx, vy, vz, l, m: l, s, r: rnd(0, TAU), w: rnd(-3, 3), c: Math.random() < .55 ? this.k.c : this.k.d }); }
  dash(a, b, c, d) { if (!this.k) return; this.T.push({ a, b, c, d, l: .7 }); for (let i = 0; i < 16; i++) { const k = i / 15; this.drop(a + (c - a) * k + rnd(-.6, .6), rnd(.4, 1.4), b + (d - b) * k + rnd(-.6, .6), rnd(-1.4, 1.4), rnd(.3, 1.6), rnd(-1.4, 1.4), rnd(.7, 1.25), rnd(.95, 1.5)); } }
  tick(dt, rdt, cam, fx) {
    const m = this.m; if (!this.k) { m.visible = false; return; }
    for (let i = this.T.length; i--;) { const q = this.T[i]; q.l -= dt; if (q.l <= 0) { this.T.splice(i, 1); continue; } const u = q.l / .7, dx = q.c - q.a, dz = q.d - q.b, L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; [[this.k.c, 1.15, 0, 1.7], [this.k.c, .3, .55, 1.5], [this.k.d, .3, -.55, 1.5]].forEach(([c, w, o, g]) => { const p = []; for (let j = 0; j <= 12; j++) { const k = j / 12, h = Math.sin(k * 7 + u * 4) * .16 * (1 - u) + o * (1.3 - u * .5); p.push(q.a + dx * k + nx * h, .62, q.b + dz * k + nz * h); } fx.rb.add(p, v => w * u * Math.sin(Math.min(1, v * 1.5 + .06) * 1.57), vivid(c, g), v => 2.3 * u * (.35 + v * .65)); }); }
    let n = 0; const o = this.o, S = [];
    for (let i = this.L.length; i--;) { const q = this.L[i]; q.l -= rdt; if (q.l <= 0) { this.L.splice(i, 1); continue; } q.x += q.vx * rdt; q.y += q.vy * rdt; q.z += q.vz * rdt; q.vx *= 1 - rdt * 1.4; q.vz *= 1 - rdt * 1.4; q.vy -= rdt * .9; q.r += q.w * rdt; const u = q.l / q.m; o.position.set(q.x + Math.sin(q.r * 1.3) * .08, Math.max(.12, q.y), q.z); o.quaternion.copy(cam.quaternion).multiply(this.q.setFromAxisAngle(this.ax, q.r)); o.scale.setScalar(q.s * Math.min(1, u * 2.4, (1 - u) * 9)); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n, this.tc.copy(vivid(q.c, 1.25)).multiplyScalar(this.show ? 1.15 : 2.1)); n++; }
    m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
}
