// Who is about in the Kasbah: residents and visitors in rue Jamaa and on the first square, on the platform, in the garden and at the cafe. Places measured on the built model (sources/tools/tests/life.mjs checks them).
// Nobody stands or passes within nine metres of the front of the old mosque: the walks end before it on either side.
import { MAN, BARE, VEIL, JELL, ROBE, DRESS } from './folk.js';
// x, z, where they look to
const at = (x, z, u, v, o) => ({ x, z, h: Math.atan2(x - u, z - v), ...o }), sit = (x, z, u, v, o) => at(x, z, u, v, { sit: 1, up: .8, ...o });
const SQUARE = [[-847, -1245.5], [-845, -1236.5], [-841.8, -1224], [-837.8, -1211.5]], JAMAA = [[-838.5, -1232.6], [-835.5, -1233.4], [-832.1, -1234.6], [-809.6, -1244.5], [-804, -1247.2], [-775.6, -1261.7], [-763.7, -1266.8], [-753.5, -1271]], EAST = [[-721.5, -1284], [-710.4, -1288.3], [-694.4, -1295.5], [-688.4, -1304], [-684, -1305.8], [-669, -1311]], NORTH = [[-806.5, -1249.5], [-811.5, -1268], [-814.5, -1282], [-816.8, -1298]];
const TERRACE = [[-657.5, -1322], [-651.5, -1336], [-650.5, -1352], [-652, -1368], [-657, -1382.5], [-672, -1378.5], [-692, -1370.5]], BEDS = [[-801, -1087.3], [-791.8, -1085.4], [-790.6, -1074], [-789.4, -1065.5]], ORANGES = [[-776.8, -1087.5], [-775.3, -1075], [-773.4, -1067.6]];
const SEA = [-1000, -2200], RIVER = [-500, -1420];
// the first of each list are there on a phone as well; `late`: only when the evening crowd is out
const PHONE = [
  { way: JAMAA, o: 0, w: .5, v: .72, pair: true, kind: VEIL, kind2: JELL }, { way: JAMAA, o: .17, w: -.9, v: .62, kind: ROBE }, { way: SQUARE, w: .4, v: .7, kind: MAN }, { way: EAST, w: .2, v: .66, kind: BARE },
  at(-678.93, -1382.14, ...SEA, { kind: MAN }), at(-678.05, -1382.5, ...SEA, { kind: BARE }), at(-644.09, -1377.98, ...RIVER, { kind: DRESS }), sit(-654.93, -1331.98, -645, -1329, { kind: VEIL }),
  { way: BEDS, v: .55, kind: JELL }, sit(-716.20, -1093.53, -715.79, -1094.07, { kind: MAN }), sit(-715.11, -1093.99, -715.79, -1094.07, { kind: VEIL }), sit(-722.38, -1092.10, -722.09, -1092.71, { kind: ROBE }), sit(-846.2, -1236.40, -846.43, -1237.4, { kind: MAN }),
  at(-668.8, -1386.15, ...SEA, { kind: VEIL, late: .45 }), { way: TERRACE, w: 0, v: .6, kind: MAN, late: .35 }, at(-667.47, -1386.68, ...SEA, { kind: MAN, late: .6 }), { way: ORANGES, v: .5, kind: BARE, late: .5 }];
const MORE = [
  at(-770.0, -1266.89, -772, -1264.4, { kind: ROBE }), at(-814.67, -1238.09, -813.4, -1241.5, { kind: MAN }), at(-771.97, -1264.98, -773, -1267, { kind: DRESS }),
  { way: JAMAA, o: .74, w: 1.1, v: .8, kind: DRESS }, { way: NORTH, v: .6, kind: VEIL }, at(-842.9, -1240.6, -843.7, -1241.3, { kind: JELL }), at(-843.75, -1241.35, -842.9, -1240.6, { kind: VEIL }),
  sit(-719.46, -1092.33, -719.79, -1092.92, { kind: BARE }), sit(-719.44, -1093.51, -719.79, -1092.92, { kind: MAN }), sit(-663.95, -1384.67, -660, -1395, { kind: MAN }), sit(-663.2, -1384.4, -659.3, -1394.7, { kind: BARE }), at(-773.7, -1065.3, -776.5, -1063, { kind: DRESS }), at(-692.44, -1376.77, ...SEA, { kind: ROBE }),
  at(-670.66, -1385.39, ...SEA, { kind: JELL, late: .4 }), at(-642.9, -1373.9, ...RIVER, { kind: MAN, late: .55 })];
export const folkOf = (low) => (low ? PHONE : [...PHONE, ...MORE]);
