// refines the guardians: node tools/bosses.mjs [7,8,...] -> js/bossgeo.js
import fs from 'fs'; import { build } from 'esbuild'; import { pathToFileURL } from 'url';
const tmp = new URL('./boss/.bake.mjs', import.meta.url); await build({ entryPoints: [new URL('./boss/bake.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: tmp.pathname, loader: { '.webp': 'dataurl' }, logLevel: 'error' }); const { bake, pack, DETAIL } = await import(tmp.href); fs.unlinkSync(tmp);
const F = new URL('../js/bossgeo.js', import.meta.url), old = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8').replace(/^window\.BOSSGEO=/, '').replace(/;$/, '')) : {}, L = process.argv[2] ? process.argv[2].split(',') : Object.keys(DETAIL);
for (const t of L) { const a = Date.now(), [h, d] = pack(await bake(+t)); old[t] = [h, d.toString('base64')]; console.log(t, 'verts', h.n, 'tris', h.i / 3, 'body', h.body / 3, (d.length / 1024 | 0) + 'KB', Date.now() - a + 'ms'); }
fs.writeFileSync(F, 'window.BOSSGEO=' + JSON.stringify(old) + ';'); console.log((fs.statSync(F).size / 1024 | 0) + 'KB');
