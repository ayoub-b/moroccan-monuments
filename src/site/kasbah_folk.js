// Who is about in the Kasbah: residents and visitors in rue Jamaa and on the first square, on the platform, in the garden and at the cafe. Places measured on the built model (sources/tools/tests/life.mjs checks them).
// Nobody stands or passes within nine metres of the front of the old mosque: the walks end before it on either side.
import { MAN, BARE, VEIL, JELL, ROBE, DRESS } from './folk.js'; import { P } from './kasbah_gate.js';
// x, z, where they look to
const at = (x, z, u, v, o) => ({ x, z, h: Math.atan2(x - u, z - v), ...o }), sit = (x, z, u, v, o) => at(x, z, u, v, { sit: 1, up: .8, ...o });
const SQUARE = [[-847, -1245.5], [-845, -1236.5], [-841.8, -1224], [-837.8, -1211.5]], JAMAA = [[-838.5, -1232.6], [-835.5, -1233.4], [-832.1, -1234.6], [-809.6, -1244.5], [-804, -1247.2], [-775.6, -1261.7], [-763.7, -1266.8], [-753.5, -1271]], EAST = [[-721.5, -1284], [-710.4, -1288.3], [-694.4, -1295.5], [-688.4, -1304], [-684, -1305.8], [-669, -1311]], NORTH = [[-806.5, -1249.5], [-811.5, -1268], [-814.5, -1282], [-816.8, -1298]];
const TERRACE = [[-657.5, -1322], [-651.5, -1336], [-650.5, -1352], [-652, -1368], [-657, -1382.5], [-672, -1378.5], [-692, -1370.5]], BEDS = [[-801, -1087.3], [-791.8, -1085.4], [-790.6, -1074], [-789.4, -1065.5]], ORANGES = [[-776.8, -1087.5], [-775.3, -1075], [-773.4, -1067.6]];
const gat = (x, z, u, v, o) => at(...P(x, z), ...P(u, v), o), gsit = (x, z, u, v, o) => sit(...P(x, z), ...P(u, v), o);   // on the stairs they stand on the broad treads: a walk over steps would lift the shoes off the ground
const SEA = [-1000, -2200], RIVER = [-500, -1420];
// the first of each list are there on a phone as well; `late`: only when the evening crowd is out
const PHONE = [
  { way: JAMAA, o: 0, w: .5, v: .72, pair: true, kind: VEIL, kind2: JELL }, { way: JAMAA, o: .17, w: -.9, v: .62, kind: ROBE }, { way: SQUARE, w: .4, v: .7, kind: MAN }, { way: EAST, w: .2, v: .66, kind: BARE },
  at(-678.93, -1382.14, ...SEA, { kind: MAN }), at(-678.05, -1382.5, ...SEA, { kind: BARE }), at(-644.09, -1377.98, ...RIVER, { kind: DRESS }), sit(-654.93, -1331.98, -645, -1329, { kind: VEIL }),
  gat(-4.6, 22.9, -5, 40, { kind: DRESS }), gat(-3.8, 23.1, -4.5, 30, { kind: MAN }), gat(-2.1, 29.3, -1.2, 29.7, { kind: BARE }), gat(-1.2, 29.9, -2.1, 29.3, { kind: VEIL }),
  at(-840.2, -1246.7, -841.4, -1248.6, { kind: DRESS }), at(-839.6, -1248.2, -840.7, -1247.0, { kind: ROBE }), at(-813.3, -1184.9, -806.5, -1187.6, { kind: JELL }), at(-649.2, -1393.1, ...SEA, { kind: MAN }), at(-650.1, -1392.8, ...SEA, { kind: VEIL }), at(-648.35, -1393.35, -640, -1420, { kind: BARE }), at(-737.6, -1283.0, -733, -1279, { kind: VEIL }),
  sit(-716.05, -1094.70, -715.79, -1094.07, { kind: BARE }), sit(-717.34, -1095.28, -716.76, -1095.62, { kind: ROBE }), sit(-716.77, -1096.30, -716.76, -1095.62, { kind: MAN }),
  sit(-714.45, -1096.32, -713.9, -1095, { kind: JELL }), sit(-713.72, -1096.28, -713.7, -1095, { kind: BARE }), sit(-713.05, -1096.25, -713.6, -1095, { kind: MAN }),
  { way: BEDS, v: .55, kind: JELL }, sit(-716.20, -1093.53, -715.79, -1094.07, { kind: MAN }), sit(-715.11, -1093.99, -715.79, -1094.07, { kind: VEIL }), sit(-722.38, -1092.10, -722.09, -1092.71, { kind: ROBE }), sit(-846.2, -1236.40, -846.43, -1237.4, { kind: MAN }),
  at(-668.8, -1386.15, ...SEA, { kind: VEIL, late: .45 }), { way: TERRACE, w: 0, v: .6, kind: MAN, late: .35 }, at(-667.47, -1386.68, ...SEA, { kind: MAN, late: .6 }), { way: ORANGES, v: .5, kind: BARE, late: .5 }];
const MORE = [
  sit(-720.78, -1094.78, -720.61, -1095.44, { kind: MAN }), sit(-719.95, -1095.61, -720.61, -1095.44, { kind: VEIL }),
  gat(-8.3, 29.8, -6, 50, { kind: MAN }), gat(-2.9, 16.8, -.5, 0, { kind: BARE }), gsit(-9.5, 16.6, -4, 20, { kind: MAN }), gat(2.6, 3.2, 1.6, 3.6, { kind: JELL }), gat(1.6, 3.8, 2.6, 3.2, { kind: ROBE }), gat(-8.4, 23.4, 0, 0, { kind: DRESS }),
  at(-770.0, -1266.89, -772, -1264.4, { kind: ROBE }), at(-814.67, -1238.09, -813.4, -1241.5, { kind: MAN }), at(-771.97, -1264.98, -773, -1267, { kind: DRESS }),
  { way: JAMAA, o: .74, w: 1.1, v: .8, kind: DRESS }, { way: NORTH, v: .6, kind: VEIL }, at(-842.9, -1240.6, -843.7, -1241.3, { kind: JELL }), at(-843.75, -1241.35, -842.9, -1240.6, { kind: VEIL }),
  sit(-719.46, -1092.33, -719.79, -1092.92, { kind: BARE }), sit(-719.44, -1093.51, -719.79, -1092.92, { kind: MAN }), sit(-663.95, -1384.67, -660, -1395, { kind: MAN }), sit(-663.2, -1384.4, -659.3, -1394.7, { kind: BARE }), at(-773.7, -1065.3, -776.5, -1063, { kind: DRESS }), at(-692.44, -1376.77, ...SEA, { kind: ROBE }),
  at(-670.66, -1385.39, ...SEA, { kind: JELL, late: .4 }), at(-642.9, -1373.9, ...RIVER, { kind: MAN, late: .55 })];
export const folkOf = (low) => (low ? PHONE : [...PHONE, ...MORE]);
