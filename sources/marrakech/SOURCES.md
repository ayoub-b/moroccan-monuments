# What the texts and the model of Marrakech rest on

Data files and their licences: [../data/SOURCES.md](../data/SOURCES.md). Photographs looked at: [PHOTOS.md](PHOTOS.md).

## Facts in the texts

| Statement | Where it comes from |
|---|---|
| Minaret 12.76 m to a side, 67.70 m in all | Measured drawings in J. de La Nézière, *Les monuments mauresques du Maroc*, 1921, plate III and the plate beside it, both on Wikimedia Commons |
| "The 77 m one often reads fit neither that survey nor the photographs" | Our own check: with the side at 12.76 m, photographs taken almost square on give a tip between 69 and 70 m, the survey 67.70 m. The model keeps the reading of the photographs and says so |
| First mosque begun after the Almohads took the city in 1147, second one about 1158, turned by some five to seven degrees, reason debated | [Archnet](https://archnet.org/sites/1741); Wikipedia, "Kutubiyya Mosque"; [Muslim Heritage](https://muslimheritage.com/kutubiya-mosque-1158/). The turn was also measured on the map: 6.6 degrees between the two walls as drawn there |
| Seventeen aisles | Wikipedia, "Kutubiyya Mosque", and its plans |
| Globes and the jewels of a caliph's wife; the tile band among the oldest of its kind; the flag on the small mast; the upper part restored in the 19th century and the whole at the end of the 1990s | Wikipedia, "Kutubiyya Mosque", and the works it cites. The jewels are a legend and are called one |
| Damaged in September 2023, open again in March 2024 | [Morocco World News, March 2024](https://www.moroccoworldnews.com/2024/03/21958/marrakechs-koutoubia-mosque-reopens-its-doors-after-september-earthquake/) |
| Lalla Zohra and the dove | [Morocco Travel Blog](https://moroccotravelblog.com/marrakechs-koutoubia-mosque-and-tomb-of-lalla-zohra/), [Touchscreen Travels](https://www.touchscreentravels.com/apps/marrakeshs-best/21866/qubbat-lalla-zohra). A legend, and called one |
| 148 calèches in 2019, vet several times a year | [Le Matin, 2019](https://lematin.ma/express/2019/148-conducteurs-dotes-duniformes/326518.html), [Le360](https://fr.le360.ma/tourisme/a-quand-un-pole-equestre-a-marrakech_BIJAVPI2NBA3NG3K4ILRKUOTPM/), [Bladi](https://www.bladi.net/marrakech-caleche,82764.html) |
| Ramparts of 1126 and 1127, about nine kilometres, Ali ibn Yusuf | Wikipedia, "Walls of Marrakesh"; [Archnet](https://archnet.org/sites/8055); [Marrakech, HAL](https://halshs.archives-ouvertes.fr/halshs-01440053/file/11.%20MARRAKECH.pdf) |
| Jemaa el-Fna: proclaimed in 2001, on the Representative List since 2008, the plan for a tower that alarmed its friends | [UNESCO](https://ich.unesco.org/en/RL/cultural-space-of-jemaa-el-fna-square-00014); Wikipedia, "Jemaa el-Fnaa" |
| The Giralda and the Hassan Tower follow the Koutoubia; rose gardens round the mosque | Wikipedia, "Kutubiyya Mosque" |
| The square: storytellers, Gnaoua, snake charmers, orange juice, the evening kitchens put up and taken down every day | [UNESCO](https://ich.unesco.org/en/RL/cultural-space-of-jemaa-el-fna-square-00014); Wikipedia, "Jemaa el-Fnaa"; photographs of the empty and the full square in PHOTOS.md. The word halqa is explained in everyday words |
| Toubkal 4,167 m, some sixty kilometres away | Wikipedia, "Toubkal"; the distance is read off the height model |

Not checked against the books: Basset and Terrasse, *Sanctuaires et forteresses almohades*, and Meunié, Terrasse and Deverdun, *Recherches archéologiques à Marrakech*. They are the works to compare the carving, the heights and the plan with.

## Measured

- Place and direction of the minaret, the mosque, the 140 stumps, the court, walks, trees, basins, lamps, benches, railings, roads, ramparts and 28,147 outlines of houses: OpenStreetMap, through Overture Maps.
- Ground beyond the centre and the skyline of the Atlas: Copernicus DEM. The skyline is worked out from the top of the minaret for every fifth of a degree, with the curve of the earth and refraction, and then drawn five to nine kilometres away.
- Colours of the plain: Sentinel-2, 16 March 2024.

## Read from photographs

- The four faces of the minaret, the tile band, the lantern, its globes and the mast. Heights are good to about 20 cm.
- The café houses on the great square: number of floors, arcades, canopies, balconies and terraces, from photographs of 2016 to January 2026. Two pictures of 31 January 2026 carry their position: from them the canopied house measures about 11.9 m to the roof and the small minaret behind it 19.8 m to the merlons, and the minaret's place is where their lines of sight cross. Good to about half a metre. The plots are the mapped outlines.
- The juice stalls: long carts on red wheels, green tarpaulins, fruit in blocks of colour, painted panels of glasses.
- Mosque walls, brown and green roof tiles, the tomb, the paving of the esplanade, lamps, the calèches with their harness, clothes, carts and stalls.

## Texts: name, builders, turn of the second mosque

From the article [Kutubiyya Mosque](https://en.wikipedia.org/wiki/Kutubiyya_Mosque) and the works it cites, read again on 28 December 2026: the name from *kutubiyyin*, booksellers; Abd al-Mu'min as builder of the second mosque, about 1158, and Ya'qub al-Mansur as the one who may have finished the minaret about 1195 (the medieval sources disagree, hence "perhaps"); the first mosque beside the Almoravid fortress, Ksar el-Hajjar; 154 degrees for the first and 159 or 161 for the second, so five to seven degrees between them. The map used here gives 6.6.

## Texts: roofs, souks, warm air

- That storks rise in thermals, and that flapping flight has been estimated to use 23 times more body fat than soaring over the same distance: the article [White stork](https://en.wikipedia.org/wiki/White_stork) and the works it cites, read on 29 December 2026.
- World Heritage since 1985, houses round a court behind high walls, the souks between the great square and the city's main mosque: the article [Marrakesh](https://en.wikipedia.org/wiki/Medina_of_Marrakesh), read on the same day.

## The medina as a fabric

- The lanes, alleys included, are those of the map (`lanes.json`, `tools/marrakech/bake_medina.py`). Between them the map has very few houses, and most machine-detected outlines are pieces of roofs. So each block is divided into party-wall plots by rule, with a bent blind alley where a block is deep; courts that show green on the Sentinel-2 picture stay open. **The plots, their heights and their courts are invented**; mapped buildings above 330 m² keep their outline.
- Doors, lamps, pots, reed mats, houses that bridge a lane, flowers on the walls, orange trees and palms in the courts, everything on the roofs: placed by rule. The two columns of warm air and the storks in them too.
- What stands in the lanes (meters and cables, stools with tea, rugs, baskets, handcarts, bowls for the cats, gutters, brooms, parked mopeds), the goods on the stalls and the bulbs over them, the heights of the houses added by rule and the colours of their walls: not surveyed, set by rule. Palm groves and orchards in the far plain: their places are not mapped either.
- The blocks of small stalls on the great square, the worn ways over its paving, the tiled or cracked floors of the roofs, the patterns on the pottery: set by rule or free drawings, not surveyed.

## Estimated or placed by rule

- The ground is level from the gardens to the great square, where the height model has nothing usable between the houses.
- Heights of houses, except the few that are mapped or have a number of floors. Windows, shops, awnings, washing and dishes.
- Where along the streets a lamp stands, all traffic, the lanes and the round of the calèches, the length of the lights.
- The houses of the square carry no names. Their rooms, tables and guests are invented, and so are the lattices the cat climbs.
- Where in Jemaa el-Fna the circles, the carts and the sellers stand. The outlines of the evening stalls are mapped.
- Nests on the towers of the ramparts, house buntings, pigeons and cats: these animals live in the city, their places here are chosen.
- Every person is invented. The goods carry no names, and no writing is shown on the monument.

## The people one meets close by

Eight bodies (four men, four women) and 48 portraits come unchanged from the owner's own project Casablanca by Bicycle, at the owner's request. Bodies, clothes and hair are MakeHuman (CC0), tailored and draped in Blender. The portraits show nobody real: they were made with OpenAI's image model. They are the only pictures used as textures here. Postures, the way they are laid on the skeletons of the musicians and sellers, colours and patterns are this project's (`src/marrakech/faces.js`). Costumes, hats and instruments are modelled in code as before.

## Left out on purpose

The inside of the mosque, the call to prayer, monkeys on chains, and any climbing on tombs.
