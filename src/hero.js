// Tik: a chibi clockmaker's apprentice. One skeleton posed procedurally from the sim state;
// secondary motion (hat, robe, scarf, lantern) is simulated with springs and verlet chains.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lit, part, stdMat, clamp, mix, damp, wrapA, TAU, U, NOISE } from './core.js';
import { castGeo, castMat, Face, starGeo } from './tik.js';
import { coarse } from './sculpt.js';
import { Cloth, clothMat, FAB, DYE } from './cloth.js';
import { Hat } from './hat.js';
export { castGeo };

let K = 1; // segment density: 1 for the hero, lower for the echoes
const sg = (n, m = 5) => K === 1 ? n : Math.max(m, Math.round(n * K));
const T3 = { Lathe: (p, n) => new THREE.LatheGeometry(K < 1 && p.length > 14 ? p.filter((_, i) => i % 3 === 0 || i === p.length - 1) : p, sg(n, 7)), Torus: (R, r, a, b) => new THREE.TorusGeometry(R, r, sg(a, 4), sg(b, 4)), Sphere: (r, a, b) => new THREE.SphereGeometry(r, sg(a, 6), sg(b, 4)), Cylinder: (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, sg(n, 4)), Cone: (r, l, n) => new THREE.ConeGeometry(r, l, sg(n, 4)) };
const V2 = (a, b) => new THREE.Vector2(a, b), lathe = (p, n, o) => part(T3.Lathe(p.map(q => V2(...q)), n), o), sph = (r, o, a = 20, b = 14) => part(T3.Sphere(r, a, b), o), cyl = (a, b, h, n, o) => part(T3.Cylinder(a, b, h, n), o);
const P = { h: '#3d2fa8', H: '#2a1f7a', h2: '#6a57e0', gold: '#ffc24a', skin: '#ffd9bb', hair: '#8a4a30', hairD: '#6b3526', red: '#ff3f5e', redD: '#c42645', boot: '#4a2f4d', lea: '#7a4a22' };
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

