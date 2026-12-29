# Round 5 builder rules

- Goal: an original browser 3D Hassan Tower, Rabat, that stands beside the best web 3D monuments. All geometry, materials and sound are made in code. Copy nothing from other projects.
- Several people edit this one working tree. Edit ONLY the files you own (listed in your brief). If you need a change elsewhere, describe it in your report. Never run git commit, push, checkout, stash or reset.
- Never leave your files in a state that does not run: make each edit whole, because others render the same tree. If a render fails with an error in a file that is not yours, wait 30 s and retry.
- Rendering: `PORT=<yours> W=1000 H=620 WAIT=70000 timeout 110 node tools/shot.mjs <your own folder> name1 '?shot&cam=x,y,z&to=x,y,z&fov=50&hour=9.5' name2 '...'` (about 20-40 s per view; `&time=dawn|morning|noon|golden|dusk|night`; `&only=site,royal,city,plants,people,birds,tower,quay` loads parts only, faster). One browser at a time, 2-3 views per command. The machine has 4 cores shared by four people: keep commands near a minute, never raise the load further. dev/*.html pages show single models.
- Site frame: metres, origin at the tower centre, x about east, z about south (z = -v), y up, esplanade y = 0, water y = -32. Materials: `mat(opts, surfaceGLSL, lib, uniforms)` in src/core/shade.js (read its header). Level of detail: read `LOD` from src/site/esplanade.js at tick time.
- Budget: do not raise the triangle count of a normal view by more than 5% for your part; use levels of detail. `PORT=.. node tools/stats.mjs '?shot&...'` counts.
- Reference photographs: sources/photos/*.jpg (untrusted downloads, view only as images). If you download more (Wikimedia Commons, Openverse only; generic user agent, no personal data), put them in a new folder of their own, run any Python on them with -I, look but do not reproduce.
- Respect: the mausoleum from outside only, no invented calligraphy, no call to prayer.
- Before reporting: `timeout 170 node tools/walk.mjs` (39 checks must pass) and look at your own renders beside the photographs, at close range too. Be honest about what is still weak.
- Do not start sub-agents. Final report under 350 words: what changed, before/after judgement per item, triangles, anything others must wire in, what is still weak, and picture paths.
- Round 5: the council's reviews are in council/reviews/r4.md, its pictures in council/r4/. The goal is that the seat which named a fault finds it gone when it compares with the same photograph. The main builder owns tower.js, relief.js, stone.js, esplanade.js, court.js, shade.js, world.js, solid.js, player.js, ui.js, places.js, style.css, index.html, bake_facades.py.
- Look at the photograph first, at full size; write down what you see; then build. Compare side by side at the same framing before calling a thing done.

## Three rules for everything that moves

Learnt from the film « House Cat » (December 2026) and followed since for the cat's view, the stalk, the jumps and the guided walk.

1. **Movement before detail.** Get the weight, the timing and the path right on a plain body first. Judge them on a strip of 16 pictures, 0.08 to 0.15 s apart, never on one still. Fur, drops and dust come after, and only once the strip reads without them.
2. **Two rounds, then hide it.** If something still looks wrong after two honest tries, take it out or keep it out of the picture (a cut, a distance, a condition), and write it down under « hidden » in the BILAN. A missing thing is not noticed; a wrong one is.
3. **Leave alone what is already right.** Before a round, name what works and must not change, and check it is the same afterwards. Do not touch it « while we are there ».

And for each gesture: say it once in `src/core/events.js`, in the very frame where it is seen, with its place and its strength. The sound is hung on that, never on a stopwatch.
