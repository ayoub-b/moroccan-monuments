# Marrakech audio: what to change and where

For the audio agent. Work on branch `claude/quirky-knuth-fmckih` (the Koutoubia is not in `main` yet) and stay in the files named here. Live: https://ayoub-b.github.io/moroccan-monuments/koutoubia/. Line numbers are those of the commit that added this file.

## 1. Make the 15 missing recordings (the biggest step)

What each one is, how long, how many: table "À produire" in `docs/audio/MARRAKECH.md`. Today they are silent, except the hooves, which have a synthetic knock.

Order: `hoof` `wheels` `jingle` → `square` → `gnaoua` `drums` `ghaita` → `grill` `sizzle` `press` `cups` → `moped` `snort` `bunting` `tale`.

**Tempo, so that hands and sound agree** (from `src/marrakech/crowd.js:61-68`):

| Take | Tempo | Seen in the picture |
|---|---|---|
| `gnaoua` | 104 BPM | guembri on the beat, qraqeb twice as fast (208), listeners clap at 104 |
| `ghaita` | 132 BPM | the bendir beside the snake charmer |
| `drums` | 112 BPM | three drummers on the beat, the fourth twice as fast |

Where: WAVs through `tools/audio/prepare.py` (one `cut(...)` line each). It rewrites the whole bank and needs Rabat's WAVs too. If you do not have them, first let it add to `docs/audio/cuts.json` and `src/audio/bank.js` instead.

## 2. Change the engine

| # | Where | Now | Change to |
|---|---|---|---|
| 1 | `tools/audio/prepare.py:16`, `src/audio/mixer.js:137`, `src/audio/field.js:27` | `square` is ordered in stereo but would be cut and played in mono | Add `square` to both lists **and** give it a `span` (about 24). All three together: without the span its position is not a number |
| 2 | `src/audio/director.js:204` and `:209`, `:174` for `crowd` | Water sellers and murmurs drop to a third at night, the square is equally loud all day. In the picture it is fullest in the evening | Follow the crowd in the picture: `Folk.hour()` (set in `src/marrakech/crowd.js:101`, .40 in the morning and at noon, .98 from golden hour on). Hand it over in `update()` of `src/marrakech/sounds.js` |
| 3 | `src/audio/mixer.js:182-207` (`bed`) | A circle's first take starts at any moment | Start it on the next beat of the picture's clock, `world.many.folk.time` |
| 4 | `src/sound.js:49`, `src/audio/mixer.js:111-150` (`play`) | The echo is fed by the whole mix, so near and far are equally wet | One send per voice that grows with distance: almost dry at 3 m, clearly wet at 60 m |
| 5 | `src/audio/space.js:59` (`zone`), `src/sound.js:206` | Marrakech is always `open` | Add the great square (late, wide return), the foot of the ramparts and the narrow lanes |
| 6 | `src/audio/space.js:83`, `src/audio/director.js` (`frame`) | From the lantern the square is at .003, on the very top it is gone | A quiet, dull bed of the square and its drums when the listener is high up, stronger in the evening |
| 7 | `src/audio/carriage.js:33` | On phones (12 voices) hooves push out running sounds. Measured with test takes: in 9 s of riding they cut the calèche's own wheels once | `priority: 1` for every calèche but the one being ridden, and never cut a bed of the ridden one |
| 8 | `src/audio/carriage.js:44` (`mopedSounds`) | Only the nearest moped is heard | The nearest three, each with its own slot. On phones, one |
| 9 | `src/marrakech/sounds.js`, "tables of the food stalls" | No glasses, no tea | Add `{ cafe: true }`: Rabat's `glass` and `tea` then play at the tables (tried, it works). Raise its `g` from .20 to about .30, so that they are also heard where one arrives |
| 10 | `src/sound.js:35` | Compressor at browser defaults (−24 dB, 12:1), which will pump under drums and crowd | Gentler for Marrakech only, through `sound` in `src/core/here.js:25` |

## 3. Then, if there is time

New families, each declared in `director.js` and added to the table in `MARRAKECH.md`: a short moped horn, the driver's tongue click when the calèche sets off, applause at the circles between two takes.

## Leave as it is

Rabat's sound. No call to prayer, no music or voices near the mosque or the tomb of Lalla Zohra. No understandable words until a native speaker has checked them. No copies of existing songs.

## Done when

1. `node --test tools/audio/check.test.mjs`, `node tools/marrakech/walk.mjs sound` and `npm run check` pass.
2. Heard with and without headphones, on a phone too, with `marrakech.html?audioDebug`: the ride from the esplanade to the square, the Gnaoua circle at dusk and the walk from there to the drums, the food stalls at night, the top of the minaret.
3. Pushed to a branch of your own. Putting it online (`PUSH=1 tools/pages_koutoubia.sh`) waits for the owner's yes.
