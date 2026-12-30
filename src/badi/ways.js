// Where each animal is set down when a place is chosen from the list; same form as src/bahia/ways.js
export const WAYS = {
  court: { c: [47.0, .3, -13.6, 0, -8, .06], s: [60, 24, -52], to: [0, 0, 0] }, pool: { c: [3.4, .3, 4.2, -40, 0, .05], s: [40, 9, 6], to: [-10, 1, 0] }, garden: { c: [9.6, -2.3, 24.0, 40, 40, .10], s: [2, 14, 14], to: [30, -1, 36] }, west: { c: [-53.4, .3, 1.2, -63, -.6, .26], s: [-30, 15, 14], to: [-58, 7, 0] },
  green: { c: [2.4, .3, -52.6, 0, -66, .14], s: [10, 18, -30], to: [0, 5, -62] }, terrace: { c: [62.4, 7.7, -58.6, 0, 6, -.06], s: [80, 22, -72], to: [40, 4, -40] }, crystal: { c: [50.0, .3, 10.0, 60, -2, .02], s: [40, 14, 20], to: [58, 0, 0] }, hall: { c: [.6, .3, 58.6, 8, 61.2, .16], s: [0, 13, 34], to: [0, 5, 56] },
  rooms: { c: [31, .3, 65.6, 42, 74, .08], s: [20, 14, 46], to: [36, 1, 70] }, stair: { c: [31.6, .3, 58.35, 22, 58.35, -.05], s: [44, 12, 50], to: [30, 1, 60] }, gallery: { c: [23.6, -4.5, 61.2, 46, 61.2, .08], s: [20, 13, 44], to: [30, 1, 62] }, vault: { c: [26.2, -4.5, 65.8, 32.4, 72.4, .22], s: [22, 13, 52], to: [30, 1, 69] }, cells: { c: [28.0, -4.5, 76.8, 46, 76.8, .06], s: [50, 14, 90], to: [34, 1, 74] }
};
// The ways one can go on foot, [x, z] and the height of the ground there where it matters; tools/badi/parts.js walks them
export const TRAILS = {
  'from the pool into the hall': [[0, 13.4, 0], [0, 22, 0], [0, 50], [0, 58.6, 0]],
  'from the hall into the ruins': [[8, 58.2, 0], [15, 60.2, 0], [20, 60.2, 0], [31.6, 58.35, 0]],
  'down the steps, through the vaults to the cells': [[31.6, 58.35, 0], [23.0, 58.35], [21.2, 58.6, -4.8], [21.2, 61.1, -4.8], [29.4, 61.1], [29.4, 65.8, -4.8], [27, 69, -4.8], [29.4, 72.4], [29.4, 76.9, -4.8], [30.4, 76.9], [30.4, 80.6, -4.8]],
  'from the vaults out under the orange trees': [[40, 61.1, Math.PI / 2, -4.8], [34, 61.1, -4.8], [34, 58], [34, 51, -2.6], [33.4, 46, -2.6]],
  'from the garden up to the paths': [[14, 22, 0, -2.6], [10.6, 18.7], [2.2, 18.7, 0]],
  'into the pavilion of the fifty': [[-46, 1, Math.PI / 2], [-54, .6], [-59, 0, 0]]
};
