# Playbook: modelling a Moroccan monument in the browser

> **Note of 30 December 2026.** Written on 27 December, when only the Hassan Tower existed, and kept as it was. Since then Chellah, the Kasbah of the Udayas, Bab Rouah and the Koutoubia have been built, the inside of the mausoleum too, and all of it is in `main`. So read "the `claude/hassan-tower` branch" as `main`. Of the split proposed in section 3, what exists is a shared `src/core/` with the settings of each city in `src/core/here.js`; the folders `engine/` and `sites/` do not. The lessons learned later are in [BILAN.md](BILAN.md).

This is the method behind the Hassan Tower model, written down so that it can be applied to the next monument. It has four parts: what the first build taught us, the steps to follow, the clean-up the code needs before a second site, and a first check of the Bahia Palace in Marrakesh against those steps.

File paths refer to the `claude/hassan-tower` branch, where the Hassan Tower code lives. The published rounds are on `gh-pages`.

A survey of 31 other monuments against the same check is in [MONUMENTS.md](MONUMENTS.md).

## 1. What the Hassan Tower build taught us

The whole model was built in one day: 22 commits between 11:48 and 16:16, in four review rounds. It is about 970 KB of source (three.js and Vite for the viewer, Python for the data) and 13 MB of baked data. At full quality it draws 6 to 9 million triangles a frame, shadows included.

### What worked, and should be kept

1. **Data before modelling.** The first real commit was the data pipeline, not the 3D scene. Pillars, walls, terrain, river and trees were in place and measured before anything was drawn by hand. Every later step had something true to stand on.
2. **A frame that fits the monument.** `tools/frame.py` puts the origin at the centre of the tower and turns the axes 24.3 degrees so that they follow the mosque. Everything modelled by hand is then a matter of plain boxes along x and z.
3. **One feature done properly.** The carved faces of the tower are real geometry. `tools/bake_facades.py` draws each face as nested regions ("everything cut at least this deep"), and the viewer turns each step into stone. This is what makes the model read as the Hassan Tower and not as a generic minaret.
4. **Rounds.** Commit, build, publish at `/round-N/`, review, list the fixes, repeat. Earlier rounds stay online, so each can be compared with the one before (`tools/pages.sh`).
5. **Pictures that can be repeated.** `tools/shot.mjs` takes a screenshot from an address such as `?shot&cam=60,18,110&to=0,22,0&time=golden`. `tools/walk.mjs` drives both animals without drawing and tests flight, landings and collisions. `tools/stats.mjs` counts triangles. These let the work be checked without a person at the screen.
6. **An honest ledger.** The README and CREDITS say what is measured, what is estimated and what is left blank. Calligraphy bands are blank because nobody could read them. The mausoleum is shown from outside only. The principal monograph is named as not consulted.
7. **Two animals as the way in.** The stork gives a reason to see the site from above, the cat from the ground. Both belong to the place.
8. **Three languages from the first round**, and phone controls, sound and time of day early on.

### What cost time, and should change

1. **The engine and the site are tangled together.** `src/core/solid.js` imports `../site/court.js` and lists the tower, terraces and mausoleum columns by hand. The night lighting in `src/core/shade.js` contains the positions of the tower and the mausoleum. `src/world.js` holds lamp positions and the opening camera. Nothing in `core/` can be reused as it stands.
2. **The data tools are tied to Rabat.** The centre is typed into two files. `tools/fetch_rasters.py` names one terrain tile, one tree-height tile and the Sentinel-2 squares for Rabat. `tools/bake_landmarks.py` finds map features by dozens of typed coordinates, and the kasbah wall by its number of points.
3. **Elements were modelled first and checked against photographs later.** The lattice on the tower was built three times. The mausoleum was reworked in rounds 1, 3 and 4. The fountain court was redone "after photographs" in round 4. The great arch of Bab Oudaia was moved in round 4 to match the plan. Each of these was time spent on correction.
4. **The scope grew outwards.** Bridges, tram, quay traffic, a marina and 1,658 parked cars arrived in rounds 2 to 4. For a bird that flies over a river city this pays. It is close to a third of the site code.
5. **Weight was dealt with late.** One file of carving is 5.9 MB. Phones needed a fix in almost every round: lighter settings, a light mode that the scene chooses for itself, a quality that is remembered per device, and entering before the large ground pictures arrive.
6. **The build cannot be repeated from the repository alone.** There is no list of the Python packages the tools need. The raw downloads are not kept, and the Sentinel-2 scene that was chosen is not recorded.
7. **The code is hard to review.** `src/world.js` is 60 lines and 15 KB; its longest line is 1,313 characters. A change of one number shows up as a change of a whole paragraph.
8. **Nothing was merged.** `main` still holds only the first commit. Rounds 1 and 2 are not among the published rounds, because the publishing script arrived in round 3, so they cannot be compared with the later ones.

