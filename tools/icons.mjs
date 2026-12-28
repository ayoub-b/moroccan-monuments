// Draws the icons a phone shows on its home screen: the tower of the page's own home button, drawn in code like everything else. node tools/icons.mjs
import { createRequire } from 'module'; const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const TOWER = 'M8 21V6.5h8V21M6 21h12M8 11h8M10.5 21v-4.5a1.5 1.5 0 0 1 3 0V21M8 6.5V4h1.6v1.2h1.6V4h1.6v1.2h1.6V4H16v2.5';   // the same path as #home in index.html
// share: how much of the square the 24-unit drawing takes. A maskable icon may be cut to a circle, so its drawing stays inside the middle.
const svg = (px, share) => { const s = px * share / 24, o = (px - 24 * s) / 2; return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"><rect width="${px}" height="${px}" fill="#16211d"/><g transform="translate(${o} ${o - s * .5}) scale(${s})" fill="none" stroke="#f3ede2" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"><path d="${TOWER}"/></g></svg>`; };
const b = await pw.chromium.launch(), p = await b.newPage({ deviceScaleFactor: 1 });
for (const [name, px, share] of [['icon-192', 192, .74], ['icon-512', 512, .74], ['icon-maskable-512', 512, .54], ['apple-touch-icon', 180, .7]]) {
  await p.setViewportSize({ width: px, height: px }); await p.setContent(`<style>html,body{margin:0}svg{display:block}</style>${svg(px, share)}`); await p.screenshot({ path: `public/icons/${name}.png` }); console.log(name, px);
}
await b.close();
