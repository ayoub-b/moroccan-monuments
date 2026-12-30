# What the texts and the model of the Bahia rest on

Photographs looked at: [PHOTOS.md](PHOTOS.md). Map data and their licences: [../data/SOURCES.md](../data/SOURCES.md).

## Facts in the texts

| Statement | Where it comes from |
|---|---|
| Begun under Si Moussa; enlarged by his son Ba Ahmed, grand vizier from 1894 to 1900, who governed while Moulay Abdelaziz was young; houses bought one after another and joined | Wikipedia, ["Bahia Palace"](https://en.wikipedia.org/wiki/Bahia_Palace), and the works it cites; [Archnet](https://archnet.org/sites/2843) |
| Two halls of the great riad dated 1866–67 by an inscription; great court 1896–97; council chamber | Wikipedia, "Bahia Palace", and the works it cites. Accounts differ on the year the palace was begun (1859 or 1866); the texts say "begun under Si Moussa" and give no year |
| Cedar from the Middle Atlas; about 150 rooms | Wikipedia; [Lonely Planet](https://www.lonelyplanet.com/morocco/attractions/bahia-palace/a/poi-sig/1404426/355491); [Middle East Eye](https://www.middleeasteye.net/discover/morocco-marrakech-bahia-palace-heritage-in-pictures) |
| Emptied within hours of Ba Ahmed's death in 1900, by order of the sultan | Lonely Planet, as above; [Culture Trip](https://theculturetrip.com/africa/morocco/articles/history-of-bahia-palace-in-marrakech-in-1-minute). Repeated by many guides; no archive was consulted |
| Damaged in September 2023, open again since October 2023, under restoration | [TelQuel, October 2023](https://telquel.ma/instant-t/2023/10/10/marrakech-les-monuments-touches-par-le-seisme-reouvert-au-public_1834941/), [TelQuel, September 2025](https://telquel.ma/instant-t/2025/09/08/marrakech-deux-ans-apres-le-seisme-les-travaux-de-reconstruction-des-palais-badii-et-bahia-acheves-a-40-et-30_1949201/), [Le360, December 2026](https://fr.le360.ma/culture/en-images-marrakech-le-palais-de-la-bahia-restaure-a-60-pour-44-millions-de-dh_Z4HQZO6YAJHQ3PSLNOLDCKWANI/) |
| Tile below, carved plaster above it, painted cedar overhead; a house that shows little to the street | Seen on the photographs; the way such houses are built in general, not a finding about the Bahia in particular |
| The Koutoubia stands 1,140 m away | Measured on the map |

Not checked against the books on Moroccan palaces, and no measured plan of the inside was found.

## Measured

- Outline, place and direction of the palace, and the outlines of the houses round it: OpenStreetMap, through Overture Maps. The palace is turned by 16.2 degrees against north.

## Read from photographs, and therefore estimates

- Order of the courts: true. Their sizes: read off photographs and fitted into the outline. Rooms, their sizes, heights, doors and windows: estimates, good to about half a metre at best. Nine halls are there; most of the palace is not.
- The white court: photographs 000, 010, 052 and 055 (deep arches on both long sides, a blue line hung round each, a floor of green and white zigzags, plants in pots). Its size here is that of the court on the map; the number of arches and the depth of the galleries are estimates.
- What grows in the great riad: seen in the photographs only (bitter orange, cypress, date and fan palm, banana, broad-leaved shrubs); no source lists the plants.
- Colours: white plaster, blue mouldings, blue and yellow gallery, weathered green roofs, orange-red ceilings, compared with photographs by their mean colour.

## Drawn by rule, in the manner of

- Tiles: nets of stars worked out from their geometry (`tools/bahia/ornament.py`). The kinds occur in the palace; no panel is a copy of a real one.
- Carved plaster and painted ceilings: stems, flowers and stars drawn by code in the style of the palace. The real ceilings were painted by hand and each is different.
- Bands of writing are left blank. We do not make up words for them, and do not know the real ones well enough to repeat them.

## Light

Worked out beforehand with Blender's Cycles from this model alone: the sky, the light the sun throws from surface to surface at three hours of the day, and the lamps. Patches of sun, shadows and reflections are worked out in the browser. The method of tracing the light of rooms beforehand is the one the [3D Alhambra](https://alhambra.lazaroes.com/en/) shows so well; none of its code or files are used here.
