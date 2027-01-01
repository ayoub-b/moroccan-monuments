# Tools

The first line of each file says what it does and how to run it. Pictures go to `shots/`, which git ignores.

- `WORK=folder` changes where output goes. `REPO=folder` looks at another copy of the site.
- `.mjs` files need `npm install` and Playwright (`npm install --no-save playwright && npx playwright install chromium`).
- `.py` files need `pip install -r tools/requirements.txt`.

| Folder | For |
|---|---|
| `photos/` | Find photographs on Wikimedia Commons, save them, list author and licence. Contact sheets and side-by-side crops. `rect.py` turns a photograph of the tower into a straight view with a grid in metres. |
| `map/` | Look at the maps, heights and satellite picture round the site. `satellogic.py` downloads the satellite picture. |
| `ornament/` | Draw the carved panels, count their triangles. |
| `view/` | Pictures of the site: several views (`six.sh`), the reviewers' views (`r4set.sh`), menus (`uis.mjs`), title (`title.mjs`), film strips of the animals (`film.mjs`, `catfilm.mjs`, `strip.mjs`), the built and the published site (`dist.mjs`, `live.mjs`). |
| `check/` | Tests: where the cat can walk (`flood.js`, `roam.js`), paws and shoes that slide, landings, people walking through things, pinch zoom, triangles, sound. |
| `tests/` | Tests of the animals, the places and the loading. `bump.mjs`: the stork flown at everything. `ground.mjs`: the ground that is drawn is the ground that is walked. `units.mjs`: no surface uses more pictures than Apple graphics allow. `../../tools/cat.mjs` (`npm run check:cat`): the cat's views, stalk, jump, guided walk and events, in both cities. `far.mjs`: the phone version, there and back. `through.mjs`: what it could still fly through (it also makes `public/data/air_*.json`). `way.mjs`: whether every sight can be walked to (with `BAKE=1` it makes `public/data/way_*.json`, which the arrow follows). `early.mjs`: the first seconds, while things load. |
| `home/` | The pictures of the front page (`home/pictures/`). `photos.mjs` photographs a tower in the running model at six hours of the day and draws its outline; the viewpoints are in `hassan.json` and `koutoubia.json`. `cat.mjs` draws the seated cat turning its head. `sheets.py` turns both into the files of the page. `icons.mjs` draws the icon of the app and the two pictures shown when it is installed. `app.mjs` tests the whole site as an app: offered, installed, opened with the server gone, updated. `update.mjs` plays a phone that installed one round and meets the next: it takes the new one by itself and opens it without a network; give it two worktrees of `gh-pages`, the old and the new. `lost.mjs` plays a phone whose graphics chip refuses the page (`src/core/chip.js`). `outside.mjs` plays a browser extension that breaks a basic function (`src/core/guard.js`). `posters.mjs` photographs the eight posters and the picture for shared links in the running models, with the viewpoints, hours and the stork's place in `posters.json`; `posters.py` turns them into the files of the page (the photograph, and a mask of what stands before its sky, for the depth); `card.mjs` puts the name on the picture for shared links; `start.mjs` tests that each poster leads to its place in the models |
| `apple/` | `snap.mjs`: the site on the graphics of a Mac: black pixels, surfaces refused, pictures. Run it before every round. `smooth.mjs`: how evenly the pictures come there, for the guided walk, the running cat and the stork. `cat.txt`: the views of the cat for `snap.mjs`, good for both cities |

Some scripts in `map/` were first looks, made before the exact position of the tower was known. They are up to a metre off. `tools/frame.py` has the final numbers.

Wikimedia Commons limits how often you may ask. The scripts wait, and stop when refused. Leave it for an hour, then run them again.
