# Second pass against /optimized/

[Open the second build](https://ayoub-b.github.io/moroccan-monuments/optimized2/) or
[open the reference](https://ayoub-b.github.io/moroccan-monuments/optimized/).
The reference is branch `optimized` at `2059d7c` and Pages at `8d367a8`.
Each path has its own app ID, service worker scope and offline store. Browser
preferences still share the origin. Use fresh browser profiles, the same
quality setting, route and device for a cold comparison.

## What changed

* Only the static build packs the surveys. An outline now has an origin
  and a sequence of integer steps that can be shared across translations.
  The largest polygons with holes are triangulated at build time with the
  same Three.js Earcut implementation. Encoding all triangulations cost too
  much transfer space. The build stores 22 at Hassan and 3 at Koutoubia.
* On a smooth carved edge, adjacent triangles share outer vertices. They
  share inner vertices only when the UV projection also agrees. The vertex
  writer checks capacity once for all four attributes. Winding, corner
  normals, both detail levels, texture coordinates and surface parameters
  stay intact.
* The palace mesh is stored in byte planes with modulo-256 differences.
  The stable split between solid and lattice triangles happens at build
  time. Each scene file is one gzip member. Browsers can decompress with
  the platform API or the JS decoder included with Three.js, which is
  loaded only on the fallback path.
* Palace bounds now have two levels. A block of 1,024 triangles is tested
  first. Only boundary blocks need individual tests of 64-triangle spans.
  Adjacent visible runs separated by up to 1,536 offscreen triangles are
  submitted together. This extra work reduces draw overhead. Across 30
  combinations, smaller gaps cut more geometry but increased submissions.
  For example, 64 with no joining took 986 Bahia draws over 16 views.
* The palace gardens keep original instance order and sort depth. Wind
  displacement is bounded by 1.4² × 0.030 × 2 = 0.1176 local units per
  axis. The bounds include 0.12 before instance transforms. An early
  8-plant grouping raised El Badi herb draws from 12 to 218. A sweep of
  nine group sizes over eight views favored 32 for herbs. Larger trees
  use individual bounds, with shared geometry and material.

No graphics or audio quality settings changed. No new runtime cache,
timeout, LOD cutoff or frame cap was introduced.

## CPU-side cold loads

Linux VM, Xeon Platinum 8370C, quota equivalent to four cores, Chromium
156, Vite on loopback. Three fresh contexts per version and workload,
in ABBAAB order with A as the reference. Times include reading scene data
and generating geometry and textures. They exclude JS module loading,
GPU upload, rendering and output hashing. Browser process CPU sums include
worker threads. All numbers are milliseconds, rounded to the nearest ms.

| Workload | Reference median (range) | Second median (range) | Browser CPU medians |
|---|---:|---:|---:|
| Hassan | 3,836 (1,954–7,426) | 1,622 (1,379–1,694) | 6,280 → 2,520 |
| Koutoubia | 2,119 (846–2,509) | 795 (589–1,192) | 3,040 → 1,800 |
| Bahia, phone | 3,400 (2,471–3,565) | 2,957 (2,296–5,678) | 6,300 → 4,880 |
| El Badi, phone | 1,816 (1,548–1,869) | 1,522 (1,228–1,568) | 2,810 → 2,650 |
| Bahia, full | 9,331 (8,314–13,372) | 8,787 (8,006–8,898) | 16,030 → 12,830 |
| El Badi, full | 5,658 (3,281–6,372) | 3,870 (3,512–4,814) | 8,070 → 6,540 |

The host was shared. The first candidate palace trial overlapped a build
and another reference trial overlapped a submission profile. All trials
are included. The first candidate trial may include the flat span test used before
adding parent bounds. Both used the same span and gap sizes. Overlapping ranges,
especially for the palaces, make the exact speedups uncertain. The Vite
reference serves raw JSON locally, whereas Pages compresses it. The byte
counts below separate transfer savings from the CPU-side test.

## WebKit checks

Linux WebKit 27.2, fresh contexts in the same browser, three paired rounds
per workload. The order alternated each round. This series ran after the
software render finished. Times are milliseconds.

| Scene | Reference samples | Second samples | Medians |
|---|---|---|---:|
| Hassan | 2111, 1987, 2939 | 1471, 806, 1059 | 2111 → 1059 |
| Koutoubia | 822, 632, 740 | 671, 571, 1423 | 740 → 671 |
| Bahia, phone | 9847, 7848, 7061 | 7579, 5466, 6459 | 7848 → 6459 |
| El Badi, phone | 4253, 3978, 4179 | 3653, 3129, 6918 | 4179 → 3653 |

Koutoubia and El Badi had individual regressions in the third round.
The sample sizes cannot establish tail latency. Earlier single WebKit
output checks that overlapped other work also showed slower candidate
times on those two scenes and Bahia. These runs establish compatibility
with the tested WebKit engine. Physical Safari and Android remain untested.

## Work and bandwidth

| Scene file | Reference wire bytes | Second wire bytes | Transfer savings at 10 Mb/s |
|---|---:|---:|---:|
| Hassan | 587,532 | 555,681 | 25 ms |
| Koutoubia | 275,647 | 202,988 | 58 ms |
| Bahia | 1,511,092 | 472,045 | 831 ms |
| El Badi | 1,776,535 | 987,540 | 631 ms |

Both columns were measured on live GitHub Pages with HTTP gzip and include
only these four resources. Pages applies HTTP gzip even to the packed
binary files. Total transfer went from 4,150,806 to 2,218,254 bytes.
The link model divides the byte difference by 1,250,000 bytes/s. Other
requests can overlap that transfer. Together the four offline packs shrink
by 27,367,981 bytes. Geometry array lengths drop from 110,688,676 to
85,029,676 bytes for Hassan and from 49,713,758 to 38,386,718 for
Koutoubia. At an illustrative 20 GB/s, writing just these new buffers once
would take 4.25 and 1.92 ms. The corresponding savings per write or upload
are 1.28 and 0.57 ms. This is a bandwidth model. Array capacity, scratch
space and intermediate reads are extra. Geometry generation is still far
from a pure streaming workload.

Across 16 views per palace, including portrait, the conservative visibility
test checked every omitted triangle. No intersecting triangle was lost.
Shadow traversal preserved pending main-camera ranges.

| Solid only | Submitted triangles | Draws |
|---|---:|---:|
| Bahia | 1,298,256 → 1,048,863 | 256 → 248 |
| El Badi | 851,600 → 730,599 | 133 → 129 |

## Paired draws of the two Pages builds

Chromium 156 using SwiftShader at 320 × 180, phone quality, fixed camera.
Both builds ran in the same browser in separate WebGL contexts. The PNG
captured at first ready matched byte for byte for each palace. Timings cover
the scene draw with all three shadow cascades and synchronized readback.
They exclude simulation and postprocessing. Four draws per build in
ABBAABBA order, including the first. Stock interactive play schedules
cascades differently. The extra calls are a tradeoff for less vertex work.

| Scene | Triangles | Calls | Median software draw, ms |
|---|---:|---:|---:|
| Bahia | 3,973,847 → 2,712,889 | 180 → 261 | 8,714 → 8,188 |
| El Badi | 3,174,539 → 3,102,379 | 195 → 240 | 7,882 → 6,576 |

| Scene | Reference samples in ms | Second samples in ms |
|---|---|---|
| Bahia | 8262, 6513, 9869, 9165 | 10047, 6729, 7985, 8392 |
| El Badi | 8810, 6486, 9260, 6954 | 8668, 6584, 6567, 6029 |

The sample ranges overlap. This is evidence of lower submitted geometry
and a lower observed median on a software renderer. The number of calls
goes up and phone GPU timing could differ. The towers were compared by
ordered primitives and bounds. No city-wide tower FPS result is claimed.

Both tower detail levels matched the corresponding original ordered
triangle and bounds hashes within each engine. The phone checks also
compared the generated relief texture bytes. Palace texture and geometry
hashes matched at both settings on Chromium and at phone settings on
WebKit. The test covers the scene components above. It does not exhaust
every interactive route, weather condition or camera position.

The published Pages commit is `41c48da`, built from source `e4edca3`.
All 1,279 changed files are under `optimized2/`. The live verification
checked 37 resources against the local build, covering all five entry
pages, offline manifests, service workers, JS bundles and packed scenes.

## Verification and reproduction

Node 24, locked npm dependencies and Playwright 1.66.1. The reference worktree
must contain the same raw survey exports. The cold harness can run a single
tree, or serve both and alternate which runs first in each pair. Index 0 is
the reference in paired output. The original ABBAAB series above used six
separate invocations of the single-tree harness, one round per invocation.
Set `CHROME` for a system Chromium.

```sh
npm ci
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium webkit
git worktree add --detach /tmp/first 2059d7c
cp -r node_modules /tmp/first/
node tools/check-scenes.mjs
node tools/check-sections.mjs
node --test tools/audio/acoustics.test.mjs
REFERENCE=/tmp/first RUNS=3 node tools/cold.mjs
REFERENCE=/tmp/first ENGINE=webkit RUNS=3 node tools/cold.mjs rabat marrakech bahia-low badi-low
REFERENCE=/tmp/first RUNS=1 EXPANDED=1 node tools/cold.mjs rabat marrakech rabat-low marrakech-low
(cd /tmp/first && tools/optimized.sh /tmp/pages/optimized)
tools/optimized.sh /tmp/pages/optimized2
REFERENCE=/tmp/pages/optimized OUT=/tmp/test node tools/frames.mjs /tmp/pages/optimized2 bahia badi
cmp /tmp/test-reference-bahia.png /tmp/test-bahia.png
cmp /tmp/test-reference-badi.png /tmp/test-badi.png
```

The tower index buffers intentionally change. Compare the expanded stream
hash within an engine. The harness expands every attribute in triangle order
and checks index bounds. It includes bounding spheres and, with the latest
harness, tower relief texture bytes. For palaces the raw array digest covers
the index buffers, all attributes, floor pixels and every layer of the four
texture arrays. The round-trip test exercises both decompression paths,
compares each baked triangulation to the browser algorithm, and checks the
order, transforms and wind bounds of instanced batches.

This VM has no physical GPU, energy counters or attached phones. A 60 Hz
display allows 16.67 ms per frame, or 8.33 ms at 120 Hz. The tests do not
demonstrate either budget on a phone. To check energy on devices, alternate
fresh runs of each path on the same scene, route, camera, display brightness,
quality, temperature and battery state. Measure joules per cold start and
frames per joule over the same route with a power monitor. Use Safari on
iPhone and Mac and Chrome on Android, including a sustained run for thermal
throttling. CPU time, transferred bytes and triangle counts cannot establish
energy parity.
