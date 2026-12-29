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
| `src/world.js` | Round 10: `start()` opens the page after the tower, then `fill()` builds the city while the visitor plays. `world.full` / `world.whole` say when all is there; `land.places`, `marks` and `quay` come only then. `travel(id)` jumps to a place |
| `src/player.js` | Round 10: `put(x, y, z, yaw, up)`, `air(from, to)`, `ground()`, `fetch()`: the other animal is brought to where the visitor is |
| `src/site/districts.js` | Round 10: waits for `world.whole`; `floor()` gives walkable ground near a point; places report their building steps |
| `src/ui.js`, `index.html`, `src/style.css` | Round 10: named loading stages, small bar while the city is built, list of places jumps at once |
| `src/site/land.js`, `people.js`, `tower.js`, `royal.js` | Round 10: builders are generators (`src/core/steps.js`); the plain functions remain |
| `src/core/solid.js` | Round 10: `town()` makes far houses solid when the cat comes near; `reach()` lists walkable ground |
| `src/world.js` | Audio branch passes scene time, shares water rings and gates sound during the curtain. |
| `src/player.js` | Audio branch adds boarding, bow landing, perch tracking and duration of the meow pose. |
| `src/ui.js` | Audio branch reuses the climb hint and jump button for boarding and disembarking. |
| `src/site/landmarks.js` | Audio branch updates only the crossings, four pier extensions, moving perches and transport state. |
| `src/sound.js` | Optional fourth argument to update for the vegetation clock. Existing entry points retained. |
| `src/site/craft.js` | Joint branch: new. Draws the two ferries with rower and passengers, the moored boats and the tram. It decides nothing: positions, timing and state still come from `crossings.js` and `landmarks.js` |
| `src/site/crossings.js` | Joint branch: `ferry()` also returns `bob`, `roll` and `lean` (movement of the hull and of the rower's back). Durations, `cycle`, `stroke`, `sweep`, `dip` and `moving` unchanged |
| `src/site/passengers.js` | Joint branch: riding heights .555 (bow) and .472 (stern) are now real decks, and follow `bob` |
| `src/site/landmarks.js` | Joint branch: the tram's line lies on the rails (it was up to 65 cm beside them) and has a track on the ground in Salé; total length changes by a few metres, `motion` keeps its meaning. Water rings start at the real tips of the blades |
| `src/site/kasbah_spots.js` | Joint branch: `shore: 'river'` / `'ocean'` on the shore points, `cafe: true` on the cafe terrace |
| `src/site/detail.js` | Joint branch: lamp reflections on the river no longer add up to white when seen from a boat at night |
| `tools/walk.mjs` | Resolve Playwright from the project, accept CHROMIUM and allow slow software rendering. |
| `src/site/landmarks.js`, `crossings.js` | V10 audio samples both blade tips at the ripple, varies the cadence and preserves service times and pier alignment. |
| `src/site/chellah.js` | V10 adds the height of the coping above the recessed spring for sound propagation. |
| `src/site/birds.js` | V10 attaches a bank, climb and occasional call to gulls near moving tram carriages. |
| `src/sound.js` | Round 11: `paw()` rewritten after a report from an iPhone that the cat sounded like walking on wood. Its short noise at 700-1,340 Hz held 74 % of what a phone speaker plays of a step. Now a dull touch of the pad plus the noise of the ground. The kind comes from `src/site/underfoot.js` (`wood`, `stone`, `grass`, `earth`) and wood is heard only on boats and landing stages. Signature unchanged |
| `src/audio/director.js` | Round 11: for the cat `grass` is loaded in advance instead of `stone` |
| `src/core/solid.js`, `boulders.js` | Round 11: the boulders of the shore are solid (`solid.stones`), for `top()` and `slide()`. `inside()` and `near()` leave them out, so reflections, shelter and `blocked()` are as before; the cat's eye and the stork use `stuck()`. `deep(x, z, y)` = surface of water too deep to stand in. `base()` includes the rock below the Kasbah as drawn |
| `src/player.js` | Round 11: the stork cannot go under water, beats its wings by itself just above it and wades only in shallows; the cat's head is kept out of walls as well as its body |
| `src/site/kasbah_spots.js`, `chellah.js` | Round 11: `g.ground(x, z)` says what one treads on. The floor of Chellah's gate lies where it is drawn |
| `src/site/life.js` | Round 12: storks fill the nests marked with a fifth entry first. Perches, their positions and `g.life.cats` are unchanged |
| `src/site/birds.js` | Round 12: 22 more gulls over the rocks below the Kasbah, after the sixteen `passing` ones in the same mesh. They are seen only: no call, no reaction to the tram |
| `src/site/folk.js`, `src/world.js`, `src/player.js` | Round 12: `part()` moves walkers out of the first view when the visitor is set down somewhere. Key B uses the curtain beyond 260 m; the stick runs from .9 |
| `src/site/chellah_garden.js`, `chellah.js` | Round 12: the water of the spring stands .65 m higher (after a photograph). The sound point stays where it was, `rimHeight` 1.35 as before |
| `src/site/rouah_traffic.js`, `rouah.js` | Round 12: cars drive on the lanes of Bab Rouah. They make no sound of their own; the sound points of the avenue are unchanged unless listed here |
| `src/core/boulders.js`, `solid.js`, `src/player.js` | Round 12: `free()` moves a cat that ended up in a boulder out of it at once; wedged for .8 s, it springs to the nearest free stone (`wayOut`). Same paw and splash calls as other jumps |
| `src/core/air.js`, `solid.js`, `src/player.js` | Round 12: the stork can no longer fly through anything drawn. `solid.air` holds it (blocks from `public/data/air_*.json`, crowns of trees, and `moving`: functions returning trams, boats, cars and people near a point). `inside()`, `near()` and `slide()` do not use it, so reflections, shelter and `blocked()` are as before |
| `src/site/landmarks.js`, `quay.js`, `rouah_traffic.js`, `plants.js`, `districts.js` | Round 12: they hand `moving` and `crowns` to `solid.air`. The moored tram of the quay is solid for the cat as well. Timing, contacts, stops and landing stages of boats and tram are unchanged |
| `src/world.js`, `src/site/esplanade.js`, `land.js`, `rough.js`, `ui.js` | Round 12: the cat can be played before the land, the tower and the mausoleum are there. `Sound` is therefore made earlier: until `world.ready`, `world.land` is a flat stand-in (`heightAt`, `green`) without `places`, and `player.solid` is replaced once, when the first part is complete. `sound.places` is set when the land joins, and again with the city, as before |
| `src/core/shade.js`, `lamplight.js`, `sky.js` | Round 12: only light. No position of a lamp or a sound changed |
| `src/site/turf.js`, `land.js`, `ground_*.webp` | Round 13: one grass for all four places, and the picture of what is green is corrected. `land.green` keeps its name; what one treads on now changes from stone to grass where the lawn is drawn |
| `src/site/folk.js`, `quay.js`, `districts.js` | Round 13: `folk.skip` keeps strollers of the tower out of an open district; new strollers and groups on the river path (x 60 to 480, z -330 to -110). Existing walkers and their steps are unchanged |
| `src/site/quay.js`, `plants.js` | Round 13: the faces of the boulders are flatter, their planes and `solid.stones` are as before. Shrubs in the park are solid for the cat |
| `src/player.js` | Round 13: the guided flight takes another way after the first ten seconds, round the tower instead of over the river. Arrivals: the cat first, then the look rises |
| `src/site/rouah_life.js`, `rouah.js` | Round 13: at night the pigeons sleep on the ledges and the sparrows are gone. They still make no sound of their own |
| `src/site/chellah*.js` | Round 13: one more `storks` point (a bird that sits on its nest). The other points are unchanged |
| `src/site/kasbah_*.js` | Round 13: the sights gate, rooms, mosque and café were moved or turned; ids and sound points are unchanged. A landing at the foot of the gate stairs, rock north of the battery |
| `src/core/air.js` | Round 13: the crowns of the palms are solid as far as their new, longer fronds reach |
| `src/player.js` | Round 14: pillars are caught by a jump from nearly any side, by a running jump and by leaning on them; `sound.pat` and `sound.claw` are called as before |
| `src/site/fountains.js`, `court.js`, `royal.js`, `src/core/solid.js` | Round 14: the six great star basins now hold water (`solid.pools`), so the cat splashes there; the floor of every basin lies 12 to 13 cm under its water, in the districts too. River and shore are unchanged |
| `src/site/kasbah*.js`, `chellah*.js` | Round 14: more visitors, a rampart tower and foam at the Kasbah, new arrival point at its gate; ids of the sights and the sound points are unchanged |
| `src/player.js`, `src/cat.js` | Round 15: the look after an arrival finishes even while the cat walks; the guided flight starts on another corner of the tower. The cat's climbing pose, wet fur and rings round its legs in a basin are only drawn. `sound.pat`, `sound.claw` and the splashes are called as before |
| `src/site/folk.js`, `life.js`, `quay.js` | Round 15: people use their hands, 26 sit on the boulders of the river (`land.sitters`, called from `world.js` once the stones are solid), and some children run along the walks. Existing walkers keep their steps. Nobody new makes a sound |
| `src/world.js`, `src/core/contact.js`, `quay.js` | Round 15: only light. The farthest shadow map reaches 3500 m instead of 1500, and the bluff over the riverside road throws a shadow |
| `src/site/plants.js`, `src/core/air.js` | Round 15: thicker trunks and larger crowns of the fan palms, for the cat and the stork as well |
| `src/site/detail.js`, `districts.js` | Round 15: only light. The town's street lamps inside an open district are put out (`world.lights.skip`); the district has its own |
| `src/site/esplanade.js` | Round 15: the pillars are not drawn from more than 900 m away; they stay solid |
| `tools/grade.py`, `src/site/quay.js`, `land.js` | Round 16: the roads below the tower have their real levels, so the ground there moved by up to a few metres. Sound points that take their height from the ground follow it; no point moved sideways and none was renamed |
| `src/player.js` | Round 16: a gentle slope is no longer taken for a ledge, so the cat hops (and lands) less often on grass. The camera has weight; it does not change `hear()` |
| `src/core/shade.js` and plants, flag, river | Round 16: gusts travel over the land (`GUST`). Only drawn; `src/audio/space.js` keeps its own gust |
| `src/core/post.js`, `src/ui.js`, `src/player.js` | Round 16: enlarging to the full screen, an eye that gets used to the dark, the ring under the thumb. No sound calls |
| `src/site/people.js`, `folk.js` | Round 16: near visitors borrow full bodies and react to the cat, its meow and a landing stork. Only drawn; no sound call, exported names unchanged |
| `src/site/kasbah_folk.js` | Round 16: more café guests; beach crowd with football and surfers (group "people of the beaches", not in `life.folk`). No sound of their own yet |
| `src/site/chellah.js`, `rouah_life.js` | Round 16: more people at the gate and in the necropolis; pigeons keep clear of feet. Sound points unchanged |
| `src/stork.js`, `src/player.js` | Round 16: the stork flaps in bursts of 6 to 9 beats and glides between, takes 2 or 3 running steps before take-off and 3 after landing. `stork.beats` and `stork.steps` still count every beat and step, so wing and foot sounds follow by themselves |
| `src/site/quay.js`, `streetlife.js`, `bank.js`, `kasbah_*.js` | Round 16: two new lanes of moving cars on the avenue by the Kasbah and more cars on the avenue by the river, all in `land.places.cars`; new solids (bus stops, benches, lamps, planters, parked cars, roof tanks and parapets). No sound point, tram, boat, oar or perch moved |
| `src/site/rouah_traffic.js`, `rouah_vehicles.js`, `chellah_*.js` | Round 16: city buses, motorbikes and more cars at Bab Rouah, in the same list as the other vehicles and still without a sound of their own; a parked, silent taxi and new tree shapes at Chellah. No sound point moved |
| `src/player.js` | Chellah repair after round 16: on arrival at a sight the cat may stand up to 3 m from the marked point where a wall is close (`spotFor()`), and the eye goes over ground that rises behind the cat. Walking, steps, jumps and sounds unchanged |
| `src/audio/controls.js`, `src/core/guard.js` | The names beside the sliders are added as text nodes: a Safari extension crashed on plain strings and stopped the whole page. Sliders, levels and sound unchanged |

## Who changes what from now on
- Sound work: `src/sound.js`, `src/audio/`, movement and timing of boats and tram (`crossings.js`, `passengers.js`), the sound calls in `world.js`.
- Places: `src/site/{chellah,kasbah,rouah,life}*.js`, `districts.js`, `ui.js`, `places.js`, the look of boats and tram (`craft.js`), the rest of `landmarks.js`.
- Anything else in a shared file: small commits, and one line in the table above.
