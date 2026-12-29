// What the shared engine needs to know about the place it is in: sky, night light, haze, the walk of the player, the sound. One entry for each monument; the page says which one it is with <html data-city="...">.
const TW = [0, 24, 0], MB = [47.3, 9, 200.9], RAD = Math.PI / 180;
const RABAT = { id: 'rabat', data: '', levels: 'rabat.levels',
  lat: 34.0241, turn: 24.3, decl: -7,                                                          // early March, when the storks sit on their eggs: low sun from the river side lights the south and east faces
  over: 32,                                                                                    // height of the esplanade over the bottom of the haze
  lampAt: [-128, -18, 256],                                                                     // corner and side of the map of lamp light
  night: 'spill(p, n, vec4(0., 0., 8., 8.), .20) + wash(p, n, vec4(0., 0., 8., 8.), .02, 11., 7.2) + wash(p, n, vec4(47.3, 200.9, 8.3, 12.4), 3.42, 6., 3.4) * vec3(.95, 1.12, 1.35) + wash(p, n, vec4(-44.9, 202.2, 7.5, 13.), 3.42, 6., 2.6) * vec3(.95, 1.12, 1.35)',
  floods: [[0, 0, 8, 8, .02, 11, 7.2], [47.3, 200.9, 8.3, 12.4, 3.42, 6, 3.4], [-44.9, 202.2, 7.5, 13, 3.42, 6, 2.6]],   // the same for the coats of the animals: centre, half size, foot, distance of the lamps, strength
  town: { x: 0, z: 60, r: 760 },                                                                // the houses inside this circle are solid from the start
  play: {                                                                                       // the guided flight: from the tower's corner over the river, low above the pillars, once round the tower, past the mausoleum, and down onto a pillar
    flight: [[22, 43, 34, MB], [50, 37, 46, MB], [77, 29, 56, TW], [76, 21, 80, TW], [48, 14, 91, TW], [4, 9.5, 98, TW], [-32, 12, 82, TW], [-42, 19, 50, TW], [-24, 26, 31, TW], [10, 30, 29, TW], [37, 33, 6, TW], [26, 35, -27, TW], [-8, 34, -33, TW], [-35, 31, -6, TW], [-28, 27, 52, TW], [0, 24, 112, MB], [34, 23, 158, MB], [66, 22, 148, MB], [64, 17, 112, TW], [44, 12, 92, TW]], rest: [18.33, 72.35, 'pillar'], start: [7.4, 43.98, 7.4, -2.55],
    stork: [39, 10.5, 41, 1.45], cat: [24.73, 3.06, 66.08, 2.32], open: { wide: [13.2, 54], tall: [1.5, 50] }, home: { s: [-30, 30, 120, -.25], c: [5.2, 0, 70, 0] }, mid: [0, 60], round: [0, 26, 46, 36], far: [260, 700], rim: 5200, dry: -31.6, wet: -32.13, bank: -31.95,
    hush: (p) => p.x > 28 && p.x < 65 && p.z > 160 && p.z < 222,                                // no clowning on the mausoleum's terrace
    lift: [12, 6, 26, 1.6], ridge: true },
  sound: { flag: { x: 91, y: 16, z: 118 }, bugs: [[-88, 96], [86, 40]], swifts: { x: 0, y: 44, z: 0 }, basin: { x: .6, y: -3, z: 33, g: .34, r: 9 }, coast: (c, k) => k((-c.z - 1180) / 340) * k((-c.x - 350) / 250), palms: (c) => Math.max(0, 1 - Math.min(Math.max(0, c.x + 72), Math.max(0, 74 - c.x)) / 45) * Math.max(0, 1 - Math.max(0, c.y) / 40) } };
const KT = [0, 34, 0], RU = [-30, 1, -34], JM = [430, 2, -10];
const MARRAKECH = { id: 'marrakech', data: 'marrakech/', levels: 'marrakech.levels',
  lat: 31.62412, turn: 21.4, decl: -11,                                                        // late February: snow on the High Atlas, almond blossom, storks on their eggs
  over: 6, dust: 15e-6,   /* the air of the plain: a warmer sun, a paler sky towards the horizon */ lampAt: [-190, -330, 980], lampN: 1024, bulbs: '1., .75, .50',
  night: 'spill(p, n, vec4(0., 0., 6.4, 6.4), .16) + wash(p, n, vec4(0., 0., 6.4, 6.4), .02, 9., 6.6) * vec3(1., 1.04, 1.) * (1. + 2.7 * smoothstep(12., 56., p.y)) + wash(p, n, vec4(0., 0., 3.4, 3.4), 51.9, 2.6, 3.6)',
  floods: [[0, 0, 6.4, 6.4, .02, 9, 6.6]], town: { x: 60, z: 0, r: 760 },
  play: {                                                                                       // from the parapet to the snow and back: over the gardens, the ramparts, the great square, low over the ruins, once round the minaret, and down onto a stump of the first mosque
    flight: [[-26, 52, 40], [-70, 40, 110], [-120, 27, 170], [-60, 24, 236], [30, 30, 250, KT], [140, 34, 190, KT], [235, 30, 110, JM], [330, 26, 50, JM], [410, 22, 26, JM], [470, 26, -40, JM], [430, 34, -110, KT], [320, 36, -120, KT], [215, 30, -92, KT], [130, 22, -78, KT], [66, 13, -74, KT], [14, 9.5, -72, KT], [-36, 12, -62, KT], [-52, 22, -26, KT], [-46, 33, 14, KT], [-18, 42, 40, KT], [24, 48, 34, KT], [42, 50, 0, KT], [30, 50, -30, KT], [-4, 44, -44, KT], [-44, 30, -60, RU], [-66, 18, -52, RU], [-56, 9, -44, RU]], rest: [-30.07, -39.92, 'stump'], start: [6.05, 54.21, 6.05, 2.38],
    stork: [30, 14, -40, 1.2], cat: [122.2, .02, -4, -2.69], open: { wide: [13.2, 54], tall: [-4.4, 75] }, home: { s: [40, 26, -110, 2.8], c: [3, 0, -52, Math.PI] }, mid: [0, 0], round: [0, 0, 44, 40], far: [320, 760], rim: 3600, dry: -900, wet: -900, bank: -900, hush: () => false, lift: [0, 0, 24, 1.6], ridge: false,
    warm: [[452, -48, 52, 2.7, 8, 175], [268, -300, 44, 2.2, 14, 150]] },   // columns of warm air over dark paving and roofs, by day: [x, z, radius, metres a second, from, up to]
  sound: { compressor: { threshold: -14, knee: 12, ratio: 3, attack: .012, release: .28 },
    flag: null, bugs: [[-52, 96], [70, 118]], swifts: { x: 0, y: 48, z: 0 }, basin: { x: 0, y: .6, z: 0, g: 0, r: 1 }, coast: () => 0, palms: (c) => Math.max(0, 1 - Math.max(0, c.y) / 40) * (c.z > 60 || c.z < -60 ? .8 : .35) } };
export const HERE = globalThis.document?.documentElement?.dataset?.city === 'marrakech' ? MARRAKECH : RABAT;
export const SUN = { lat: HERE.lat * RAD, turn: HERE.turn * RAD, decl: HERE.decl * RAD };