function hatGeo() {
  // cone with soft folds, plus a wavy brim; weight for the bend grows towards the tip
  const pts = []; for (let i = 0; i <= 22; i++) { const k = i / 22, r = .455 * Math.pow(1 - k, .86) + .02 + Math.sin(k * 19) * .012 * (1 - k); pts.push([Math.max(.012, r), .06 + k * 1.12]); }
  const cone = T3.Lathe(pts.map(p => V2(...p)), 26); const w = y => Math.pow(clamp((y - .22) / .96, 0, 1), 1.7);
  part(cone, { c: P.H, c2: P.h2, ro: .85, rig: (x, y) => [8, w(y), 0, 0] });
  const br = T3.Lathe([[0, .03], [.42, .04], [.58, .05], [.7, .025], [.77, -.01], [.785, -.03], [.77, -.042], [.69, -.015], [.56, .01], [0, -.01]].map(p => V2(...p)), 34), Q = br.attributes.position;
  for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), z = Q.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); Q.setY(i, Q.getY(i) + Math.sin(a * 3 + .6) * .05 * (r / .86) ** 3 - Math.max(0, z) * .06 * r); } br.computeVertexNormals();
  part(br, { c: P.h, ro: .85 });
  const band = lathe([[.40, .07], [.462, .06], [.452, .19], [.39, .2]], 26, { c: P.gold, ro: .35, me: .75, e: .12 });
  const bk = part(T3.Torus(.095, .025, 6, 4), { c: '#fff0b8', ro: .25, me: .9, e: .25, r: [0, 0, Math.PI / 4], p: [0, .13, .455] });
  const star = part(new THREE.OctahedronGeometry(.085, 0), { c: P.gold, ro: .3, me: .7, e: 1.1, p: [0, 1.22, 0], rig: [8, 1, 0, 0] });
  const pat = [[.24, .5, .9], [-.2, .62, .4], [.1, .8, 2.6], [-.28, .42, -.9], [.3, .4, -2.2]].map(([, y, a]) => { const k = (y - .06) / 1.12, r = .455 * Math.pow(1 - k, .82) + .025; return part(new THREE.OctahedronGeometry(.04, 0), { c: '#ffe08a', e: .9, ro: .4, s: [1, 1.3, 1], p: [Math.sin(a) * r, y, Math.cos(a) * r], rig: [8, w(y), 0, 0] }); });
  return mergeGeometries([cone, br, band, bk, star, ...pat]);
}
function headGeo() {
  const g = [sph(.47, { c: P.skin, ro: .62, s: [1.04, .95, .98] }, 28, 20), sph(.045, { c: '#ffb99a', ro: .5, p: [0, -.075, .475] }, 10, 8)];
  for (const s of [-1, 1]) g.push(sph(.1, { c: P.skin, ro: .62, s: [.6, 1, .9], p: [s * .47, -.05, .02] }, 12, 8));
  // hair: chunky locks around the back, fringe under the brim
  const lock = (a, y, r, l, t, c) => g.push(part(T3.Cone(r, l, 7), { c: c || P.hair, c2: P.hairD, ro: .55, s: [1, 1, .62], r: [Math.PI + t, 0, 0], p: [0, 0, 0] }).rotateY(a).translate(Math.sin(a) * .44, y, Math.cos(a) * .42));
  g.push(sph(.5, { c: P.hair, ro: .6, s: [1.03, .9, .98], p: [0, .06, -.06] }, 22, 14));
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .37; lock(a, -.2 - (i % 2) * .05, .15, .42, -.22, i % 2 ? '#a05a3a' : P.hair); }
  for (const [a, y, l, r] of [[-1.25, -.03, .46, .13], [1.25, -.03, .46, .13], [-.78, .15, .28, .13], [-.42, .17, .24, .13], [-.05, .185, .19, .12], [.32, .175, .24, .13], [.74, .15, .3, .13]]) lock(a, y, r, l, .1, '#a05a3a');
  return mergeGeometries(g);
}
function bodyGeo() {
  const sk = (x, y) => [8, Math.pow(clamp((.86 - y) / .7, 0, 1), 1.3), 0, 0];
  const rb = T3.Lathe([[.0, .2], [.36, .19], [.47, .14], [.5, .17], [.46, .3], [.38, .52], [.31, .72], [.25, .9], [.17, .98], [0, 1]].map(p => V2(...p)), 30), Q = rb.attributes.position;
  for (let i = 0; i < Q.count; i++) { const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i), a = Math.atan2(z, x), k = clamp((.7 - y) / .5, 0, 1); const m = 1 + Math.sin(a * 8) * .045 * k; Q.setX(i, x * m); Q.setZ(i, z * m); } rb.computeVertexNormals();
  return mergeGeometries([part(rb, { c: P.H, c2: P.h, ro: .85, rig: sk }), part(T3.Torus(.475, .03, 6, 34), { c: P.gold, ro: .4, me: .7, e: .1, r: [Math.PI / 2, 0, 0], p: [0, .17, 0], rig: sk }),
  part(T3.Torus(.355, .042, 8, 26), { c: P.lea, ro: .6, r: [Math.PI / 2, 0, 0], p: [0, .58, 0], rig: sk }), part(new THREE.BoxGeometry(.15, .12, .05), { c: P.gold, ro: .3, me: .9, e: .15, p: [0, .58, .385], rig: sk }),
  part(T3.Torus(.085, .02, 6, 14), { c: '#ffe08a', ro: .25, me: .9, e: .2, p: [.2, .45, .37], rig: sk }), sph(.075, { c: '#fff4d8', ro: .3, e: .35, s: [1, 1, .35], p: [.2, .45, .375], rig: sk }, 12, 8),
  ...[.82, .7].map(y => sph(.03, { c: P.gold, me: .8, ro: .3, e: .15, p: [0, y, .3 - (y - .7) * .2] }, 8, 6))]);
}
const neckGeo = () => { const t = T3.Torus(.235, .105, 10, 24), Q = t.attributes.position; for (let i = 0; i < Q.count; i++) { const a = Math.atan2(Q.getY(i), Q.getX(i)); Q.setZ(i, Q.getZ(i) * (1 + .18 * Math.sin(a * 7))); } t.computeVertexNormals(); return mergeGeometries([part(t, { c: P.redD, c2: P.red, ro: .9, r: [Math.PI / 2, 0, 0] }), sph(.1, { c: P.red, ro: .9, p: [-.2, -.02, -.16] }, 10, 8)]); };
const armGeo = () => mergeGeometries([lathe([[0, .06], [.1, .04], [.115, -.05], [.14, -.22], [.175, -.33], [.17, -.345], [.12, -.33], [0, -.3]], 16, { c: P.h2, c2: P.h, ro: .85 }), part(T3.Torus(.168, .022, 6, 18), { c: P.gold, me: .7, ro: .4, e: .1, r: [Math.PI / 2, 0, 0], p: [0, -.335, 0] }), sph(.095, { c: P.skin, ro: .6, s: [.95, 1.05, .95], p: [0, -.41, .01] }, 14, 10), sph(.04, { c: P.skin, ro: .6, p: [.0, -.38, .09] }, 8, 6)]);
const bootGeo = () => mergeGeometries([cyl(.095, .1, .26, 12, { c: '#3a2a5a', ro: .8, p: [0, .22, 0] }), sph(.135, { c: P.boot, ro: .45, s: [.95, .72, 1.45], p: [0, .085, .065] }, 16, 10), cyl(.125, .115, .1, 14, { c: '#6b4a6e', ro: .6, p: [0, .2, 0] }), part(new THREE.BoxGeometry(.24, .04, .4), { c: '#23162a', ro: .8, p: [0, .015, .06] })]);
const lanGeo = () => mergeGeometries([part(T3.Torus(.085, .014, 6, 16), { c: P.gold, me: 1, ro: .3, p: [0, -.07, 0] }), lathe([[0, -.13], [.05, -.14], [.13, -.21], [.15, -.24], [.0, -.24]], 8, { c: P.gold, me: 1, ro: .28 }), cyl(.14, .16, .05, 8, { c: P.gold, me: 1, ro: .3, p: [0, -.55, 0] }), ...[0, 1, 2, 3].map(i => cyl(.012, .012, .3, 4, { c: '#a8742a', me: 1, ro: .4, p: [Math.cos(i * TAU / 4 + .4) * .128, -.39, Math.sin(i * TAU / 4 + .4) * .128] }))]);
const build = () => ({ hat: hatGeo(), head: headGeo(), body: bodyGeo(), neck: neckGeo(), armL: armGeo(), armR: armGeo(), legL: bootGeo(), legR: bootGeo(), lan: lanGeo() });
K = .45; const LOW = build(); K = 1;
const PARTS = Object.keys(LOW);
/* the shared skeleton: pose() turns a state into one matrix per part */
const O = () => new THREE.Object3D();
const rig = { root: O(), hip: O(), torso: O(), neck: O(), head: O(), hat: O(), armL: O(), armR: O(), legL: O(), legR: O(), hand: O(), body: O() };
rig.root.add(rig.hip); rig.hip.add(rig.body, rig.torso); rig.torso.add(rig.neck, rig.armL, rig.armR); rig.neck.add(rig.head); rig.head.add(rig.hat); rig.root.add(rig.legL, rig.legR); rig.armR.add(rig.hand); rig.hand.position.set(0, -.42, .05); rig.hat.position.set(0, .27, -.03); rig.hat.rotation.order = 'ZXY'; rig.armL.rotation.order = 'XZY';
const NODE = { hat: 'hat', head: 'head', body: 'body', neck: 'neck', armL: 'armL', armR: 'armR', legL: 'legL', legR: 'legR' };
export function pose(s) {
  // s: x,z,y,yaw, ph (walk phase), run 0..1, t, breathe, lean, roll, dash, hurt, cast, hop, land, skid, kick, sleep, wave, look, nod, aim, dead, lift, spin, scale, cheer
  const r = rig, t = s.t, run = s.run, S = s.scale || 1, sn = Math.sin(s.ph), cs = Math.cos(s.ph), br = Math.sin(t * 2.1) * (1 - run);
  const bounce = Math.abs(sn) * .085 * run, sq = 1 + (Math.abs(sn) - .5) * .07 * run + br * .012 + s.dash * .16 - s.land * .22 + s.hop * .08 - s.kick * .05 + Math.sin(s.cast * 7) * s.cast * .1, sx = 1 / Math.sqrt(Math.max(.5, sq));
  r.root.position.set(s.x, s.y + s.lift, s.z); r.root.rotation.set(0, s.yaw + s.spin, 0); r.root.scale.setScalar(S);
  r.hip.position.set(Math.sin(t * 1.05) * .018 * (1 - run), bounce - s.land * .06 + br * .008, 0); r.hip.scale.set(sx, sq, sx);
  r.hip.rotation.set(run * .2 + s.lean + s.dash * .55 - s.hurt * .5 - s.skid * .4 + s.dead * 1.45, sn * .16 * run, s.roll + cs * .06 * run + Math.sin(t * 1.05) * .02 * (1 - run));
  if (s.dead) { r.hip.position.y += s.dead * .18; r.hip.position.z = -s.dead * .1; }
  r.torso.position.set(0, .0, 0); r.torso.rotation.set(0, -sn * .1 * run, 0);
  r.neck.position.set(0, .97, 0); r.neck.rotation.set(-run * .1 - s.dash * .25, 0, 0);
  r.head.position.set(0, .4 + br * .008 + Math.sin(s.ph * 2 + .7) * .018 * run, .03); r.head.rotation.set(-run * .1 - s.lean * .6 + s.nod + s.hurt * .25 + Math.sin(s.ph * 2) * .035 * run, s.look - sn * .05 * run, s.tilt - s.roll * .7 - cs * .05 * run + Math.sin(t * .9) * .02 * (1 - run) + s.hurt * Math.sin(t * 50) * .12);
  r.hat.rotation.set(-.24 + s.hatLift * -.35, .15, -.05 + Math.sin(s.ph * 2 + 1.2) * .03 * run); r.hat.position.y = .27 + s.hatLift * .2 + Math.max(0, -Math.cos(s.ph * 2)) * .02 * run;
  // left arm: swings, waves, holds the hat while dashing, flails when hurt
  const hold = s.dash, up = Math.max(s.cheer, s.hurt * .9, s.cast); r.armL.position.set(-.27, .83, .02); r.armL.rotation.set(mix(-sn * .95 * run + .12 + br * .04, -.2, up) - hold * 2.5, -1.25 * s.wave, mix(mix(-.42 - run * .16, -2.6 + Math.sin(t * 16) * .25, up), -2.05 + Math.sin(t * 9) * .1, s.wave) + hold * .2);
  r.armL.scale.setScalar(1 + s.wave * .05);
  // right arm carries the lantern: raised a little always, thrust when firing, high for the bell
  r.armR.position.set(.27, .83, .02); r.armR.rotation.set(mix(-.42 + sn * .4 * run - s.kick * .8 + br * .03, -2.6, s.cast) + s.dash * .9 + s.sleep * .3, -.15, .34 + run * .12 + s.hurt * 1.7 * (1 - s.cast) - s.cast * .15);
  // elbows: the lantern arm is always a little bent, the free one swings
  r.elL = -mix(mix(mix(.22, 1.05 + .25 * sn, run), .5 + .3 * Math.sin(t * 8), s.cheer), .75 + .42 * Math.sin(t * 9), s.wave) * (1 - s.dash * .7) - s.hurt * .3; r.elR = -mix(1.3 - s.kick * .9 + sn * .12 * run + br * .03, .25, s.cast) - s.sleep * .4; const eh = r.elR, hc = Math.cos(eh), hs = Math.sin(eh); r.hand.position.set(0, -.19 - .27 * hc - .055 * hs, -.27 * hs + .055 * hc);
  // feet: planted stance, lifted swing
  for (const [n, sg] of [['legL', 1], ['legR', -1]]) { const l = r[n], a = s.ph + (sg > 0 ? 0 : Math.PI), q = Math.sin(a), lf = Math.max(0, Math.cos(a)); l.position.set(-sg * (.145 + s.skid * .06), lf * .2 * run + s.hop * .12 + s.dead * .1 + bounce * .4, q * .3 * run + s.dash * (sg > 0 ? -.3 : -.12) + s.skid * .18 + s.cast * (sg > 0 ? .05 : -.05) + s.dead * -.1); l.rotation.set(-q * .5 * run + lf * .5 * run + s.dash * .9 - s.hurt * .5 * sg - s.skid * .35 + s.dead * 1.3 + (s.tap && sg > 0 ? -Math.max(0, Math.sin(t * 9)) * .35 * s.tap : 0), sg * -.18, 0); }
  r.root.updateMatrixWorld(true); return r;
}
export const REST = () => ({ x: 0, y: 0, z: 0, yaw: 0, ph: 0, run: 0, t: 0, lean: 0, roll: 0, dash: 0, hurt: 0, cast: 0, hop: 0, land: 0, skid: 0, kick: 0, sleep: 0, wave: 0, look: 0, nod: 0, tilt: 0, dead: 0, lift: 0, spin: 0, cheer: 0, hatLift: 0, tap: 0, scale: 1 });