## 2. The steps

Each step ends with something that can be checked. Do not start a step before the one above it has passed.

### Step 0. Fit check (before any code)

Answer three questions and write the answers down in one page.

- **Where does the visitor look?** At the outside (a silhouette, carved faces) or at the inside (courts, rooms, surfaces)? This decides the main feature and which animal leads.
- **What is measured?** Fetch the map data round the centre and count: is the monument one outline or many parts, are heights recorded, are single elements (pillars, fountains, trees) mapped?
- **What can be read from pictures?** Is there a published plan? How many free photographs are there of each part?

Checked when: the page names the centre, the turn, the main feature, the two or three radii, and what will be left out.

### Step 1. Frame and data

- Put the centre, turn, ground level and radii in one settings file that every tool reads.
- Fetch map data, terrain, ground colour and tree heights. Record the release or scene of each.
- Bake them into the files the viewer loads. Keep the raw downloads, or a script that fetches them again exactly.

Checked when: a flat map of the baked data, drawn from above, lines up with an aerial picture.

### Step 2. A reference sheet for each element

Before an element is modelled, collect its photographs and its sizes from the plan, and write its proportions at the top of the script that builds it. If a published size disagrees with the map, settle it here.

Checked when: every element in the inner area has a sheet. Nothing is modelled from memory.

### Step 3. Blockout

Build every element of the inner area as plain masses in the right place and at the right size, with collision from the same numbers. Both animals can already go everywhere.

Checked when: the fixed list of camera views (see Step 6) shows the whole site with nothing missing and nothing floating.

### Step 4. The main feature

Spend the craft on the one thing that makes this monument itself. Build it as geometry or pattern from rules, at full quality, before detailing anything else.

Checked when: a close view of it can be set beside a photograph without embarrassment.

### Step 5. Life and light

Animals, people, plants, water, sound, the hours of the day, night lighting.

### Step 6. Rounds

- Fix a list of about ten camera views in the first round and take them in every round, so that rounds can be compared view by view.
- A round is: commit, run the checks, take the views, publish at `/<site>/round-N/`, review, write the list of fixes.
- Publish from round 1.

### Step 7. Ledger and credits

Keep three lists up to date in every round: measured, estimated, left blank. Give a source for every fact in the texts. Never invent an inscription.

### Limits to hold from the first round

| | Limit |
|---|---|
| Data to download before entering | 6 MB |
| Triangles in a frame, full quality | 4 million |
| Time to enter on a mid-range phone | 10 seconds |
| Longest line of code | 160 characters |

These are proposals: the Hassan Tower model is at 13 MB and 6 to 9 million triangles, and felt it on phones.

## 3. Before a second monument: split the engine from the site

About 30% of the code can carry over once it is separated: sky, light, materials, collision, the two animals, the player, the interface and the checking tools. A further 20% is general in nature but placed by Rabat numbers: visitors, small birds and plants. The remaining half is the Hassan site itself. To make the first two parts reusable:

1. Move to `engine/` and `sites/<name>/`, each site with its own `tools/`, `src/` and `data/`.
2. A site hands the engine its own lists: solid shapes, perches, night lights, places, opening camera. Remove every Rabat number from `core/`.
3. One settings file per site for centre, turn, ground level and radii. The fetch tools take it as input and work out which terrain, tree and satellite tiles to ask for.
4. Add the list of Python packages. Record what was downloaded.
5. Break the long lines.
6. Use the Hassan Tower as the test: after the split, its fixed camera views must look the same as before.
7. Merge to `main`.

