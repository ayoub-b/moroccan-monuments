// what the cat sees of itself: walking, trotting, running through its eyes, and from behind the ears
(() => { const go = (v) => (t, dt, S, G) => { G.position.z -= v * dt; return { speed: v, eyes: 1 }; }; return [
  { cols: 6, h: 220, n: 6, dt: .06, from: 2, cam: 'eyes', step: go(1.1) }, { cols: 6, h: 220, n: 6, dt: .035, from: 2, cam: 'eyes', step: go(5) },
  { cols: 6, h: 220, n: 6, dt: .06, from: 2, cam: 'ears', fov: 72, step: (t, dt, S, G) => { G.position.z -= 1.1 * dt; return { speed: 1.1 }; } }, { cols: 6, h: 220, n: 6, dt: .06, from: 2, cam: 'side', step: go(1.1) } ]; })()