const chain = (n, x, y, z, dy) => Array.from({ length: n }, (_, i) => ({ x, y: y - i * dy, z, a: x, b: y - i * dy, c: z }));
function verlet(C, ax, ay, az, len, g, dampK, wx, wz, floor, sub = 3) {
  C[0].x = C[0].a = ax; C[0].y = C[0].b = ay; C[0].z = C[0].c = az;
  for (let i = 1; i < C.length; i++) { const p = C[i], vx = (p.x - p.a) * dampK, vy = (p.y - p.b) * dampK, vz = (p.z - p.c) * dampK; p.a = p.x; p.b = p.y; p.c = p.z; p.x += vx + wx; p.y += vy - g; p.z += vz + wz; }
  for (let k = 0; k < sub; k++) for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, f = (d - len) / d; if (i === 1) { b.x -= dx * f; b.y -= dy * f; b.z -= dz * f; } else { a.x += dx * f * .5; a.y += dy * f * .5; a.z += dz * f * .5; b.x -= dx * f * .5; b.y -= dy * f * .5; b.z -= dz * f * .5; } if (b.y < floor) b.y = floor; }
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/* cut of the clothes: a cape on the shoulders and a pleated skirt under the belt */
const CNX = 13, CNY = 9, capeR = (i, j) => { const u = i / (CNX - 1) * 2 - 1, v = j / (CNY - 1), a = -u * (1.5 - .28 * v), r = .235 + .10 * Math.min(1, v * 5) + .25 * v; return [Math.sin(a) * r * 1.02, .955 - .05 * Math.abs(u) - Math.min(v, .14) * .35 - v * (.72 - .05 * u * u), -Math.cos(a) * r - .01]; };
const SNX = 24, SNY = 6, skirtR = w => (i, j) => { const a = -i / SNX * TAU, v = j / (SNY - 1), r = (.325 + v * .19 + Math.sin(v * 3.14) * .015) * w; return [Math.sin(a) * r, .57 - v * .405, Math.cos(a) * r]; };
const CAPE = `float h=vT.y,sd=min(vT.x,1.-vT.x)*2.2;if(gl_FrontFacing){bc=mix(vec3(.026,.022,.17),vec3(.10,.05,.36),smoothstep(.0,1.,h));vec2 g=vec2(vT.x*9.,h*6.5),id=floor(g);vec2 c=fract(g)-.5;float r1=h11(id.x*3.7+id.y*17.3+2.);c+=(vec2(r1,h11(r1*77.))-.5)*.5;float s=r1>.38?gstar(c*(1.25+1.6*r1)):0.;
 /* a clock face embroidered on the back, its hands at one minute to midnight */vec2 q=vec2((vT.x-.5)*1.55*(.62+h*.62),h-.52);float R=length(q),an=atan(q.x,-q.y);float ck=smoothstep(.012,.006,abs(R-.235))+smoothstep(.009,.004,abs(R-.195))*.8+smoothstep(.03,.02,abs(R-.215))*step(.80,cos(an*12.))*1.;ck=max(ck,smoothstep(.011,.006,abs(q.x))*step(0.,-q.y)*step(-q.y,.15));vec2 qh=mat2(.994,-.105,.105,.994)*q;ck=max(ck,smoothstep(.009,.004,abs(qh.x))*step(0.,-qh.y)*step(-qh.y,.185));ck=max(ck,smoothstep(.02,.014,R));s*=smoothstep(.25,.27,R);gM=clamp(max(s,ck),0.,1.);
 float e=max(smoothstep(.935,.945,h),smoothstep(.045,.035,sd));gM=max(gM,e*.9);float st=smoothstep(.010,.004,abs(h-.905))*step(.4,fract(vT.x*46.));bc=mix(bc,vec3(1.,.72,.32),st*.8);bc=mix(bc,vec3(1.,.56,.15),gM);roughnessFactor=mix(.88,.40,gM);}
 else{bc=mix(vec3(.78,.26,.06),vec3(1.,.50,.14),h)*(.9+.2*fz);roughnessFactor=.42;gM=0.;}`;
