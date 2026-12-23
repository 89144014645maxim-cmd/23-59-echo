// writes sw.js: one version = one whole set of files, so old and new code never meet. Run by npm run build
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs'; import { createHash } from 'node:crypto';
const walk = d => readdirSync(d).sort().flatMap(f => { const p = d + '/' + f; return statSync(p).isDirectory() ? walk(p) : [p]; }), hash = L => { const h = createHash('sha1'); for (const f of L) h.update(f).update(readFileSync(f)); return h.digest('hex').slice(0, 10); };
const core = ['index.html', 'manifest.webmanifest', ...walk('js').filter(f => f !== 'js/bossgeo.js'), ...walk('css'), ...walk('fonts'), 'assets/load.webp', ...walk('assets/cast')], media = [...walk('assets'), ...walk('sfx'), 'js/bossgeo.js'].filter(f => !core.includes(f));
writeFileSync('sw.js', `/* made by tools/sw.mjs */
const CORE='core-${hash(core)}',MEDIA='media-${hash(media)}',FILES=${JSON.stringify(core)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CORE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^(core|media)-/.test(n)&&n!==CORE&&n!==MEDIA).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return;const nav=r.mode==='navigate'||u.pathname.endsWith('/');
 e.respondWith((async()=>{const c=await caches.open(CORE),h=await c.match(nav?'index.html':r,{ignoreSearch:true});if(h)return h;const m=await caches.open(MEDIA),q=await m.match(r,{ignoreSearch:true});if(q)return q;const n=await fetch(r);if(n.ok&&/\\/(assets|sfx|js)\\//.test(u.pathname))m.put(r,n.clone()).catch(()=>{});return n})())});
`); console.log('sw.js: core', core.length, 'media', media.length);
