# Sources: how to rebuild the site

| Folder | What is in it |
|---|---|
| `data/` | The map, height, tree and satellite files behind `public/data`, and `rebuild.sh`. Exact sources and licences: [SOURCES.md](data/SOURCES.md) |
| `photos/` | Reference photographs. Author, licence and link of each: [PHOTOS.md](photos/PHOTOS.md) |
| `tools/` | Scripts used on the way: photo search, maps, pictures, tests. List: [README.md](tools/README.md) |
| `marrakech/` | What the texts and the model of Marrakech rest on: [SOURCES.md](marrakech/SOURCES.md). Photographs looked at there: [PHOTOS.md](marrakech/PHOTOS.md) |
| `council/` | The reviewers' rules, the builders' rules, and the review notes |

The scripts that make the site's data are in the main `tools/` folder.

## Commands, in order

Run them from the top folder of the repository. You need Python 3.13 and Node 22.

    # 1. set up
    npm install
    python3 -m venv .venv && . .venv/bin/activate
    pip install -r tools/requirements.txt

    # 2. source files into data/raw: the saved copies, or a new download
    sources/data/rebuild.sh restore
    sources/data/rebuild.sh fetch

    # 3. make public/data (about 2 minutes), then compare with the last commit
    sources/data/rebuild.sh bake
    sources/data/rebuild.sh check

    # after a change to the shape of anything drawn: what the stork must not fly through (public/data/air_*.json)
    for p in hassan chellah kasbah rouah; do BAKE=1 node sources/tools/tests/through.mjs $p; done

    # 4. look and test
    npm run dev
    npm run check
    node tools/shot.mjs shots/test front '?shot&cam=0,12,90&to=0,20,0'

    # 5. put it online as round N
    PUSH=1 tools/pages.sh N

`shot.mjs` needs Playwright: `npm install --no-save playwright && npx playwright install chromium`.

## Fixed sources

- Ground colours: Sentinel-2 scene `S2A_29SPT_20240415_0_L2A`, 15 April 2024.
- Buildings, roads, water: Overture Maps release `2026-12-16.0`. Overture removes old releases, so keep the copies in `data/raw`.
- Heights: Copernicus DEM tile `N34_00_W007_00`. Trees: Meta canopy tile `033112310`.

`fetch` always takes these. To look for a newer satellite picture: `python3 tools/fetch_rasters.py s2 search`. The ground colours will change.
