// one full stride at four speeds
[.4, .95, 1.15, 1.3].map((v) => ({ cols: 12, h: 150, n: 12, dt: (v > 1.2 ? .53 : .25 + .25 * v) / v / 12, from: 4, cam: 'side', dist: .95, step: (t, dt, S, G, cat) => { PREY.on = false; cat.mood.goal = 0; cat.mood.next = 9; G.position.z -= v * dt; return { speed: v }; } }))
