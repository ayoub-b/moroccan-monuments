// Where each animal is set down when a place is chosen from the list. c: the cat [x, height it stands on or below, z, looking at x, z, how far the eye looks up]; s: the stork in the air [x, y, z], heading for to.
// The cat's own way into Chellah, the Kasbah and Bab Rouah is the first of their spots, once they are built.
export const WAYS = {
  tower: { c: [2, .3, 66, 0, 0, .26], s: [-30, 30, 120], to: [0, 22, 0] }, crown: { c: [5.9, 44, 5.9, 47, 200, .02], s: [-40, 54, 46], to: [0, 44, 0] }, pillars: { c: [2, .3, 128, 0, 0, .16], s: [4, 15, 176], to: [0, 14, 60] }, court: { c: [-12, -4, 41, 1, 33, .06], s: [22, 13, 78], to: [.6, 0, 30] },
  mausoleum: { c: [47.2, .3, 146, 47.2, 200, .22], s: [96, 25, 146], to: [47.3, 13, 200] }, mosque: { c: [2, .3, 158, 2, 192, .16], s: [4, 22, 118], to: [2, 8, 192] }, pavilion: { c: [-44.8, .3, 148, -44.8, 202, .18], s: [-92, 24, 150], to: [-44.9, 10, 202] }, wall: { c: [-58, .3, 106, -69, 92, .14], s: [-128, 17, 138], to: [-69, 4, 92] },
  river: { c: [318, -20, -186, 420, -230, .06], s: [250, 6, -120], to: [470, -18, -260] }, theatre: { c: [593, -29, 116, 718, 186, .10], s: [518, 26, 36], to: [718, -10, 186] }, m6: { c: [1086, -29, 1286, 1270, 1180, .33], s: [960, 70, 940], to: [1270, 90, 1180] }, sale: { c: [45, -26, -1020, 120, -1150, .10], s: [230, 32, -640], to: [110, -8, -1150] },
  kasbah: { s: [-560, 34, -1060], to: [-745, -6, -1225] }, chellah: { s: [-500, 62, 1590], to: [-690, 14, 1790] }, rouah: { s: [-1890, 44, 470], to: [-1757, 16, 568] },
};
