# Hand-over between the places and the sound work

Two pieces of work run side by side: the places (Chellah, Kasbah of the Udayas, Bab Rouah) and the sound engine, with the boats and the tram of `landmarks.js`. This page says who changes what, so that both can be merged on `main`.

## What a place declares
`g.sounds = [{ kind, x, y, z, r, g, name }]`, world coordinates in metres (origin at Hassan Tower, y = 0 on the esplanade, sea at -32).
- `kind`: `fountain`, `water` (spring, canal, still basin), `sea`, `birds`, `storks` (a nest), `traffic`, `voices` (cafe, square, lane), `boats`
- `r`: distance in metres at which it has fallen to half (default 5). `g`: loudness at the source, 0 to 1 (default .2). `name`: short, for finding it again
- Fountains, springs, nests, the sea and roads stand at their true place in the model. `birds` and `voices` are areas, placed by eye in trees or squares.

## What happens to it today (`src/site/districts.js`)
- One place is open at a time: `world.places.here` is null or `{ s, g, ears }`. `s.id` is `chellah`, `kasbah` or `rouah`; **`ears` is the whole list, of every kind, with defaults filled in.**
- **Only `fountain` and `water` are heard**, with the same sound: those entries are pushed into `sound.basins` on opening and filtered out on leaving, which makes a new array. Every other kind is there, but silent until the new engine reads `world.places.here?.ears`.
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

## Who changes what from now on
- Sound work: `src/sound.js`, boats and tram in `landmarks.js`, the sound calls in `world.js`.
- Places: `src/site/{chellah,kasbah,rouah,life}*.js`, `districts.js`, `ui.js`, `places.js`, the rest of `landmarks.js`.
- Anything else in a shared file: small commits, and one line in the table above.
