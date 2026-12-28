# Source data

`raw/` holds every download that `tools/bake_*.py` reads (23 MB). `rebuild.sh` puts it back, or downloads it again, and rebuilds `public/data`.

| File in `raw/` | What it is | Exact source | Licence |
|---|---|---|---|
| building, water, land_use, segment, infra, land `.json` | Buildings, water, roads, walls, trees round the tower. Radius 3,500 m; water 9,000 m, roads 2,500 m | Overture Maps, release **2026-12-16.0** (© OpenStreetMap contributors, Overture Maps Foundation) | ODbL 1.0 |
| `s2.npz` | Colours of the ground, 20 km square | Sentinel-2 scene **S2A_29SPT_20240415_0_L2A**, 15 April 2024, cloud 0.05 %. File: `https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/29/S/PT/2024/4/S2A_29SPT_20240415_0_L2A/TCI.tif` (red, green and blue in one file). ESA name: `S2A_MSIL2A_20240415T110621_N0510_R137_T29SPT_20240415T171253` | Contains modified Copernicus Sentinel data 2024 |
| `dem.npz` | Heights of the ground, 20 km square | Copernicus DEM GLO-30, tile **N34_00_W007_00** (address in `tools/fetch_rasters.py`) | Copernicus free and open licence. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA |
| `canopy.npz` | Heights of the trees, 3 km square | Meta and World Resources Institute, global canopy height v1, tile **033112310** | CC BY 4.0 |

The files are cut out of the sources and turned to the site's own axes, not otherwise changed. Each `.npz` also holds the address it came from (`source`).

**Overture keeps only its last two releases online.** When 2026-12-16.0 is gone, `fetch` stops at that step; `restore` always works.

## Marrakech

`marrakech/` holds the same for the Koutoubia (24 MB), read by `tools/marrakech/bake_site.py`. Origin: the middle of the minaret, 31.62412 N, 7.99359 W, turned by 21.4 degrees to the walls of the mosque.

| File in `marrakech/` | What it is | Exact source | Licence |
|---|---|---|---|
| building, water, land_use, segment, infra, land `.json` | Buildings, roads, walks, trees, walls, lamps, benches | Overture Maps, release **2026-12-16.0** (© OpenStreetMap contributors, Overture Maps Foundation) | ODbL 1.0 |
| `s2.npz` | Colours of the ground, 20 km square | Sentinel-2, 16 March 2024, tiles 29RNQ, 29SNR, 29RPQ, 29SPR (addresses in `tools/marrakech/fetch_rasters.py`) | Contains modified Copernicus Sentinel data 2024 |
| `dem.npz` | Heights of the ground, 20 km square | Copernicus DEM GLO-30, tiles N31 W008 and W009 | as above |
| `atlas.npz` | Heights along 1,740 lines of sight towards the High Atlas | Copernicus DEM GLO-30, six tiles, listed in the file under `source` | as above |
| `canopy.npz` | Heights of the trees | Meta and World Resources Institute, global canopy height v1, tile 033130100 | CC BY 4.0 |

## Not in the repository

| What | Why | How to get it |
|---|---|---|
| Satellite picture, 1 m, 12 November 2022 (Satellogic EarthView, CC BY 4.0), used to check positions by eye | 25 MB, and no bake script reads it | `python3 sources/tools/map/satellogic.py` |
| `city.bin`, `near.bin`, `far.bin`, `near.npy`, `wf.npy` in `data/raw` | Made by the bake scripts | `sources/data/rebuild.sh bake` |
| Jacques Caillé, *La ville de Rabat jusqu'au protectorat français*, volume II, *Plans et dessins*, Vanoest, Paris, 1949 (Publications de l'Institut des hautes études marocaines, XLIV). Plan of the mosque, fig. 55 | Not ours to share | [PDF](https://omekas.mom.fr/files/original/93ff0863467e746e65b4ce12e9acc6435f105c8f.pdf), 23 MB. `sources/tools/map/plan.py` reads page 78 |

## Tested

On 27 December 2026, in an empty copy of the repository with a new Python 3.13 environment (Linux): downloaded files identical to these, pixel for pixel; all 15 files in `public/data` identical, byte for byte, to the committed ones. On another system the last decimals may differ.
