// The graphics chip of a phone. Safari keeps the page one has just left, with all its shapes, and may then refuse the next one: its 3D context is dead at birth. So a page gives the chip back when it is left, and one that is refused asks again.
const wait = (s) => new Promise((f) => setTimeout(f, s * 1000));
export const dead = (w) => { try { return w.r.getContext().isContextLost(); } catch { return true; } };
// loads the page anew by itself, twice at most in two minutes; false: that has not helped
export function again() { try { const o = JSON.parse(sessionStorage.getItem('again') || '{}'), n = Date.now() - o.t < 12e4 ? o.n : 0; if (n >= 2) return false; sessionStorage.setItem('again', JSON.stringify({ n: n + 1, t: Date.now() })); } catch { return false; } setTimeout(() => location.reload(), 1200); return true; }
// make(canvas) builds the world; five tries in six seconds, each on a canvas of its own, because a canvas keeps its dead context
export async function open(make, ui, bad) {
  let w = null, why = null; for (let i = 0; i < 5; i++) { const el = document.getElementById('view'); try { w = make(el); if (!dead(w)) break; why = new Error('the 3D context was lost at birth'); } catch (e) { why = e; } w = null; try { if (el.getContext('webgl2').isContextLost()) why.mem = true; } catch { /* no 3D at all */ } if (!window.WebGL2RenderingContext) break; if (i < 4) { await wait(.4 * 2 ** i); el.replaceWith(el.cloneNode()); } }
  if (!w) { if (!window.WebGL2RenderingContext || !again()) bad(why); return; } window.__world = w;
  // left: everything goes back to the chip. Seen again from Safari's memory: built anew, at the same spot
  const back = () => { if (!w.gone) return; ui?.stay(true); location.reload(); }; addEventListener('pagehide', () => { if (w.gone) return; w.gone = true; w.sound?.x?.close?.().catch(() => 0); w.r.forceContextLoss(); }); addEventListener('pageshow', (e) => { if (e.persisted) back(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(back, 600); });
  w.start().catch((e) => { if (dead(w)) e.mem = true; if (!w.gone && !(dead(w) && again())) bad(e); });
}
