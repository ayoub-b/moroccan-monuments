# Hand-over between the places and the sound work

Two pieces of work run side by side: the places (Chellah, Kasbah of the Udayas, Bab Rouah) and the sound engine, with the boats and the tram of `landmarks.js`. This page says who changes what, so that both can be merged on `main`.

## What a place declares
`g.sounds = [{ kind, x, y, z, r, g, name }]`, world coordinates in metres (origin at Hassan Tower, y = 0 on the esplanade, sea at -32).
- `kind`: `fountain`, `water` (spring, canal, still basin), `sea`, `birds`, `storks` (a nest), `traffic`, `voices` (cafe, square, lane), `boats`
- `r`: distance in metres at which it has fallen to half (default 5). `g`: loudness at the source, 0 to 1 (default .2). `name`: short, for finding it again
- Fountains, springs, nests, the sea and roads stand at their true place in the model. `birds` and `voices` are areas, placed by eye in trees or squares.

## What happens to it today (`src/site/districts.js`)
- One place is open at a time: `world.places.here` is null or `{ s, g, ears }`. `s.id` is `chellah`, `kasbah` or `rouah`; **`ears` is the whole list, of every kind, with defaults filled in.**
- The loader puts `fountain` and `water` into `sound.basins` and filters them out on leaving. The director reads all eight kinds from `world.places.here?.ears`, skipping objects already present by reference. Optional `shore` and `cafe` hints are described in [the handoff](../../docs/audio/HANDOFF.md).
- `world.sound` may be missing (picture mode), and a place can open before `sound.start()`.

## Names other files call
`start mute update chime` (ui, world); `meow pat paw splash steps claw lap thump whoosh wing clatter` (player); `claps coo cheep clatter` (birds); `basins places` (world, districts). Keep names and arguments, or list the change here. Nests in new places call `clatter(dt, at, camera position, stork)` too.
Wings of other birds are a quarter as loud as in V1 (`near()`, `claps()`): the user asked for it, please keep that balance.

## Changed since V1 (373143a) in the shared files
| File | Change |
|---|---|
| `src/world.js` | `this.places` (loader); `land.folk.solid`; parameters `at`, `put`; `this.dark`: no frame, so no `sound.update`, while the curtain is closed. An engine that has to go on or fade out there needs a call of its own |
| `src/site/districts.js` | new: the loader |
| `src/player.js` | `put()`, `fence`, no hopping on graves |
| `src/ui.js` | `carry()`, curtain, texts of the new places |
| `src/sound.js` | `near()` and `claps()` quieter, nothing else |
| `src/site/landmarks.js` | direction of the distant Chellah gate, own meshes for Bab Rouah and the minaret beside it, Chellah's trees. Boats and tram untouched |
| `src/site/quay.js` | moving cars marked `moves: 1` |
| `src/world.js` | Audio branch passes scene time, shares water rings and gates sound during the curtain. |
| `src/player.js` | Audio branch adds boarding, bow landing, perch tracking and duration of the meow pose. |
| `src/ui.js` | Audio branch reuses the climb hint and jump button for boarding and disembarking. |
| `src/site/landmarks.js` | Audio branch updates only the crossings, four pier extensions, moving perches and transport state. |
| `src/sound.js` | Optional fourth argument to update for the vegetation clock. Existing entry points retained. |
| `tools/walk.mjs` | Resolve Playwright from the project, accept CHROMIUM and allow slow software rendering. |

## Who changes what from now on
- Sound work: `src/sound.js`, boats and tram in `landmarks.js`, the sound calls in `world.js`.
- Places: `src/site/{chellah,kasbah,rouah,life}*.js`, `districts.js`, `ui.js`, `places.js`, the rest of `landmarks.js`.
- Anything else in a shared file: small commits, and one line in the table above.
