import { defineConfig } from 'vite'; import { readdirSync, statSync } from 'node:fs'; import { resolve } from 'node:path'; import { list } from './tools/offline.mjs';
const D = 'public/data/', sizes = Object.fromEntries(readdirSync(D).filter((f) => f.endsWith('.json')).map((f) => [f, statSync(D + f).size]));   // for the loading bar
const offline = () => { let out; return { name: 'offline-list', apply: 'build', configResolved(c) { out = resolve(c.root, c.build.outDir); }, closeBundle() { list(out); } }; };   // every file of the build, for the copy a phone keeps
export default defineConfig({ plugins: [offline()], base: './', define: { __SIZES__: JSON.stringify(sizes) }, build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 }, server: { hmr: false } });