const ROBE = k => k === 2 ? `float h=vT.y;bc=mix(vec3(.46,.32,1.),vec3(.86,.74,1.),h);if(!gl_FrontFacing)bc=vec3(1.,.86,.92);vec2 g=vec2(vT.x*14.,h*4.),id=floor(g);vec2 c=fract(g+vec2(mod(id.y,2.)*.5,0.))-.5;float s=gstar(c*1.5)*step(.18,h)*step(h,.82);bc=mix(bc,vec3(1.,.80,.36),s);gM=s*.6;float e=smoothstep(.86,.875,h);bc=mix(bc,vec3(1.,.34,.52),e);bc=mix(bc,vec3(1.),smoothstep(.93,.94,h));` : `float h=vT.y;bc=mix(vec3(.080,.045,.36),vec3(.15,.085,.60),h);if(!gl_FrontFacing)bc=vec3(.09,.05,.26);
 /* the hem is a ruler of minutes */float a=vT.x*60.,q=fract(a)-.5,big=step(mod(floor(a),5.),.5);float tk=smoothstep(.13+.10*big,.05+.10*big,abs(q))*step(mix(.80,.72,big),h)*step(h,.885);float e=smoothstep(.915,.925,h);float l=smoothstep(.008,.003,abs(h-.695))+smoothstep(.008,.003,abs(h-.90));gM=clamp(max(max(tk,e),l),0.,1.)*(gl_FrontFacing?1.:.3);bc=mix(bc,vec3(1.,.57,.16),gM);roughnessFactor=mix(.88,.42,gM);`;
