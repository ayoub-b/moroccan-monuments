# Moroccan monuments: Rabat, and the Koutoubia in Marrakech

A browser model of four places in Rabat as they stand today: the Hassan Tower with its esplanade and the mausoleum, Chellah, the Kasbah of the Udayas and Bab Rouah, with the river and the city between them. You fly over it as a white stork, the bird of Rabat's old walls, or walk among the pillars as a calico street cat. The models are made in code. The [sound system](docs/audio/AUDIO_ARCHITECTURE.md) combines procedural Web Audio and original generated sound effects.

The second page, `marrakech.html`, is the Koutoubia in Marrakech with the ruins of the first mosque, its gardens, the calèches, the ramparts, Jemaa el-Fna and the High Atlas on the horizon. The same stork and cat live there. As the cat you can ride round the quarter in a calèche. The start page of each city links to the other.

Non-commercial. Not affiliated with any institution.

Online: <https://ayoub-b.github.io/moroccan-monuments/>

Where the project stands, what is left and what was learned (in French): [BILAN.md](BILAN.md).

## Run it

    npm install
    npm run dev        # http://localhost:5173 and http://localhost:5173/marrakech.html
    npm run build      # static site in dist/

## Controls

| | Stork | Cat |
|---|---|---|
| W A S D or arrows | steer | walk |
| Space | hold to flap and climb, press to take off | jump, climb a pillar when facing it (in Marrakech a palm, a tree or a wall of rammed earth, the ramparts too), get into a calèche |
| Shift | slow down | run |
| E | land where the ring is | |
| C | clatter the bill | meow |
| F | | change the view: from behind the cat, from between its ears, through its eyes |
| X | become the cat | become the stork |
| B | fly back to the tower | walk back to the tower |
| 1 to 6 | time of day, dawn to night | same |
| P | list of places, with a guide arrow | same |
| M | sound on or off | same |
| V | visitors on or off | same |
| H | show or hide the keys | same |

The cat creeps by itself when it walks near pigeons. Stop when they raise their heads, then run: they always get away. On the title, **Watch a cat walk** is a film of about a minute in either city; any key takes over.

The three places in Marrakech are three pages of one city. Fly or walk from one towards another and the next page takes over with the same animal, place, heading, speed and hour. From the air, the names and distances of the other monuments stand over them or at the edge of the picture, in Rabat too; a click on one sends the stork there.

Drag to look round, scroll to move the camera closer. On a phone, the left half of the screen steers. Add `?fps` to the address to see the frame rate and what the machine is drawing, `?events` to see what the cat does announced one thing at a time (the list for the sound: [docs/audio/CAT_EVENTS.md](docs/audio/CAT_EVENTS.md)), `?q=low` for the light version.

## How it is made

- `tools/` turns open map and terrain data, and drawings of the carved faces, into the files in `public/data/`.
- `sources/` keeps the original map and satellite files, the reference photographs with their licences, and the commands that rebuild `public/data/`. Start at [sources/README.md](sources/README.md).
- `src/core/` is the engine: sky, light, haze, materials, collision and the final image.
- `src/site/` builds the tower, pillars, court, walls, mausoleum, mosque, river, quay and traffic, bridges, city walls, city, plants, birds and people. `chellah*.js`, `kasbah*.js` and `rouah*.js` are the three other places; `districts.js` loads each one when the visitor comes near.
- `src/marrakech/` builds the Koutoubia, its gardens, the old town, the great square, calèches, traffic and people. `src/core/here.js` holds what differs between the two cities.
- `src/core/city.js` holds where the three Marrakech pages lie in one map, `src/core/cross.js` the passage between them, `src/signs.js` the names seen from the air. `src/near.js` shows a neighbouring palace from afar, from `public/data/near/`; run `node tools/near.mjs` again after a palace has changed. `npm run check:cross` tests all of it.
- `src/bahia/` opens the Bahia Palace, whose ornament, rooms and traced light are made beforehand by `tools/bahia/` (`ornament.py`, `build.py`, `bake.py` with Blender, `clean.py`, `export.py`). `palace.js` puts the light on the walls, `mirrors.js` makes tiles and marble reflect, `solid.js` decides where one runs and where one walks.
- `src/badi/` opens El Badi with the same engine and the same chain of light. Its own parts are the ruin above and below the ground (`tools/badi/build.py`), its materials (`tools/badi/ornament.py`), the pool, the storks and the texts.
- `src/world.js` puts it together in the order the visitor needs it: the cat among the pillars first, then the tower and the rest.
- `src/stork.js` and `src/cat.js` are the animals; `src/player.js` flies, walks and films them. `src/hunt.js` is the stalk, `src/stroll.js` the guided cat walk, `src/site/close.js` the small things near the cat's nose, and `src/core/events.js` the list of all it announces.

