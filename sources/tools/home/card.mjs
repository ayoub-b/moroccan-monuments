// The picture that is shown where the link of the front page is shared: the photograph of posters.mjs with the name of the site on it.
// node sources/tools/home/posters.mjs sources/tools/home/posters.json <folder> share, then node sources/tools/home/card.mjs <folder>/share-16.7.png home/pictures/share.jpg
import { createRequire } from 'module'; import { readFileSync, statSync } from 'fs'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const [photo, out] = process.argv.slice(2), u = (f, t) => `data:${t};base64,${readFileSync(f).toString('base64')}`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>@font-face { font-family: M; src: url(${u('home/fonts/el-messiri-latin-600-normal.woff2', 'font/woff2')}); } @font-face { font-family: R; font-weight: 160 700; src: url(${u('home/fonts/readex-pro-latin-wght-normal.woff2', 'font/woff2')}); }
* { margin: 0; } body { width: 1200px; height: 630px; overflow: hidden; position: relative; color: #fff; } img { position: absolute; inset: 0; width: 100%; height: 100%; } i { position: absolute; inset: 0; background: linear-gradient(#0a142a00 42%, #0a142ab8 100%); }
div { position: absolute; left: 52px; bottom: 44px; } h1 { font: 600 104px/.92 M; letter-spacing: -.025em; text-shadow: 0 2px 30px #0a142a80; } p { font: 500 29px/1.3 R; margin-top: 16px; text-shadow: 0 1px 14px #0a142a; }</style>
<img src="${u(photo, 'image/png')}"><i></i><div><h1>Moroccan<br>monuments</h1><p>Explore Rabat and Marrakech in 3D</p></div>`);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); console.log(out, statSync(out).size >> 10, 'KB'); await b.close();
