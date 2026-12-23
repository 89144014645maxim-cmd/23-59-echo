// What every guardian gains on top of the parts it already has. rule(q,o): how a round part is treated ('keep', 'blade', null = replaced by something finer, {pt, fur}); hr: the same for cut parts.
const S = Math.sin, C = Math.cos, TAU = Math.PI * 2, HX = Math.PI / 2;
const lock = v => .5 + .6 * S(v * 2.2) - v * v * .95, quill = v => Math.pow(S(Math.PI * Math.pow(v * .93 + .04, .6)), .6), petal = v => Math.pow(S(Math.PI * Math.pow(v * .86 + .06, .78)), .55);
const face = (c, r, up) => p => up ? [(p.x - c[0]) / r, (1 - (p.z - c[2]) / r) / 2] : [(p.x - c[0]) / r, ((p.y - c[1]) / r + 1) / 2];
const GOLD = { c: '#b87a2c', c2: '#ffdc8a', me: 1, ro: .26 };
export const DETAIL = {
  /* ---- the cuckoo: feathers in rows, a barred breast, a shingled roof, a real clock face ---- */
  7: {
    pt: 14, h: .04, k: .14, tris: 3800, cy: 1.2, hard: 5, eye: { c: '#ffb82a', e: .35, lid: '#6a3a1a', k: 1.16, ang: .36, bpt: 14 },
    hr: (o, g) => o.c === '#fff4d8' ? { pt: 12, uv: 1, U: uv(g, face([0, .8, 0], .4)) } : o.c === '#8a4a1c' ? null : o.c === '#ffa030' || o.c === '#e86a10' ? { pt: 10 } : /^#(8a3422|a84430)$/.test(o.c) ? null : 0,
    bl: q => ({ n: 1, cb: '#3a1c0c', bars: 3, prof: quill, nv: 6, curl: -.35, cup: .25, W: 1.7 }),
    add(W, { R }) {
      /* body and head */
      W.coat([20, 20, 20, 20, 20, 18, 16], (r, i, n) => { const a = (i + (r % 2) * .5) / n * TAU, y = .42 + r * .2, f = C(a); if (f > .8 && y < 1.3 && Math.abs(S(a)) < .52 && y > .3 && y < 1.2) return null; const br = f > .35 && y < 1.5; return { o: [S(a) * 2, y, C(a) * 2], d: [-S(a), 0, -C(a)], dir: [S(a) * .2, -1, C(a) * .2], L: R(.34, .42), W: R(.1, .125), c: br ? '#d8b078' : '#5a3014', c2: br ? '#fff0d0' : ['#b8763a', '#9a5c2a', '#c88a48'][i % 3], cb: br ? '#7a4a24' : '#3a1c0c', bars: br ? 2 : 0, lift: .16, curl: -.3, nv: 3 }; });
      W.coat([18, 20, 20, 16, 11], (r, i, n) => { const a = (i + (r % 2) * .5) / n * TAU, y = 1.56 + r * .165; if (C(a) > .62) return null; return { o: [S(a) * 2, y, .1 + C(a) * 2], d: [-S(a), 0, -C(a)], dir: [S(a) * .3, -1, C(a) * .3 - .2], L: .26, W: .075, c: '#5a3014', c2: '#d09a58', lift: .2, nv: 3 }; });
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3; W.blade([s * .24 + S(a) * .16, 1.95 + C(a) * .17, .53 + .02 * C(a)], [S(a), C(a), -.35], [S(a) * .3, C(a) * .3, 1], .13, .045, { c: '#8a4c20', c2: '#f0c890', nv: 2 }); }
      for (let i = -3; i <= 3; i++) W.blade([i * .07, .62, -.62], [i * .24, .12 - Math.abs(i) * .03, -1], [0, 1, 0], .95 - Math.abs(i) * .05, .12, { c: '#4a2610', c2: '#c88a48', cb: '#fff0d0', bars: 2.5, prof: quill, nv: 6, curl: .25, rig: [3, .03, i * .3, 0] });
      for (let i = 0; i < 5; i++) W.blade([(i - 2) * .05, 2.36, .28], [(i - 2) * .12, .8, .2], [0, .2, 1], R(.22, .32), .05, { c: '#8a4c20', c2: '#ffcf8a', curl: -.8, nv: 4 });
      /* the roof gets shingles, a carved edge and a chain with cones */
      for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const u = .1 + r * .19, z = -.6 + i * .215 + (r % 2) * .1; W.blade([s * (u * .75), 2.88 - u * .66, z], [s * .75, -.66, 0], [s * .66, .75, 0], .27, .115, { c: '#5a1c14', c2: ['#c8583a', '#a84030', '#e07850'][(i + r * 2) % 3], pt: 5, cup: .06, nv: 2, prof: v => v > .8 ? .8 : 1, ro: .7 }); }
      for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) W.part(tor(.03, .009, 8, 5), { ...GOLD, r: [0, i % 2 * HX, 0], p: [s * .22, .36 - i * .05, .9], rig: [3, .02, 0, 0] }); }
      W.part(tor(.44, .025, 34), { ...GOLD, p: [0, .8, .87] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; W.part(sph(.022, 7, 5), { ...GOLD, p: [S(a) * .44, .8 + C(a) * .44, .89] }); }
    }
  },
  /* ---- the pendulum: engraved brass, rivets, a wet eye behind heavy lids ---- */
  8: {
    pt: 4, h: .05, hard: 4,
    rule: (q, o) => o.c === '#fff6e0' || o.c === '#e8203a' || o.c === '#12040a' || o.c === '#fff' ? null : 'keep',
    add(W) {
      W.eye([0, 1, .17], .5, { c: '#ff2a44', e: .9, pu: 1, sz: .72, sy: .9 });
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, l = i % 2 ? .1 : .16; W.part(box(.02, l, .02), { c: '#ffe0a0', me: 1, ro: .3, r: [0, 0, -a], p: [S(a) * .64, 1 + C(a) * .64, .155] }); }
      for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; W.part(sph(.035, 9, 6), { ...GOLD, s: [1, 1, .6], p: [S(a) * 1, 1 + C(a), .12] }); }
      for (const [R, r] of [[.94, .02], [.8, .015], [.58, .022]]) W.part(tor(R, r, 44), { ...GOLD, p: [0, 1, .165] });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (const k of [-1, 1]) W.part(tor(.11, .018, 14, 5, 4), { ...GOLD, r: [0, 0, -a + k * .9 + 2.2], p: [S(a + k * .11) * .88, 1 + C(a + k * .11) * .88, .17] }); }
      for (const s of [-1, 1]) { const rg = [14, -s * .5, .1, 1 + s * .33]; for (let i = -3; i <= 3; i++) W.part(sph(.028, 8, 6), { ...GOLD, p: [i * .13, 1 + s * (.42 - Math.abs(i) * .025), .36 - Math.abs(i) * .035], rig: rg }); W.part(tor(.44, .022, 26, 6, Math.PI * .8), { c: '#ffe0a0', me: 1, ro: .25, s: [1, .30, 1], r: [0, 0, s > 0 ? Math.PI * 1.1 : Math.PI * .1], p: [0, 1 + s * .17, .41], rig: rg }); }
      W.part(cyl(.09, .12, .5, 14), { ...GOLD, p: [0, 2.2, 0] }); W.part(tor(.14, .04, 18), { ...GOLD, p: [0, 2.5, 0] }); W.part(cyl(.17, .17, .1, 16), { ...GOLD, p: [0, 2.02, 0] });
    }
  },
  /* ---- the spider: velvet and bristles, a working dial on the back, eight wet eyes ---- */
  12: {
    pt: 1, fur: .06, h: .034, k: .12, tris: 5200, cy: .8, hard: 14, eye: { c: '#ff2a50', e: 1.3, pu: 4, k: 1.25, lid: '#2a1448', lpt: 14, yaw: .35, up_: .1 },
    rule: (q, o) => o.c === '#241038' ? { pt: 14, fur: 0 } : 0,
    hr: (o, g) => o.c === '#fff2d0' ? { pt: 12, U: uv(g, face([0, 1.47, -.84], .35, 1)) } : o.c === '#3a1a10' ? null : o.c === '#e0c8ff' || o.c === '#fff4dc' ? { pt: 10 } : /^#(5a3a86|c09af0)$/.test(o.c) ? null : o.me ? { pt: 4 } : 0,
    add(W, { R }) {
      const ab = [11, .5, 0, -.2]; W.coat([12, 14, 14, 12], (r, i, n) => { const a = (i + r * .4) / n * TAU, y = .62 + r * .17; return { o: [S(a) * 2, y, -.78 + C(a) * 2], d: [-S(a), 0, -C(a)], dir: [S(a) * .5, .25, C(a) * .5 - .8], L: R(.2, .3), W: .018, c: '#3a1c60', c2: '#c8a0ff', lift: .75, nv: 2, nu: 1, pt: 14, rig: ab }; });
      for (let i = 0; i < 7; i++) W.part(tor(.05, .012, 10, 5), { ...GOLD, p: [S(i * 2.4) * .2, 1.545, -.84 + C(i * 2.4) * .2], r: [HX - .28, 0, 0], rig: ab }); W.part(tor(.42, .03, 32), { ...GOLD, r: [HX - .28, 0, 0], p: [0, 1.44, -.83], rig: ab });
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) W.add([s * (.3 + j * .09), 1.02 + j * .16 - .1, -.62 - j * .22], .12, [1, .5, 1.3], { c: '#8a4ad0', c2: '#d8a8ff', rig: ab, k: .06, fur: .05 });
      W.coat([10, 12], (r, i, n) => { const a = -1.9 + i / (n - 1) * 3.8, y = 1.02 + r * .06; return { o: [S(a) * 2, y, .14 + C(a) * 2], d: [-S(a), -.1, -C(a)], dir: [S(a) * .4, .9, -.3], L: R(.12, .2), W: .015, c: '#3a1c60', c2: '#e8ccff', lift: .8, nv: 2, nu: 1, pt: 14 }; });
    }
  },
  /* ---- the Rose Queen: curling petals with veins, porcelain face, leaves and lashes ---- */
  25: {
    pt: 15, h: .036, k: .1, tris: 4200, cy: 1.3, hard: 9, eye: { c: '#ffc23a', e: .5, lid: '#c8466e', k: 1.2, ang: .24, bpt: 14, yaw: .3 },
    rule: (q, o) => o.c === '#a01838' ? { pt: 15 } : o.c === '#ff8aa0' ? null : o.c === '#2a6a34' ? { pt: 9 } : o.c === '#2c7a34' ? 'blade' : 0,
    hr: o => o.c === '#2a6a34' ? { pt: 9 } : o.c === '#8a2040' ? { pt: 10 } : 0,
    fromTop: 1, bl: (q, o) => o.c === '#2c7a34' ? { pt: 9, prof: quill, curl: -.8 } : { pt: 3, n: 1, prof: petal, curl: q.p[1] < 1.2 ? .95 : 1.1, cup: q.p[1] < 1.2 ? .5 : .55, nv: 6, nu: 4, cp: 1 },
    add(W, { R }) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; W.blade([S(a) * .3, 1.02, C(a) * .3], [S(a), -.5, C(a)], [S(a) * .5, 1, C(a) * .5], .62, .15, { c: '#1c5a28', c2: '#8fd45c', pt: 9, prof: quill, curl: 1, nv: 5 }); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; W.blade([S(a) * .22, 1.56, C(a) * .2], [S(a), .35, C(a)], [-S(a) * .3, 1, -C(a) * .3], .34, .11, { c: '#a01844', c2: '#ff9ab8', pt: 3, prof: petal, curl: 1.3, nv: 4 }); }
      for (let k = 0; k < 3; k++) for (let i = 0; i < 5 + k * 2; i++) { const a = i / (5 + k * 2) * TAU + k * .7, r = .08 + k * .12; W.blade([S(a) * r, 2.42, -.02 + C(a) * r], [S(a) * (.25 + k * .3), 1, C(a) * (.25 + k * .3)], [S(a), 0, C(a)], .4 - k * .04, .19, { c: '#9a1440', c2: k ? '#ff86a8' : '#ffb8cc', pt: 3, prof: petal, curl: .9, cup: .8, nv: 5, nu: 4 }); }
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) W.blade([s * (.2 + i * .035), 2.06 - i * .015, .535 - i * .02], [s * (.5 + i * .3), .75 - i * .12, .7], [0, .3, 1], .1, .014, { c: '#3a0a1c', c2: '#7a1838', nv: 2, nu: 1, pt: 14, cup: 0 }); W.add([s * .27, 1.87, .33], .1, [1, .75, .6], { c: '#ff9ab0', c2: '#ffb4c4', k: .06 }); W.add([s * .42, 1.96, .05], .08, [.6, 1.1, .8], { c: '#ffd8c8', c2: '#fff0e6', k: .04 }); }
      W.add([0, 1.9, .47], .05, [.8, 1, 1], { c: '#ffcaba', c2: '#fff0e6', k: .05 }); W.add([0, 1.735, .425], .055, [1.3, .5, .7], { c: '#c42650', c2: '#e04870', k: .02, ro: .3 });
      W.part(tor(.16, .025, 20), { ...GOLD, r: [HX - .2, 0, 0], p: [0, 1.6, .06] }); W.part(sph(.06, 10, 8), { c: '#ff3a70', e: 1.3, ro: .05, p: [0, 1.52, .27] }, { pt: 11 });
    }
  },
  /* ---- the archivist: one smooth wet body, tapering arms, bound books ---- */
  29: {
    pt: 8, h: .05, k: .2, kk: 1, tris: 7600, cy: 1, hard: 6, eye: { c: '#ffc048', e: .4, pu: 2, lid: '#33479a', k: 1.22, ang: .3, yaw: .3, bpt: 8 },
    rule: (q, o) => o.c === '#ffd0c8' ? { pt: 15 } : o.c === '#2c3f8e' && q.r < .22 ? { k: .13 } : o.c === '#ffd0a8' ? { pt: 8 } : 0,
    hr: o => o.c === '#f0e4c4' ? { pt: 13 } : o.me ? { pt: 4 } : { pt: 6 },
    add(W, { R }) {
      W.add([0, .98, .7], .11, [1.5, .55, .8], { c: '#1a1440', c2: '#3a2c70', k: .04 }); for (const s of [-1, 1]) { W.add([s * .29, 1.3, .55], .27, [1, 1, .8], { c: '#33479a', c2: '#7a94ec', k: .1 }); W.add([s * .34, .98, .5], .17, [1.1, .8, .7], { c: '#4a5cc0', c2: '#ff9ac0', k: .12 }); }
      for (let i = 0; i < 10; i++) { const a = R(0, TAU), y = R(1.5, 2.3), h = W.hit([S(a) * 2, y, C(a) * 2 - .1], [-S(a), 0, -C(a)]); if (h) W.add([h.x, h.y, h.z], R(.03, .07), [1, 1, 1], { c: '#6a88e8', c2: '#b8ccff', k: .04 }); }
      for (const [x, y, z, a, b, c] of [[-1.28, .62, .62, .2, 0, .15], [1.3, .7, .5, .2, 1, .15], [-1, .72, -1.05, .2, 2, .15]]) for (const k of [-1, 1]) W.part(box(.54, .175, .03), { ...GOLD, r: [a, b, c], p: [x + S(b) * k * .12, y, z + C(b) * k * .12], rig: [6, .09, b * 2, 0] });
      W.part(tor(.45, .025, 28), { ...GOLD, r: [HX + .1, 0, 0], p: [0, 2.35, -.12] }); for (let i = 0; i < 9; i++) W.blade([.66 + S(i) * .02, 2.02, .1 + C(i) * .02], [S(i * .7) * .12, -1, C(i * .7) * .12], [S(i * .7), 0, C(i * .7)], .24, .012, { c: '#c87a20', c2: '#ffe090', nv: 2, nu: 1, pt: 6, rig: [3, .04, 0, 0] });
    }
  },
  /* ---- the sphinx: short golden fur, folded headdress, wings of long feathers ---- */
  35: {
    pt: 1, fur: .035, h: .036, k: .14, tris: 6200, cy: 1, eye: { c: '#3ad8ff', e: .6, pu: 1, lid: '#c08850', lpt: 15, k: 1.12, ang: .22, bpt: 15 },
    rule: (q, o) => o.c === '#d89a58' ? { pt: 15, fur: 0 } : o.c === '#c07a40' ? { pt: 15, fur: 0 } : o.c === '#ff9a7a' ? { pt: 15, fur: 0 } : o.c === '#0f4a8a' && q.r > .5 ? { pt: 6, fur: 0 } : 0,
    hr: (o, g) => o.c === '#fff6e0' ? { pt: 12, U: uv(g, face([0, .86, 0], .3)) } : o.c === '#0f4a8a' ? { pt: 6 } : o.c === '#6a2414' ? null : 0,
    bl: (q, o) => ({ n: 1, prof: quill, nv: 6, cp: 1.1, curl: -.3 }),
    add(W, { R }) {
      W.add([0, 1.775, .64], .075, [1.5, .42, .7], { c: '#a8483a', c2: '#d87860', k: .025, pt: 15, fur: 0, ro: .4 }); for (const s of [-1, 1]) { W.add([s * .09, 1.86, .62], .1, [1, .7, .7], { c: '#e0a868', c2: '#ffe0ae', k: .05, pt: 15, fur: 0 });  }
      for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const u = i / 8, rg = [12, .5, .4, 1.1]; W.blade([s * (.42 + u * .2), 1.36 - r * .07 - u * .08, -.42 - u * .32], [s * (.55 + u * .5), .42 - u * .5 - r * .1, -1], [s * .5, 1, .1], (.95 - r * .24) * (1 - u * .18), .095, { c: r === 1 ? '#a86a18' : '#0c3a78', c2: r === 1 ? '#ffe08a' : r ? '#ffffff' : '#4ab8ff', prof: quill, nv: 5, curl: -.45, rig: rg }); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; W.blade([.06 + S(a) * .05, 1.86, -1.84 + C(a) * .05], [S(a) * .5, 1, C(a) * .5], [S(a), .2, C(a)], .42, .05, { c: '#0c3a78', c2: '#4ab8ff', prof: lock, pt: 16, nv: 4, curl: -.6, rig: [3, .24, -2, 0] }); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) W.blade([s * (.13 + i * .03), 1.84 - i * .03, .7], [s, .08 - i * .14, .25], [0, 1, 0], .3, .008, { c: '#fff', c2: '#fff', nv: 3, nu: 1, pt: 14, curl: .3, cup: 0 });
    }
  },
  /* ---- the owl: soft facial discs, layered feathers, eyes with a star inside ---- */
  38: {
    pt: 14, h: .045, k: .16, tris: 3400, cy: 1.2,
    rule: (q, o) => ['#fffbe8', '#140a3a', '#fff', '#5a50b0', '#ffb040'].includes(o.c) ? null : 0,
    hr: o => o.c === '#3c2a7c' ? null : o.e === 1.2 && o.c2 === '#fffbe0' ? { re: { e: 0, me: 1, ro: .25 }, pt: 4 } : o.c === '#ff9a20' ? { pt: 10 } : 0,
    bl: (q, o) => ({ n: 1, prof: quill, nv: 6, curl: -.35, cb: '#12103e', bars: 3, nu: 2 }),
    add(W, { R }) {
      for (const s of [-1, 1]) {
        W.add([s * .38, 1.62, .55], .4, [1, 1, .45], { c: '#ffc868', c2: '#fff0c8', k: .08 }); W.eye([s * .38, 1.62, .72], .265, { c: '#ffc21e', e: .55, pu: 3, sz: .7, sy: 1, ry: s * .16, rx: -.12, lid: '#5a48a8', lid2: '#8a78e0', lpt: 14, sd: s, ang: .22, up: .92, lo: .45 });
        for (const [n, r, l, c, c2] of [[22, .3, .22, '#e89a30', '#fff2c8'], [20, .24, .16, '#fff0c0', '#ffd070']]) for (let i = 0; i < n; i++) { const a = i / n * TAU + r; W.blade([s * .38 + S(a) * r, 1.62 + C(a) * r, .73 - r * .1], [S(a), C(a), -.38], [S(a) * .3, C(a) * .3, 1], l, .05, { c, c2, nv: 3, curl: .4 }); }
        for (let i = 0; i < 9; i++) W.blade([s * (.44 + i * .02), 2.02 - i * .012, .28 - i * .03], [s * (.32 + i * .03), 1, -.1 - i * .05], [-s * .2, 0, 1], R(.42, .6) - i * .02, .06, { c: '#3a2a80', c2: i % 3 ? '#c8bcff' : '#ffd890', nv: 4, curl: -.3 });
      }
      W.coat([24, 26, 28, 28, 26, 22, 18, 14, 10], (r, i, n) => { const a = (i + (r % 2) * .5) / n * TAU, y = .32 + r * .215, f = C(a); if (f > .35 && y > 1.28 && y < 2) return null; const b = f > .5 && y < 1.3; return { o: [S(a) * 2.2, y, C(a) * 2.2], d: [-S(a), 0, -C(a)], dir: [S(a) * .2, -1, C(a) * .2], L: b ? R(.24, .3) : R(.34, .42), W: b ? .1 : R(.11, .135), c: b ? '#c8b4e8' : '#2c1f68', c2: b ? ['#fff4e6', '#f0e2f4', '#ffeed8'][(i + r) % 3] : ['#8a78e8', '#6f60cc', '#a294f8'][(i * 2 + r) % 3], cb: b ? '#8a78d0' : '#1c1450', bars: b ? 1 : 0, lift: b ? .1 : .16, curl: b ? -.15 : -.3, nv: 3 }; });
      for (let i = 0; i < 5; i++) W.blade([(i - 2) * .05, 1.76 - Math.abs(i - 2) * .03, .86], [(i - 2) * .3, 1, .1], [0, 0, 1], .26, .05, { c: '#8a78e8', c2: '#fff4d8', nv: 3 });
      for (let i = -3; i <= 3; i++) W.blade([i * .1, .4, -.72], [i * .22, -.35, -1], [0, 1, -.3], .85, .13, { c: '#2c1f68', c2: '#9a8cf4', cb: '#12103e', bars: 3, prof: quill, nv: 6, curl: .3 });
    }
  },
  /* ---- Asterius: real fur with a mane, ridged horns, hands ---- */
  39: {
    pt: 1, fur: .1, h: .045, k: .15, tris: 7000, cy: 1.8, hard: 6, eye: { c: '#ffb52e', e: .5, lid: '#2a2270', lpt: 14, k: 1.2, ang: .34, bpt: 1 },
    rule: (q, o) => o.c === '#7a68c8' ? { pt: 15, fur: 0 } : o.c === '#4a3ea0' ? { fur: .04 } : o.c === '#140c30' ? { pt: 15, fur: 0 } : (o.c === '#7a4a18' || o.c === '#d8a860') && q.r < .17 ? { pt: 10, fur: 0 } : o.e > 3 ? null : 0,
    hr: o => /^#(120d34|0e0a28)$/.test(o.c) ? null : o.c === '#5a3410' ? { pt: 10 } : /^#(7a1f3a|a83848)$/.test(o.c) ? { pt: 6 } : o.c === '#3a1e10' ? { pt: 5 } : 0,
    add(W, { R }) {
      for (const q of W.S) if (q.c === '#7a4a18' || q.c === '#d8a860') { q.k = .09; q.r0 = q.r1 = Math.max(q.r0, .045); q.e = 0; q.c = q.a[1] > 3.2 ? '#fff0d0' : q.a[1] > 3.02 ? '#d0a878' : '#7a4a28'; q.c2 = '#fff0d0'; }
      for (const s of [-1, 1]) { const am = [14, s > 0 ? 2.5 : 1.1, 0, 2.02]; for (let i = 0; i < 4; i++) W.add([s * (1.0 + i * .085), .78, .42 - Math.abs(i - 1.5) * .02], .075, [1, 1.7, 1.1], { c: '#4a3ea0', c2: '#8a7cd8', rig: am, k: .03, pt: 15, fur: 0 }); W.add([s * .9, .92, .4], .075, [1, 1.4, 1], { c: '#4a3ea0', c2: '#8a7cd8', rig: am, k: .03, pt: 15, fur: 0 }); W.add([s * .34, 1.86, .52], .32, [1, .7, .55], { c: '#4a3ea0', c2: '#a89cf0', k: .07, fur: .05 }); W.add([s * 1.14, 1.72, .2], .2, [1, 1.25, 1], { c: '#17123e', c2: '#5a4cc0', k: .08, rig: am }); for (let j = 0; j < 2; j++) W.add([s * .15, 1.42 - j * .2, .69 - j * .03], .14, [1, .75, .5], { c: '#4a3ea0', c2: '#a89cf0', k: .04, fur: .03 }); }
      for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { const a = (i + r * .37) / 26 * TAU, y = 2.62 - r * .14; if (C(a) > .75 && r < 2) continue; const h = W.hit([S(a) * 2, y, .05 + C(a) * 2], [-S(a), -.05, -C(a)]); if (!h) continue; const n = W.grad(h); W.blade([h.x, h.y, h.z], [S(a) * .5, -1, C(a) * .45], [n.x, n.y, n.z], R(.42, .66), R(.06, .1), { c: '#0c0828', c2: ['#5a4cc8', '#8a7cf0', '#3a2f98'][(i + r) % 3], curl: R(-.5, .2), twist: R(-.7, .7), cup: .7, nv: 5, pt: 16, prof: lock }); }
      for (let i = 0; i < 26; i++) { const x = (i % 7 - 3) * .07, z = .55 - Math.floor(i / 7) * .16, h = W.hit([x, 4, z], [0, -1, 0]); if (h) W.blade([h.x, h.y - .02, h.z], [x * 2.5 + R(-.2, .2), .5, .75 - i * .04], [0, 1, 0], R(.26, .4), .06, { c: '#0c0828', c2: i % 3 ? '#5a4cc8' : '#a294ff', curl: -1.5, twist: R(-.5, .5), cup: .7, nv: 4, prof: lock, pt: 16 }); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; for (const s of [-1, 1]) W.blade([s * .38 + S(a) * .2, .42, C(a) * .2 - .01], [S(a) * .6, -1, C(a) * .6], [S(a), .2, C(a)], .24, .06, { c: '#0c0828', c2: '#5a4cc8', cup: .5, nv: 3, prof: lock, pt: 16, rig: [2, .62, s > 0 ? 0 : Math.PI, 1] }); }
      for (const [x, y] of [[.32, 2.08], [-.52, 1.6], [.6, 1.7], [-.25, 1.35], [-.62, 2.2]]) { const h = W.hit([x, y, 2], [0, 0, -1]); h && W.part(new W.T.OctahedronGeometry(.04, 0), { c: '#fff2c8', e: 2.4, ro: .2, s: [1, 1.5, .5], p: [h.x, h.y, h.z + .06] }, { pt: 0 }); }
    }
  }
};
import * as THREE from 'three';
const tor = (R, r, n = 24, m = 7, arc = TAU) => new THREE.TorusGeometry(R, r, m, n, arc), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), sph = (r, a, b) => new THREE.SphereGeometry(r, a, b), cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
function uv(g, f) { const p = g.attributes.position, U = []; for (let i = 0; i < p.count; i++) U.push(...f({ x: p.getX(i), y: p.getY(i), z: p.getZ(i) })); return U; }
