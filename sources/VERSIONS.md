# Versions kept

| Version | Online | Code | What it holds |
|---|---|---|---|
| V1, 27 December 2026 | https://ayoub-b.github.io/moroccan-monuments/v1/ | commit `373143a27994a3f785eb4de435c854369782c411` (round 7) | Hassan Tower, the esplanade, the mausoleum with its inside, the city round them; the stork and the cat |
| V2, 29 December 2026 | https://ayoub-b.github.io/moroccan-monuments/v2/ | commit `c9d9d1ee1e2e416ddca1f5d6dd40eb0b43c0e5b2` (round 16 with Chellah repaired) | V1, rebuilt, and Chellah, the Kasbah of the Udayas and Bab Rouah, the ground, river and city between them, the new sound |

`tools/pages.sh` never writes over a version that is online. To go back to the code of a version: `git checkout 373143a` (V1) or `git checkout c9d9d1e` (V2) and `npm run dev`.

The front page, https://ayoub-b.github.io/moroccan-monuments/, leads to `/hassan/`, the current round of Rabat, and to `/koutoubia/`. V1 and V2 are still online at their own address, but no page links to them. Rounds 3 to 17 were at `/round-<number>/` until 30 December 2026; they were copies of earlier builds, about 320 MB, and were taken away. They are still in the history of the `gh-pages` branch: `git show 58bfb36 --stat`, `git checkout 58bfb36 -- round-9`.
