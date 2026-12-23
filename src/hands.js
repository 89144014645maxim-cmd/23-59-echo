// Watch hands cut the way a watchmaker cuts them: bevelled blades with a sharp ridge, an open ring, a counterweight, a stacked hub with a slotted screw.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, col, mix, part } from './core.js';

/* a long faceted blade: pts = [distance, half width, ridge height]; flat facets, so one side catches the light while the other stays dark */
function blade(pts, y0, c, o = {}) {
  const P = [], C = [], A = col(c), B = col(o.c2 || c), tri = (a, b, d, k) => { P.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) C.push(k); };
  for (let i = 0; i < pts.length - 1; i++) { const [d0, w0, h0] = pts[i], [d1, w1, h1] = pts[i + 1]; for (const s of [-1, 1]) { const e0 = [s * w0, y0, -d0], e1 = [s * w1, y0, -d1], r0 = [0, y0 + h0, -d0], r1 = [0, y0 + h1, -d1], b0 = [s * w0, y0 - .05, -d0], b1 = [s * w1, y0 - .05, -d1], n = .86 + .14 * Math.sin(i * 12.9 + s) - (o.wear ? Math.max(0, Math.sin(i * 5.3)) * .12 : 0); if (s < 0) { tri(e0, r1, r0, n); tri(e0, e1, r1, n); tri(b0, e1, e0, n * .5); tri(b0, b1, e1, n * .5); } else { tri(e0, r0, r1, n); tri(e0, r1, e1, n); tri(b0, e0, e1, n * .5); tri(b0, e1, b1, n * .5); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); const q = part(g, { c, me: o.e ? 0 : .82, ro: o.ro ?? .24, e: o.e || .34 }), k = q.attributes.color, L = pts[pts.length - 1][0]; for (let i = 0; i < k.count; i++) { const u = Math.max(0, Math.min(1, -P[i * 3 + 2] / L)), f = C[i]; k.setXYZ(i, mix(A.r, B.r, u) * f, mix(A.g, B.g, u) * f, mix(A.b, B.b, u) * f); } return q;
}
const seg = (a, b, n, w, h) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [mix(a, b, u), w(u), h(u)]; });
/* outline underneath, a dark steel copy a little wider: it separates the gold from the stone */
const under = (p, y) => blade(p.map(([d, w, h]) => [d, w + .035, h * .3]), y - .045, '#1c0f0a', { ro: .5, e: .01 });
const tor = (R, r, o, n = 30, arc = TAU) => part(new THREE.TorusGeometry(R, r, 6, n, arc), o), cyl = (a, b, h, n, o) => part(new THREE.CylinderGeometry(a, b, h, n), o);
const G = { c: '#c8842c', c2: '#ffe2a0', me: .8, ro: .22, e: .3 }, D = { c: '#2a1610', me: 1, ro: .42 }, R90 = Math.PI / 2;