const TWOOL = 'attribute vec3 aT;varying vec3 vT;uniform vec4 uA;';
let TIKG = null;

export class Tik {
  dress(a, b) { this.dy.uDo.value = a ? 1 : 0; if (a) { this.dy.uDa.value.set(a); this.dy.uDb.value.set(b); } }
  /* far camera: light meshes; close-ups get the full sculpt back */
  lod(k) { if (this.lk === k) return; if (k && !this.gl0) { this.gl0 = {}; this.gl1 = {}; for (const p of PARTS) { const g = this.m[p].geometry; if (!g.attributes.position || p === 'lan') continue; this.gl0[p] = g; this.gl1[p] = g.index && g.index.count > 1500 ? coarse(g, p === 'head' ? .095 : .066) : g; } } this.lk = k; if (this.gl0) for (const p in this.gl0) this.m[p].geometry = k ? this.gl1[p] : this.gl0[p]; }
  constructor(scene, evil = false) {
    const cast = evil && evil.geo ? evil : null, D = cast || TIKG || (TIKG = castGeo('tik')); if (cast) evil = false; this.g = new THREE.Group(); scene.add(this.g); this.evil = evil; this.m = {}; const tint = evil ? new THREE.Color(1.1, .28, .42) : new THREE.Color(1, 1, 1);
    this.uA = { value: new THREE.Vector4() }; this.uB = { value: new THREE.Vector3() }; this.face = new Face(D, evil, evil ? 0 : D.who === 'leya' ? .7 : D.who === 'orin' ? .3 : 1); this.dy = { uDa: { value: new THREE.Color() }, uDb: { value: new THREE.Color() }, uDo: { value: 0 }, uPw: { value: 0 }, uPc: { value: new THREE.Color(1, .62, .22) } }; const own = { ...this.dy, uA: this.uA, uBend: this.uB, ...this.face.u }, mt = castMat(own, tint), add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.matrixAutoUpdate = false; o.frustumCulled = false; this.g.add(o); return o; }; this.el = { armL: { value: new THREE.Vector4() }, armR: { value: new THREE.Vector4() } };
    for (const k of PARTS) this.m[k] = add(D.geo[k] || new THREE.BufferGeometry(), this.el[k] ? castMat(own, tint, this.el[k]) : k === 'lan' ? castMat(own, tint, null, 1.2) : mt); for (const k of PARTS) if (!D.geo[k]) this.m[k].visible = false; if (!cast) this.m.hat.receiveShadow = false;
    this.flame = new THREE.Mesh(new THREE.SphereGeometry(.062, 12, 10).scale(1, 1.7, 1).translate(0, -.4, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.flame.matrixAutoUpdate = false; this.flame.frustumCulled = false; this.g.add(this.flame);
    this.gl = new THREE.Mesh(new THREE.CylinderGeometry(.128, .128, .262, 6, 1, true).translate(0, -.39, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color('#ffb347') } }, vertexShader: 'varying vec3 n,p;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=w.xyz;gl_Position=projectionMatrix*w;}', fragmentShader: 'varying vec3 n,p;uniform vec3 c;void main(){float f=1.-abs(dot(normalize(n),normalize(-p)));gl_FragColor=vec4(c*(.35+1.7*f*f)+vec3(.5)*pow(f,5.),.22+.45*f*f);}' })); this.gl.matrixAutoUpdate = false; this.gl.frustumCulled = false; this.gl.renderOrder = 2; this.g.add(this.gl); if (cast) this.gl.visible = false; if (D.star) { this.gl.geometry = new THREE.SphereGeometry(.146, 26, 18).translate(0, -.37, 0); this.flame.geometry = starGeo(.062).translate(0, -.37, 0); }
    if (!cast) { this.hat = new Hat(this.uA, tint, this.dy); this.m.hat.add(this.hat.m, this.hat.st); }
    // the wool scarf: two tails with a fringe, rebuilt from their chains every frame
    this.sc = [chain(10, 0, 1, 0, .09), chain(8, 0, 1, 0, .09)]; this.lc = chain(2, 0, 1, 0, .2); const N = [10, 8], nv = 18 * 8, sg = this.sg = new THREE.BufferGeometry(); this.sp = new Float32Array(nv * 3); this.sn = new Float32Array(nv * 3); const T = new Float32Array(nv * 3), cl = new Float32Array(nv * 3), am = new Float32Array(nv * 3), ix = []; let o = 0; const A = new THREE.Color(P.red), A2 = new THREE.Color(P.redD), B = new THREE.Color('#ffe3c8');
    for (const n of N) { for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const v = (o + i * 8 + k) * 3, c = i === n - 2 || i === n - 4 ? B : A; cl.set([c.r, c.g, c.b], v); am.set([.03, .95, 0], v); T.set([[-1, -.45, .45, 1, 1, .45, -.45, -1][k], i * .09, i / (n - 1)], v); if (i < n - 1) { const a = o + i * 8 + k, b = o + i * 8 + (k + 1) % 8; ix.push(a, b, a + 8, b, b + 8, a + 8); } } o += n * 8; }
    sg.setAttribute('position', new THREE.BufferAttribute(this.sp, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('normal', new THREE.BufferAttribute(this.sn, 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute('color', new THREE.BufferAttribute(cl, 3)); sg.setAttribute('aMat', new THREE.BufferAttribute(am, 3)); sg.setAttribute('aT', new THREE.BufferAttribute(T, 3)); sg.setIndex(ix);
    this.sm = new THREE.Mesh(sg, lit(stdMat({ color: tint, side: THREE.DoubleSide }), { rim: 1.05, key: 'wool', u: { uA: this.uA, ...this.dy }, vp: TWOOL, vm: 'vT=aT;vFl=uA.y;vCold=uA.w;', fp: 'varying vec3 vT;' + DYE + FAB + 'float hH;', pre: 'if(vT.z>.935&&fract(vT.x*4.5+.5)>.62)discard;diffuseColor.rgb=dye(diffuseColor.rgb,2.);hH=knit(vec2(vT.x*4.5,vT.y*34.))*step(vT.z,.93);diffuseColor.rgb*=.62+.5*hH*(.8+.4*fuzz(vT.xy*9.));', nrm: 'normal=bmp(normal,hH*.012);', post: '{float ndv=1.-max(dot(wn,wv),0.);totalEmissiveRadiance+=diffuseColor.rgb*(lc*.5+uRim*.4)*ndv*ndv*hf;}' })); this.sm.castShadow = true; this.sm.frustumCulled = false; this.g.add(this.sm);
    const cloth = (nx, ny, r, op, mat) => { const c = new Cloth(nx, ny, r, op); c.m = new THREE.Mesh(c.g, mat); c.m.castShadow = c.m.receiveShadow = true; c.m.frustumCulled = false; this.g.add(c.m); return c; };
    if (!cast) this.cape = cloth(CNX, CNY, capeR, { give: 1.10, bend: .10, air: 6.5, drag: 1.1, lim: .04 }, clothMat('cape', this.uA, tint, 88, 62, CAPE, this.dy)); if (D.skirt) this.skirt = cloth(SNX, SNY, skirtR(D.skirt === 2 ? .95 : 1), { loop: 1, give: 1.10, bend: .2, air: 5, drag: 2, lim: .34 }, clothMat('robe' + D.skirt, this.uA, tint, 170, 34, ROBE(D.skirt), this.dy));
    this.sk = { x: 0, z: 0, vx: 0, vz: 0 }; this.cu = { x: 0, z: 0, vx: 0, vz: 0 }; this.lx = 0; this.ly = 0; this.lz = 0; this.svx = this.svy = this.svz = 0; this.lanP = new THREE.Vector3(); this.headP = new THREE.Vector3(); this.tipP = new THREE.Vector3(); this.fresh = true; this.acc = 0; this.C = new Float32Array(40); if (!cast) this.g.traverse(q => q.layers.enable(3)); /* seen through fire and smoke, like the threats */
  }
  cap(i, M, a, r0, b, r1, S) { _e.set(...a).applyMatrix4(M); const C = this.C; C[i] = _e.x; C[i + 1] = _e.y; C[i + 2] = _e.z; C[i + 3] = r0 * S; _e.set(...b).applyMatrix4(M); C[i + 4] = _e.x; C[i + 5] = _e.y; C[i + 6] = _e.z; C[i + 7] = r1 * S; }
  update(s, dt, o = {}) { // o: wind, flash, cold, eye, mouth, gaze, blush, flameC, alpha
    const r = pose(s), S = s.scale || 1, yw = s.yaw + s.spin; dt = Math.min(dt, .05); const d1 = Math.max(dt, .004), Y = s.y + s.lift, vx = (s.x - this.lx) / d1, vy = (Y - this.ly) / d1, vz = (s.z - this.lz) / d1; this.lx = s.x; this.ly = Y; this.lz = s.z; const jump = this.fresh || Math.hypot(vx, vz) > 90; this.svx = jump ? 0 : damp(this.svx, vx, 16, dt); this.svy = jump ? 0 : damp(this.svy, vy, 16, dt); this.svz = jump ? 0 : damp(this.svz, vz, 16, dt);
    for (const k in NODE) this.m[k].matrix.copy(r[NODE[k]].matrixWorld); this.headP.setFromMatrixPosition(r.head.matrixWorld); if (jump) { for (const c of [this.cape, this.skirt, this.hat, this.face]) if (c) c.fresh = c.fast = true; }
    const c = Math.cos(yw), n = Math.sin(yw), lvx = (this.svx * c - this.svz * n) * .034, lvz = (this.svx * n + this.svz * c) * .034, w = o.wind || 0, wl = w * .3, st = Math.min(dt, .033), sp = (b, tx, tz, k, d) => { b.vx += ((tx - b.x) * k - b.vx * d) * st; b.vz += ((tz - b.z) * k - b.vz * d) * st; b.x = clamp(b.x + b.vx * st, -1.1, 1.1); b.z = clamp(b.z + b.vz * st, -1.1, 1.1); };
    sp(this.sk, -lvx * .9 + wl * .5 * c, -lvz * .9 + wl * .5 * n, 120, 10); sp(this.cu, -lvx * .25 + wl * .06, -lvz * .22 + Math.sin(s.ph) * s.run * .04, 160, 8); this.uB.value.set(this.sk.x * .62, this.sk.z * .62, .03 + s.run * .035); this.uA.value.set(s.t * 4, o.flash || 0, 0, o.cold || 0); this.el.armL.value.set(r.elL, this.cu.x, this.cu.z, 0); this.el.armR.value.set(r.elR, this.cu.x, this.cu.z, 0);
    /* cloth: legs, hips, chest and the upper arms push it out */
    const wz = Math.cos(s.t * .9) * .25 * Math.abs(w), gust = w * (1.1 + .5 * Math.sin(s.t * 1.7) + .3 * Math.sin(s.t * 4.3)); if (this.skirt || this.cape) {
      const H = r.body.matrixWorld; this.cap(0, r.legL.matrixWorld, [0, .46, 0], .125, [0, .12, .03], .125, S); this.cap(8, r.legR.matrixWorld, [0, .46, 0], .125, [0, .12, .03], .125, S); this.cap(16, H, [0, .52, 0], .31, [0, .36, 0], .27, S); const C3 = this.C.subarray(0, 24); if (this.skirt && this.skirt.m.visible) { this.skirt.step(dt, H, S, yw, C3, s.y + .035 * S, gust * .5, 0, wz); this.skirt.mesh(); }
      if (this.cape) { this.cap(0, H, [0, .84, .01], .285, [0, .62, .01], .345, S); this.cap(8, H, [0, .62, .02], .355, [0, .18, .04], .50, S); this.cap(16, r.armL.matrixWorld, [0, 0, 0], .125, [0, -.2, 0], .12, S); this.cap(24, r.armR.matrixWorld, [0, 0, 0], .125, [0, -.2, 0], .12, S); this.cape.step(dt, H, S, yw, this.C.subarray(0, 32), s.y + .03 * S, gust * 1.2, .15 * Math.abs(w), wz - .1); this.cape.mesh(); } }
    if (this.hat) { this.hat.update(r.hat.matrixWorld, S, dt, gust * .9, wz, s.t, s.hatLift || 0, this.svx, this.svy, this.svz); this.tipP.copy(this.hat.X[6]); } else this.tipP.set(0, .3, 0).applyMatrix4(r.hat.matrixWorld);
    // lantern pendulum + scarf tails
    _v.setFromMatrixPosition(r.hand.matrixWorld); const nk = _w.set(-.17, -.05, -.24).applyMatrix4(r.neck.matrixWorld).clone(); if (jump) { this.lc = chain(2, _v.x, _v.y, _v.z, .2); this.sc = this.sc.map(q => chain(q.length, nk.x, nk.y, nk.z, .09 * S)); this.fresh = false; }
    this.acc = Math.min(this.acc + dt, .05); while (this.acc > 1 / 90) { this.acc -= 1 / 90; verlet(this.lc, _v.x, _v.y, _v.z, .3 * S, .0042 * S, .985, w * .0004, 0, -9); this.sc.forEach((q, i) => { const bx = -Math.sin(yw), bz = -Math.cos(yw), k = .0013 + s.run * .0014; verlet(q, nk.x, nk.y, nk.z, (i ? .088 : .095) * S, .0021 * S, .95, bx * k * S + w * .0022 + Math.sin(s.t * 7 + i * 2) * .0005, bz * k * S + Math.cos(s.t * 5.3 + i) * .0004, s.y + .05, 4); if (this.cape) for (let j = 1; j < q.length; j++) { const p = q[j], dx = p.x - s.x, dz = p.z - s.z, y = (p.y - s.y) / S, R = (.40 + .22 * clamp(1 - y, 0, 1)) * S, d = Math.hypot(dx, dz) || 1e-3; if (y < .95 && d < R) { p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; } } }); }
    if (o.power !== undefined) { this.dy.uPw.value = damp(this.dy.uPw.value, o.power, 4, dt); if (o.powerC) this.dy.uPc.value.lerp(o.powerC, .1); }
    const L = this.lc[1]; _w.set(this.lc[0].x - L.x, this.lc[0].y - L.y, this.lc[0].z - L.z).normalize(); _q.setFromUnitVectors(UP, _w); _m.compose(_v, _q, _e.setScalar(S)); this.m.lan.matrix.copy(_m); this.gl.matrix.copy(_m); this.gl.visible = this.m.lan.visible && this.flame.visible; const fk = 1 + Math.sin(s.t * 23) * .06 + Math.sin(s.t * 37) * .05; this.flame.matrix.copy(_m); this.lanP.set(0, -.39, 0).applyMatrix4(_m); const fc = o.flameC || FLC; this.flame.material.color.copy(fc).multiplyScalar(8 * fk); this.gl.material.uniforms.c.value.copy(fc).multiplyScalar(.8 * fk);
    this.scarf(S); this.face.update(Math.max(dt, .001), o, s.t);
  }
  scarf(S) {
    let o = 0; const P3 = this.sp, N = this.sn; this.sc.forEach((C, j) => { const n = C.length; for (let i = 0; i < n; i++) { const p = C[i], a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)]; let tx = b.x - a.x, ty = b.y - a.y, tz = b.z - a.z; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; let sx = -tz, sy = 0, sz = tx; const q = Math.hypot(sx, sz); if (q < .2) { sx = 1; sz = 0; } else { sx /= q; sz /= q; } const nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx, w = (.075 + .035 * Math.min(1, i / 3)) * S * (j ? .85 : 1); for (let k = 0; k < 8; k++) { const u = TX[k], v = k < 4 ? 1 : -1, e = (o + i * 8 + k) * 3, h = (Math.abs(u) > .9 ? .012 : .03) * S * (i === n - 1 ? .5 : 1), cw = u * u * .02 * S; P3[e] = p.x + sx * w * u + nx * (h * v - cw); P3[e + 1] = p.y + sy * w * u + ny * (h * v - cw); P3[e + 2] = p.z + sz * w * u + nz * (h * v - cw); const g = u * .75; N[e] = nx * v + sx * g; N[e + 1] = ny * v; N[e + 2] = nz * v + sz * g; } } o += n * 8; }); this.sg.attributes.position.needsUpdate = this.sg.attributes.normal.needsUpdate = true;
  }
}
const TX = [-1, -.45, .45, 1, 1, .45, -.45, -1], FLC = new THREE.Color('#ffb347');

