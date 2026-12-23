// npm run build -> js/render3d.js (three.js tree-shaken in, textures inlined, runs from file:// too)
import { build } from 'esbuild';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: 'js/render3d.js', loader: { '.webp': 'dataurl' }, legalComments: 'eof' });
console.log('built js/render3d.js');
