# Moroccan monuments: Rabat

A browser model of four places in Rabat as they stand today: the Hassan Tower with its esplanade and the mausoleum, Chellah, the Kasbah of the Udayas and Bab Rouah, with the river and the city between them. You fly over it as a white stork, the bird of Rabat's old walls, or walk among the pillars as a calico street cat. The models are made in code. The [sound system](docs/audio/AUDIO_ARCHITECTURE.md) combines procedural Web Audio and original generated sound effects.

Non-commercial. Not affiliated with any institution.

Online: [the latest round](https://ayoub-b.github.io/moroccan-monuments/), [every round](https://ayoub-b.github.io/moroccan-monuments/rounds.html), [version 1, kept as it was](https://ayoub-b.github.io/moroccan-monuments/v1/).

## Run it

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static site in dist/

## Controls

| | Stork | Cat |
|---|---|---|
| W A S D or arrows | steer | walk |
| Space | hold to flap and climb, press to take off | jump, or climb a pillar when facing it |
| Shift | slow down | run |
| E | land where the ring is | |
| C | clatter the bill | meow |
| X | become the cat | become the stork |
| B | fly back to the tower | walk back to the tower |
| 1 to 6 | time of day, dawn to night | same |
| P | list of places, with a guide arrow | same |
| M | sound on or off | same |
| V | visitors on or off | same |
| H | show or hide the keys | same |

Drag to look round, scroll to move the camera closer. On a phone, the left half of the screen steers. Add `?fps` to the address to see the frame rate and what the machine is drawing, `?q=low` for the light version.

## How it is made

- `tools/` turns open map and terrain data, and drawings of the carved faces, into the files in `public/data/`.
- `sources/` keeps the original map and satellite files, the reference photographs with their licences, and the commands that rebuild `public/data/`. Start at [sources/README.md](sources/README.md).
- `src/core/` is the engine: sky, light, haze, materials, collision and the final image.
- `src/site/` builds the tower, pillars, court, walls, mausoleum, mosque, river, quay and traffic, bridges, city walls, city, plants, birds and people. `chellah*.js`, `kasbah*.js` and `rouah*.js` are the three other places; `districts.js` loads each one when the visitor comes near.
- `src/world.js` puts it together in the order the visitor needs it: the cat among the pillars first, then the tower and the rest.
- `src/stork.js` and `src/cat.js` are the animals; `src/player.js` flies, walks and films them.

Rounds online: `PUSH=1 tools/pages.sh 3` builds the current commit and puts it at `/round-3/` on the `gh-pages` branch. Earlier rounds stay, and the front page opens the latest.

On a phone: the latest round is also at `/rabat/`, an address that does not change, and the front page opens it. Put on the home screen from there (Chrome: menu, then "Add to Home screen"; Safari: Share, then "Add to Home Screen"), the model opens full screen and with no connection. The opening screen says "Saved on this device" once all of it is kept, about 24 MB. A newer round replaces the copy at the next visit with a connection. `public/sw.js` keeps the files, `tools/offline.mjs` lists them at the end of every build, and `node tools/offline_check.mjs` checks the whole thing with the network cut. The icons are drawn by `tools/icons.mjs`.

Checks: `npm run check` drives both animals without drawing and tests flight, landings and collisions. More tests are listed in [sources/tools/README.md](sources/tools/README.md). `node tools/shot.mjs` takes repeatable screenshots, `node tools/stats.mjs` counts triangles per pass.

To rebuild the data: `tools/fetch_*.py`, then `tools/bake_*.py`, then `tools/pack.py`.

## What is measured and what is estimated

Measured: positions of the 261 pillars, the walls and buildings (OpenStreetMap, checked against Caillé's plan of 1949), terrain, river and tree heights.
Estimated: pillar heights where none is recorded, most city building heights, the depth of the carving, stone colours, the exact planting, street lamps, the levels of the quay and its road, the heights of the city walls, gates and most minarets, every car and boat, and every visitor and guard.
The carved faces were drawn from photographs, not surveyed. The bands of calligraphy on the modern buildings are left blank on purpose. The inside of the mausoleum is drawn from photographs: its proportions are read from them, its scale is assumed, and so is which way each door faces. The cat stays on the visitors' gallery; it cannot go down to the tombs, and it does not run, jump or miaow there.

See [CREDITS.md](CREDITS.md) for sources and licences.