/* echoes: the same skeleton drawn as instanced holograms */
export class Echoes {
  constructor(scene, max = 24) {
    this.max = max; this.n = 0; this.im = {}; const vs = `attribute vec4 iC;varying vec3 n,p;varying vec4 c;varying float yy;void main(){c=iC;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz;yy=w.y;n=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
    const mt = new THREE.ShaderMaterial({ uniforms: U, vertexShader: vs, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, fragmentShader: `varying vec3 n,p;varying vec4 c;varying float yy;uniform float uT;${NOISE}void main(){vec3 v=normalize(cameraPosition-p);float f=1.-abs(dot(normalize(n),v));float s=.75+.25*sin(yy*46.-uT*9.);float g=step(.02,h11(floor(uT*14.)+floor(yy*9.)*3.1));vec3 k=c.rgb*(.16+pow(f,1.6)*2.3)*s*g;gl_FragColor=vec4(k*c.a,(.24+f*.34)*c.a);}` });
    const pre = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false });
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    for (const k of PARTS) { const g = new THREE.BufferGeometry(); g.index = LOW[k].index; g.setAttribute('position', LOW[k].attributes.position); g.setAttribute('normal', LOW[k].attributes.normal); g.setAttribute('iC', this.c); const a = new THREE.InstancedMesh(g, pre, max), b = new THREE.InstancedMesh(g, mt, max); b.instanceMatrix = a.instanceMatrix; a.instanceMatrix.setUsage(THREE.DynamicDrawUsage); a.renderOrder = 2; b.renderOrder = 3; a.frustumCulled = b.frustumCulled = false; scene.add(a, b); this.im[k] = [a, b]; }
  }
  begin() { this.n = 0; }
  add(s, c, a) { if (this.n >= this.max) return; const r = pose(s); for (const k in NODE) this.im[k][0].setMatrixAt(this.n, r[NODE[k]].matrixWorld); _v.setFromMatrixPosition(r.hand.matrixWorld); _m.makeTranslation(_v.x, _v.y, _v.z); this.im.lan[0].setMatrixAt(this.n, _m); this.c.setXYZW(this.n, c.r, c.g, c.b, a); this.n++; }
  end() { for (const k of PARTS) { const [a, b] = this.im[k]; a.count = b.count = this.n; a.visible = b.visible = this.n > 0; a.instanceMatrix.needsUpdate = true; } this.c.needsUpdate = true; }
}