export function minuteHand(L = 5.8) {
  const y = .1, r = L * .645, R = .33, sh = seg(.2, r - R + .02, 14, u => .115 - .045 * u, u => .1 - .03 * u), lf = [[r + R - .03, .05, .06], [r + R + .12, .1, .08], [r + R + .34, .25, .12], [r + R + .5, .27, .125], [r + R + .9, .17, .1], [L - .28, .075, .07], [L, .004, .02]], tl = seg(.2, 1.12, 5, u => .1 + .02 * u, () => .09);
  const back = q => q.rotateY(Math.PI);
  return mergeGeometries([under(sh, y), under(lf, y), blade(sh, y, '#b87426', { c2: '#f2bc62', wear: 1 }), blade(lf, y, '#e0a040', { c2: '#fff0c0', ro: .14 }), back(under(tl, y)), back(blade(tl, y, '#b87426', { c2: '#d89a48' })),
    tor(R, .062, { ...G, r: [R90, 0, 0], s: [1, 1, .8], p: [0, y + .03, -r] }), tor(R, .1, { ...D, r: [R90, 0, 0], s: [1, 1, .35], p: [0, y - .05, -r] }), tor(R * .62, .022, { ...G, r: [R90, 0, 0], p: [0, y + .02, -r] }), part(new THREE.OctahedronGeometry(.1, 0), { c: '#ff8a30', c2: '#ffe9a8', e: 2.6, me: 0, ro: .1, s: [1, .5, 1.25], p: [0, y + .05, -r] }), ...[0, 1, 2, 3].map(i => cyl(.018, .018, R * .42, 5, { ...G, r: [R90, i * R90 + Math.PI / 4, 0], p: [Math.sin(i * R90 + Math.PI / 4) * R * .8, y + .02, -r - Math.cos(i * R90 + Math.PI / 4) * R * .8] })),
    /* volutes either side of the ring, crescent counterweight behind the hub */
    ...[-1, 1].flatMap(s => [tor(.13, .03, { ...G, r: [R90, 0, 0], p: [s * .19, y, -(r - R - .16)] }, 16, 4.4), part(new THREE.SphereGeometry(.045, 8, 6), { ...G, p: [s * .19, y, -(r - R - .16)] })]),
    tor(.3, .075, { ...G, r: [R90, 0, 0], s: [1, .8, 1], p: [0, y, 1.38] }, 26), tor(.3, .11, { ...D, r: [R90, 0, 0], s: [1, .35, 1], p: [0, y - .05, 1.38] }, 26), part(new THREE.SphereGeometry(.09, 10, 8), { ...G, p: [0, y, 1.76] }),
    /* lume line in the leaf */
    blade([[r + R + .3, .05, .02], [r + R + .5, .06, .02], [L - .45, .012, .01]], y + .125, '#ffb850', { c2: '#fff0c0', e: 1.5, ro: .4 })]);
}
export function hourHand(L = 3.6) {
  const y = .05, r = L * .56, R = .3, sh = seg(.2, r - R + .02, 8, u => .16 - .05 * u, () => .09), sp = [[r + R - .03, .07, .06], [r + R + .16, .12, .08], [r + R + .26, .4, .11], [r + R + .44, .44, .13], [r + R + .7, .27, .1], [L - .16, .09, .06], [L, .004, .02]], tl = seg(.2, .85, 4, u => .13 + .05 * u, () => .08), back = q => q.rotateY(Math.PI);
  return mergeGeometries([under(sh, y), under(sp, y), blade(sh, y, '#a8641e', { c2: '#e0a450', wear: 1 }), blade(sp, y, '#d08c34', { c2: '#ffe0a0', ro: .16 }), back(under(tl, y)), back(blade(tl, y, '#a8641e')), tor(R, .07, { ...G, r: [R90, 0, 0], s: [1, .8, 1], p: [0, y + .02, -r] }), tor(R, .11, { ...D, r: [R90, 0, 0], s: [1, .35, 1], p: [0, y - .04, -r] }), part(new THREE.OctahedronGeometry(.12, 0), { c: '#58b8ff', c2: '#d8f4ff', e: 1.8, ro: .1, s: [1, .5, 1], p: [0, y + .04, -r] })]);
}
export function hub() {
  return mergeGeometries([cyl(.52, .56, .1, 30, { ...D, p: [0, .06, 0] }), cyl(.44, .5, .1, 30, { c: '#8a4e18', c2: '#e8a850', me: 1, ro: .22, p: [0, .14, 0] }), tor(.4, .035, { ...G, r: [R90, 0, 0], p: [0, .2, 0] }, 30), cyl(.3, .36, .1, 26, { c: '#24345c', c2: '#7a9ce0', me: 1, ro: .2, p: [0, .23, 0] }), part(new THREE.SphereGeometry(.24, 18, 8, 0, TAU, 0, R90), { ...G, s: [1, .55, 1], p: [0, .27, 0] }), part(new THREE.BoxGeometry(.4, .05, .06), { c: '#1a0d08', ro: .7, r: [0, .5, 0], p: [0, .385, 0] }), ...Array.from({ length: 12 }, (_, i) => part(new THREE.SphereGeometry(.035, 6, 5), { ...G, p: [Math.sin(i / 12 * TAU) * .47, .2, Math.cos(i / 12 * TAU) * .47] }))]);
}
