import { UI } from '../ui.js';
// Opens a page: the words first, then the place itself. Place: a Stage; book: its names and texts.
export function boot(Place, book) {
  const q = new URLSearchParams(location.search); if (q.has('shot')) document.body.classList.add('shot', q.has('ui') ? 'ui' : 'bare');
  // Two fingers zoom the 3D view, never the page: Safari ignores the viewport's own setting, so its gesture is refused here, and a page that is enlarged all the same is put back.
  for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); let tap = 0; document.addEventListener('touchend', (e) => { const t = e.timeStamp; if (t - tap < 320 && !e.target.closest('button, dialog') && e.cancelable) e.preventDefault(); tap = t; }, { passive: false });
  { const vv = window.visualViewport, m = document.querySelector('meta[name=viewport]'), c = m.content; let w = 0; vv?.addEventListener('resize', () => { if (vv.scale > 1.02 && !w) w = setTimeout(() => { w = 0; if (vv.scale <= 1.02) return; m.content = c.replace('initial-scale=1', 'initial-scale=1.0001'); requestAnimationFrame(() => { m.content = c; scrollTo(0, 0); }); }, 250); }); }
  const ui = q.has('shot') && !q.has('ui') ? null : new UI(book);   // first, so that it can say what went wrong
  const bad = (e) => { window.__bad = String(e); console.error(e); ui?.fail(e.net ? 'net' : /webgl|context|shader/i.test(String(e)) ? 'gpu' : 'odd'); };
  try { const w = new Place(document.getElementById('view'), q, ui); window.__world = w; w.start().catch(bad); } catch (e) { bad(e); }
}
