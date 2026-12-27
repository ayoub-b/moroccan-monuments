import { defineConfig } from 'vite'; import { readdirSync, statSync } from 'node:fs';
const D = 'public/data/', sizes = Object.fromEntries(readdirSync(D).filter((f) => f.endsWith('.json')).map((f) => [f, statSync(D + f).size]));   // for the loading bar
export default defineConfig({ base: './', define: { __SIZES__: JSON.stringify(sizes) }, build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 }, server: { hmr: false } });
