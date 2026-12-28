// out of a groom into a jump, then walk, turn, run, sit
[ // jump out of a groom: rise from t=1.0 frames
 { cols: 10, h: 150, n: 20, dt: 1/20, from: 4.95, cam: 'side', flat: 1, step: (t, dt, S, G, cat) => { if (t < 1/60) cat.wash.next = 1.2; const want = t > 5; if (!want) return { sit: 1 }; if (!S.j) { if (cat.upright > .9) { S.j = t; S.vy = 2.6; } else return { sit: 1, rise: 1 }; } S.vy -= 9.8 * dt; G.position.y = Math.max(0, G.position.y + S.vy * dt); const air = G.position.y > 0 ? 1 : 0; return { air, vy: S.vy }; }, log: (c, S, t) => [+t.toFixed(2), +c.upright.toFixed(2), S.j ? 1 : 0] },
 { cols: 10, h: 130, n: 10, dt: 1/8, from: 3, cam: 'side', step: (t, dt, S, G) => { G.position.z -= .9 * dt; return { speed: .9 }; } },
 { cols: 10, h: 130, n: 10, dt: .1, from: 3, cam: 'top', step: (t, dt, S, G) => { const w = t > 3.1 ? (t > 3.7 ? -2 : 2) : 0; G.rotation.y += w * dt; G.position.x -= Math.sin(G.rotation.y) * .9 * dt; G.position.z -= Math.cos(G.rotation.y) * .9 * dt; return { speed: .9, turn: Math.sign(w) }; } },
 { cols: 10, h: 130, n: 10, dt: .05, from: 3, cam: 'side', step: (t, dt, S, G) => { G.position.z -= 5 * dt; return { speed: 5 }; } },
 { cols: 10, h: 130, n: 10, dt: .5, from: 3, cam: 'rear34', step: () => ({ sit: 1 }) } ]