## 4. Fit check: the Bahia Palace, Marrakesh

Run on 27 December 2026 against Overture Maps release 2026-12-16 and Wikimedia Commons.

### What is measured

| | Hassan Tower | Bahia Palace |
|---|---|---|
| The monument on the map | 261 pillars, each with position and radius, 185 with height; walls, steps, fountains | One outline of 171 by 108 m, turned about 16 degrees, with six courts as holes |
| The parts | Tower, mosque and mausoleum as separate outlines | Two large courts (44 by 24 m and 36 by 36 m) and four small ones; two fountains; three gardens |
| Rooms, doors, columns | Not applicable | None mapped |
| Building heights nearby | A few mapped | None: 0 of 2,193 buildings within 450 m |
| Trees | Read from the tree-height data | 2 mapped; the gardens are mapped as areas |
| Free photographs on Commons, main category | 245 | 160, with more in nine sub-categories, one for each part of the palace |
| Scanned model to compare with | Not used | On Sketchfab, one room, not downloadable |
| Plan | Caillé, 1949 | Not found yet (the search was cut short by rate limits) |

The nine sub-categories are: entrance, small riad, small courtyard, grand courtyard, grand riad, council chamber, private apartment, hammam, and the decorated ceilings.

One thing to settle in Step 2: the grand courtyard is often quoted as 50 by 30 m (a figure still to be sourced), and the mapped opening is 43.7 by 23.8 m. The two agree if the quoted figure counts a gallery about 3 m deep on each side. That needs a plan to confirm.

### What carries over

- The method: Steps 0 to 7, the rounds, the ledger, the repeatable views.
- The engine third, once split.
- The carving method. Carved plaster is the same kind of thing as carved stone: nested regions cut to a depth.
- The stork. Storks nest on the walls of the El Badi Palace, about 500 m away.

### What is new

1. **Interiors.** The engine has never drawn a room; even the mausoleum is outside only. Rooms need walls with doorways, ceilings, light that falls through a door and fades, and exposure that adapts when the cat walks from a bright court into a dark hall.
2. **Flat ornament.** The Bahia is tile, painted wood and plaster, not relief in stone. Tile patterns follow geometric rules and suit code well. Painted ceilings are freehand flowers and do not: anything drawn there is in the style of the palace and not a copy, and the ledger must say so. Plaster inscriptions stay blank, by the same rule as in Rabat.
3. **The medina.** 2,193 small footprints (half are under 62 m²) with no heights. The trick used in Rabat, reading heights from the 30 m terrain model, will not work in streets this narrow. Heights go by rule.
4. **The horizon.** The High Atlas is the backdrop of Marrakesh and lies several times further off than the 10 km the terrain now reaches.
5. **Most of what is seen will be "from photographs".** In Rabat the pillars are measured. Here only the courts are.

### Suggested scope

- **Lead with the cat.** The palace is one storey and looks inwards. The stork's share is the roofs, the courts from above, and the flight to the neighbours.
- **Courts and galleries first, rooms after.** The courts are open to the sky, which the engine already lights well. Order: entrance garden, small riad, small courtyard, grand courtyard, grand riad. Rooms come in a later round as shells seen through open doors, then the council chamber as the first full interior. Ceilings last.
- **Keep the city thin.** A plain medina, the walls, and four neighbours by rule: El Badi (mapped, with eight openings in its outline), the Koutoubia, the Saadian Tombs and the royal palace.
- **The Koutoubia is nearly free.** It is an Almohad minaret like the Hassan Tower, with the same family of arches and lattice, so the tools that drew the tower's faces can draw its faces too.

### Open questions

1. Is the palace shown as it is today? The earthquake of September 2023 damaged monuments in the medina; what happened to the Bahia, what was repaired and what is still closed needs checking.
2. Does the rule "everything is made in code, no photographs" hold for the painted ceilings?
3. Which plan do we work from?
