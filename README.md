# Moroccan monuments: Hassan Tower, Rabat

A browser model of the Hassan Tower esplanade as it stands today. You fly over it as a white stork, the bird of Rabat's old walls, or walk among the pillars as a calico street cat. Everything you see and hear is made in code; there are no photographs, scanned models or recordings in it.

Non-commercial. Not affiliated with any institution.

## Run it

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static site in dist/

## Controls

| | Stork | Cat |
|---|---|---|
| W A S D or arrows | steer | walk |
| Space | flap, or take off | jump |
| Shift | slow down | run |
| E | land on the nearest perch | |
| C | clatter the bill | meow |
| Tab | become the cat | become the stork |
| H | fly back to the tower when far away | |

Drag to look round, scroll to move the camera closer. On a phone, the left half of the screen steers.

## How it is made

- `tools/` turns open map and terrain data, and drawings of the carved faces, into the files in `public/data/`.
- `src/core/` is the engine: sky, light, haze, materials, collision and the final image.
- `src/site/` builds the tower, pillars, court, walls, mausoleum, mosque, river, bridges, kasbah, city walls, city, plants, birds and people.
- `src/stork.js` and `src/cat.js` are the animals; `src/player.js` flies, walks and films them.

Checks: `npm run check` drives both animals without drawing and tests flight, landings and collisions. `node tools/shot.mjs` takes repeatable screenshots, `node tools/stats.mjs` counts triangles per pass.

To rebuild the data: `tools/fetch_*.py`, then `tools/bake_*.py`, then `tools/pack.py`.

## What is measured and what is estimated

Measured: positions of the 261 pillars, the walls and buildings (OpenStreetMap, checked against Caillé's plan of 1949), terrain, river and tree heights.
Estimated: pillar heights where none is recorded, most city building heights, the depth of the carving, stone colours, the exact planting, street lamps, the heights of the city walls, gates and most minarets, moored boats, and every visitor and guard.
The carved faces were drawn from photographs, not surveyed. The bands of calligraphy on the modern buildings are left blank on purpose. The mausoleum is shown from outside only.

See [CREDITS.md](CREDITS.md) for sources and licences.
