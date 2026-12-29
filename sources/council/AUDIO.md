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
| `src/core/here.js`, `stage.js`, `boot.js`, `data.js` | Marrakech: new. What differs between the two cities stands in `here.js`; the parts of `world.js` both need are in `stage.js`. `world.places.here` works as before in Rabat |
| `src/marrakech/` | Marrakech: new page `marrakech.html`. One place, always open: `here.s.id` is `marrakech`. What there is to hear: `sounds.js`. The order for the sound work: [MARRAKECH.md](../../docs/audio/MARRAKECH.md) |
| `src/audio/carriage.js` | Marrakech: new. Hooves from the phase of the gait, wheels, harness, mopeds. Silent in Rabat, which has neither list |
| `src/audio/director.js` | Marrakech: more kinds of beds and moments (`crowd grill gnaoua snakes tales drums sellers juice buntings`). Nothing changes for the kinds of Rabat |
| `src/audio/mixer.js` | Marrakech: `opts.wait` starts a sound later; the four kinds of music are played whole and joined on the beat. Slices as before for all others |
| `tools/audio/prepare.py` | Marrakech: the new continuous kinds are not trimmed, the four kinds of music neither trimmed nor faded. Cuts of Rabat unchanged |
| `src/sound.js` | Marrakech: getting into a calèche makes no sound of a hull |
| `src/ui.js`, `src/style.css`, `src/places.js` | Marrakech: words for getting in and down, a link from each city to the other |
| `src/site/people.js`, `passengers.js`, `folk.js`, `rouah_traffic.js` | Marrakech: horses, figures with things in their hands, softer shoulders and lanes for its streets. Rabat is drawn as before, compared picture by picture |
| `src/core/shade.js` | Marrakech: `tall` lamps throw a wider pool on the map of lamp light |
| `src/core/shade.js`, `stage.js` | Marrakech, second round: `big` lamps (the masts of the square) and a warmer, lighter shade (`uBounce`). Only where `HERE.id` is `marrakech` or a lamp says `big` |
| `src/player.js` | Marrakech, second round: `put()` shows the whole cat first, then the look rises to the monument; moving takes over at once |
| `src/site/people.js` | Marrakech, second round: `group.lag` lets the gestures catch up with the music at 8 % at most; figures with `stay` (coachmen) remain when the visitors are hidden |
| `src/audio/mixer.js` | Marrakech, second round: the music is never realigned, `keepTime()` tells the figures how far they are from the nearest circle |
| `src/audio/director.js`, `carriage.js` | Marrakech, second round: the kitchens are heard only while they stand (evening) |
| `src/site/folk.js`, `plants.js`, `birds.js`, `rouah_life.js`, `src/core/firm.js` | Marrakech, second round: softer faces and seams, fuller plants, `birds.js` exports its shapes for the swifts, a roost for the pigeons. The palms, shrubs, faces and pigeons are shared: Rabat shows them too |
| `src/ui.js` | Marrakech, second round: the nearest main place is looked for up to 420 m away |
| `src/core/stage.js`, `src/site/folk.js`, `people.js` | Marrakech, third round: after a change of hour people stand in their places at once (`hurry()`); folk with other hair, ears, resting arms, a shirt that gives way to the thighs; wool in five colours for the water seller. Only where `HERE.id` is `marrakech` |
| `src/sound.js`, `src/audio/director.js`, `carriage.js`, `mixer.js` | Marrakech, third round: `latency` (what the loudspeaker adds) is taken off the clock of claps, juice press, hooves and music; the front rows of snakes (132) and drums (112) have palms of their own. The bank and the cuts are untouched |
| `src/core/shade.js`, `sky.js`, `here.js`, `src/style.css` | Marrakech, third round: a lamp may say how strong it is (`k`); the moon stands elsewhere; the map of lamp light reaches the pool in the west; text on the card of a phone |
| `src/site/plants.js`, `life.js` | Marrakech: fuller heart of the orange trees, frayed at its rim. Both cities: storks do not circle in the dark |
| `src/audio/director.js` | Marrakech, fourth round: every circle of listeners claps by itself, each palm with its own reach; the first ring of the water seller comes with his first shake |
| `src/ui.js`, `src/core/here.js`, `src/style.css` | Marrakech, fourth round: the arrow to the next place skips what lies more than 40 m above the cat; the night light on the minaret grows towards the top; the lines of the phone app |
| `src/site/people.js`, `folk.js`, `plants.js` | Marrakech, fourth round: shoulders that fall away from the neck, elbows that stay whole when bent, hair without furrows, denser date palms from afar. Gestures and their clock are untouched; Rabat is drawn as before |
| `src/core/pocket.js` (new) | the Koutoubia as an app on a phone, offline. Only `src/marrakech/main.js` calls it. Sound files are part of `pack.json`, which `tools/offline.mjs` writes at each deployment: a new cut needs nothing else |
| `src/core/shade.js`, `src/site/plants.js`, `people.js` | Marrakech, fifth round: the pool of a `big` lamp falls off sooner; thicker forked trunks for its loose orange trees; the reins of the draught horses end on their backs, the rest hangs on the carriage. Gestures and clock untouched, Rabat drawn as before |
| `src/site/folk.js`, `src/core/sky.js`, `pocket.js` | Marrakech, sixth round: a gown opens with the stride and its legs stay inside; short sleeves wider than the arm; the disc of the sun at its true size; the offline worker keeps the last good version. Feet and clocks as before; Rabat is drawn as before. In the first morning hours two thirds of the first row round the circles are not there yet, those who clap among them |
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
| `src/core/stage.js`, `firm.js`, `here.js`, `src/world.js`, `src/site/folk.js`, `plants.js`, `src/player.js`, `src/ui.js` | Rabat's round 15 joined with the Marrakech branch: `world.js` keeps its loading in three parts on the common stage, `firm.js` has the bird's air and the joined ground, both cities have the people with busy hands |
| `src/player.js`, `src/marrakech/city.js`, `solid.js` | the cat climbs walls of rammed earth: `c.hold.o.flat` is set there (on a tree it is not), so `claw()` may take a drier scratch with falling grit for it |
| `src/site/plants.js` | `main` joined with the Marrakech branch: Rabat's extra far level of the fan palms is kept, Marrakech has its own shape for the same level |
| `src/core/here.js`, `src/marrakech/cafes.js`, `jemaa.js`, `crowd.js`, `solid.js` | Four café houses with terraces on the square, the cat climbs their lattices (`vine`). New seats in `square.seats` and new juice stalls in `square.vendors`, same fields as before; the press still stands at the stall's middle, so `lever` keeps its place; the sound now sits at the height of the lever (1.5 m), above the deeper slope of fruit. The sound test lets the sellers' clock run and counts the strokes |
| `src/site/people.js`, `src/site/folk.js`, `src/marrakech/faces.js` | Marrakech only: whoever is close to the camera is drawn with a body from Casablanca by Bicycle. The figures keep their own skeleton, clocks and markers (`dance`, `claps`, tempos), the new bodies only follow it, so nothing changes for the sound. `people.js` exports its joints and offers `rows` and `whole()`; `folk.js` does nothing new without `near`. Rabat is unchanged |
| `src/marrakech/crowd.js`, `jemaa.js` | Gnaoua: bigger qraqeb and a playing gesture of their own (`ironA`/`ironB`), the dancer's arms open; `altK`, tempos, `dance` and `claps` as before, the players now also step from foot to foot at half the beat. The groups of talking people on the square, always refused by a wrong height test, are there now. Light pools round the gas lamps, denser smoke |
| `src/core/here.js`, `src/player.js`, `src/site/birds.js`, `src/marrakech/medina.js`, `city.js`, `solid.js`, `wild.js` | Marrakech: the medina is a closed fabric now, so `solid.inside()` finds far more walls round a lane (echo, `enclosed`). New: `play.warm` lists columns of warm air, `player.column(p)` says how strong one is where the stork flies (0 to 2.7, by day); `wild.kettle` holds the storks that circle there; `medina.bridges` lists the covered passages `[x, z, y of the roof]`, `medina.ways` the flowers a cat climbs. `birds.js` only exports `soaring` and `PLUME`; Rabat has no `warm` and flies as before |
| `src/core/shade.js`, `here.js`, `lamplight.js`, `src/cat.js` | Marrakech: the map of lamp light is finer and reaches the souks (`lampAt`, new `lampN`), and the coats of the cat and the stork are warm in the shade and by lamplight. The map is worked out faster, with the same result in Rabat. No position of a sound changed. New things a sound could belong to, if wanted: `medina.stuff` counts what stands in the lanes (stools and tea, rugs, sacks, handcarts, bowls, parked mopeds), `city.lit` are the bulbs over the open shops of the souks |
| `src/core/shade.js`, `here.js`, `lamplight.js`, `src/cat.js`, `src/marrakech/jemaa.js` | Marrakech, next round: lamps that say `tight` throw a small pool; by lamplight the cat has a shadow (`lamp`, exported by `lamplight.js`). On the square a market of up to 150 small stalls (`square.market`, their places in metres; 80 on the light version); one in three has a seller in `square.vendors`, same fields as before. The circles, the kitchens, the juice carts and all sounds stand where they stood |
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
| `src/site/folk.js`, `src/site/people.js`, `src/core/sky.js`, `src/core/here.js` | Marrakech joined with round 16. `Folk.near` is Rabat's list of lent figures in both cities; the Casablanca bodies of Marrakech are now `Folk.guise` and dress the lent figures too, so passers-by notice the cat there as well. `part(x, z, yaw, room)` keeps an arrival clear. `HERE.dust`: hazier air in Marrakech only |
| `src/marrakech/crowd.js`, `jemaa.js`, `ways.js` | The Gnaoua now play towards the east and the visitor arrives from there, the Koutoubia behind them. Centre of the circle, tempo, `dance` and `claps` unchanged; only the players' places inside the circle turned by a quarter. `ramparts` arrives beside the wall |
| `src/player.js` | Chellah repair after round 16: on arrival at a sight the cat may stand up to 3 m from the marked point where a wall is close (`spotFor()`), and the eye goes over ground that rises behind the cat. Walking, steps, jumps and sounds unchanged |
| `src/audio/controls.js`, `src/core/guard.js` | The names beside the sliders are added as text nodes: a Safari extension crashed on plain strings and stopped the whole page. Sliders, levels and sound unchanged |

## Who changes what from now on
- Sound work: `src/sound.js`, `src/audio/`, movement and timing of boats and tram (`crossings.js`, `passengers.js`), the sound calls in `world.js`.
- Places: `src/site/{chellah,kasbah,rouah,life}*.js`, `districts.js`, `ui.js`, `places.js`, the look of boats and tram (`craft.js`), the rest of `landmarks.js`.
- Anything else in a shared file: small commits, and one line in the table above.