The next monument: [PLAYBOOK.md](PLAYBOOK.md) is the method, step by step, and [MONUMENTS.md](MONUMENTS.md) compares 31 sites. `tools/survey/` measures what is mapped round a site.

Rabat online: `PUSH=1 tools/pages.sh 18` builds the current commit and puts it at `/hassan/` on the `gh-pages` branch, with the front page; 18 is the number of the round, for the history. The front page is the folder `home/`: first the choice between Rabat and Marrakech, then between four doors, one for each place where one can start (`?start=chellah` and so on, read by `src/ui.js`), made of photographs taken in the two models (`sources/tools/home/`, see `sources/tools/README.md`). Earlier rounds are not kept online, except V1 and V2 (`sources/VERSIONS.md`).

The Koutoubia online: `PUSH=1 tools/pages_koutoubia.sh` puts it at `/koutoubia/` on the same branch. It touches nothing outside that folder.

The Bahia and El Badi online: `PUSH=1 tools/pages_bahia.sh` puts the one at `/bahia/`, `PUSH=1 tools/pages_badi.sh` the other at `/badi/`, in the same way. Until they are there, the links to them on the other pages stay hidden; build the front page and the other pages once more afterwards, so that they learn of them.

One app: the front page, `/hassan/`, `/koutoubia/` and, once online, `/bahia/` and `/badi/` are its parts and share `home/monuments.webmanifest`. Installed on a phone or a computer, it keeps all of them (about 160 MB) and opens without a network; a visitor who only looks gets nothing extra. `tools/offline.mjs` prepares a built page (links, `sw.js`, and `pack.json` with the fingerprint of every file), `src/core/pocket.js` fetches the files, `src/core/sw.js` answers from them. A new version is used only once it is whole, and the version before comes back if the new one does not start. `tools/front.sh` prepares the front page. `/v1/` and `/v2/` are not part of the app.

`OUT=dir node tools/marrakech/pocket.mjs` tests the Koutoubia alone with the server switched off, `sources/tools/home/app.mjs` the whole app.

Checks: `npm run check:loud` listens at every place as the cat does and fails if it would seem silent on a phone, or too loud. `npm run check:draw` has every material of every model built by the graphics chip and fails if one is refused; the others run without drawing and would not notice a missing building. `npm run check` drives both animals through Rabat without drawing and tests flight, landings and collisions. `npm run check:marrakech` does the same in Marrakech, and also rides the calèche, runs twelve minutes of traffic and listens to what the sound work is asked for. `npm run check:bahia` does it in the Bahia: in the rooms the cat only walks. `npm run check:badi` does it in El Badi, down to the cells. `npm run check:touch` measures that the cat does not sink into the pillars it climbs or the people it passes. `npm run check:acoustics` compares what the scene tells the sound engine ([docs/audio/ACOUSTICS.md](docs/audio/ACOUSTICS.md)) with the walls that stop the cat. More tests are listed in [sources/tools/README.md](sources/tools/README.md). For screenshots of Marrakech put `PAGE=marrakech.html` in front. `node tools/shot.mjs` takes repeatable screenshots, `node tools/stats.mjs` counts triangles per pass.

To rebuild the data: `tools/fetch_*.py`, then `tools/bake_*.py`, then `tools/pack.py`. For Marrakech: the scripts in `tools/marrakech/`.

## What is measured and what is estimated

Measured: positions of the 261 pillars, the walls and buildings (OpenStreetMap, checked against Caillé's plan of 1949), terrain, river and tree heights.
Estimated: pillar heights where none is recorded, most city building heights, the depth of the carving, stone colours, the exact planting, street lamps, the levels of the quay and of the roads near the tower, the heights of the city walls, gates and most minarets, every car and boat, and every visitor and guard.
The carved faces were drawn from photographs, not surveyed. The bands of calligraphy on the modern buildings are left blank on purpose. The inside of the mausoleum is drawn from photographs: its proportions are read from them, its scale is assumed, and so is which way each door faces. The cat stays on the visitors' gallery; it cannot go down to the tombs, and it does not run, jump or miaow there.

For the Bahia: [sources/bahia/SOURCES.md](sources/bahia/SOURCES.md); for El Badi: [sources/badi/SOURCES.md](sources/badi/SOURCES.md). For Marrakech, the same list is in [sources/marrakech/SOURCES.md](sources/marrakech/SOURCES.md). What the sound work still has to deliver there: [docs/audio/MARRAKECH.md](docs/audio/MARRAKECH.md).

See [CREDITS.md](CREDITS.md) for sources and licences.
