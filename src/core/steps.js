// Long work done a little at a time. A builder is a generator that yields wherever it can be put down for a moment, so that the page keeps drawing and answering while it goes on.
export const whole = (gen) => { for (;;) { const r = gen.next(); if (r.done) return r.value; } };
export const rest = () => new Promise((r) => (document.hidden ? setTimeout(r, 4) : requestAnimationFrame(r)));   // the next picture
export const breath = () => new Promise((r) => setTimeout(r));                                                  // no picture to wait for: only let the page answer
// Yield to input between image layers without the nested timer delay on
// engines that expose the scheduling API. Safari can keep using breath().
export const nextSheet = () => globalThis.scheduler?.yield?.() ?? breath();
// slice: milliseconds of work between two pauses; on(n): how many steps are done
export async function steps(gen, { slice = 30, pause = breath, on, stop } = {}) { let t = performance.now(), n = 0; for (;;) { const r = gen.next(); if (r.done) return r.value; n++; if (performance.now() - t < (slice.call ? slice() : slice)) continue; on?.(n); await pause(); if (stop?.()) return null; t = performance.now(); } }
