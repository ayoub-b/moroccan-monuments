# Cold scene measurements

See [second-pass measurements](SECOND-PASS.md) for this branch and the
comparison with /optimized/. The first-pass results and commands below
apply to the original `optimized` branch at `2059d7c`.

The reference is main at `c8805a6`, deployed as `72c6b36`. The preview lives at
[optimized/](https://ayoub-b.github.io/moroccan-monuments/optimized/).
The apps have separate manifest IDs, service worker scopes and offline stores.
They still share browser preferences on the same origin. For a cold comparison
use separate fresh browser profiles, the same quality, and the same route.

## Scope

The build interns repeated tower outlines and transposes bytes within each
palace mesh attribute for HTTP compression. The loader reconstructs every
original value before rendering. A complete uncompressed Hassan mesh would
weigh 110,688,676 bytes. Keeping the compact outlines avoids shipping that
buffer to each phone. The new builder estimates vertex counts from the source
polygons, writes into typed storage and reuses edge-normal scratch space.

The palace loader overlaps image transfers with the plan and releases each
decoded sheet pair after consumption. At full resolution one export pair is
12 × 1024 × 1024 × (1 + 3) × 4 bytes, or 192 MiB as RGBA. The previous Bahia
loop held five pairs until the end. The new loop needs at most the current
pair and the next pair of decoded sheets. The separate light maps, compressed
blobs, scratch arrays and GPU resources also use memory. These are layout
calculations, not measured resident memory.

The palace renderer tests ordered index spans against each camera's frustum
and merges adjacent visible spans. It preserves the original vertex buffers,
index order, lights, materials and shadow resolution. From 256 through 8192
triangles per span, smaller spans rejected more work but needed more draws.
At 1024 triangles, the 16-view geometry check submitted 1,298,256 of 4,320,080
solid Bahia triangles in 256 draws, and 851,600 of 2,975,376 El Badi triangles
in 133 draws. This check covers the solid palace only. It checks every omitted
triangle's bounds, including the last partial span, and verifies a shadow pass
cannot overwrite pending eye groups.

## Reproduce

Use Node 24 and the locked dependencies. The browser tools additionally use
Playwright (tested with 1.66.1). Set CHROME to use an installed Chromium.
Copy tools/cold.mjs into an independent reference checkout to measure both
revisions with the same harness. Each trial creates a fresh browser context.
The timers cover scene data loading on localhost and CPU preparation, excluding
module imports, GPU upload, frame rendering and the subsequent output digest.
The Chromium CPU counter sums browser process time and is sensitive to other
browser work. It cannot establish watts or joules.

```sh
npm ci
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium webkit
node tools/cold.mjs
ENGINE=webkit node tools/cold.mjs rabat marrakech bahia-low badi-low
node tools/check-sections.mjs
tools/optimized.sh /tmp/preview/optimized
OUT=/tmp/original node tools/frames.mjs /path/to/original-pages bahia badi
OUT=/tmp/candidate node tools/frames.mjs /tmp/preview/optimized bahia badi
cmp /tmp/original-bahia.png /tmp/candidate-bahia.png
cmp /tmp/original-badi.png /tmp/candidate-badi.png
```

The frame tool uses Chromium SwiftShader, 320 × 180, the existing mobile
quality setting and a fixed camera. It synchronizes using a pixel read only
in the benchmark. It exercises the screenshot path, which skips interactive
warm-up and forces all cascades. Times from this software renderer do not
predict mobile frame rates.

## Measurements in the Linux test VM

Chromium 156, two logical CPUs for the loader tests, fresh browser context
per sample, uncompressed Vite on loopback. Three trials per version. The
tower numbers use the default detail setting. Palace numbers use the app's
existing phone detail setting and include creation of the mesh. Comparisons
are within each row. Results vary substantially on this shared VM.

| Component | Median elapsed ms before → after | Browser CPU ms before → after | Geometry JSON gzip bytes before → after |
| --- | ---: | ---: | ---: |
| Hassan | 3,337 → 2,134 | 4,200 → 2,670 | 823,413 → 569,579 |
| Koutoubia | 1,560 → 908 | 2,280 → 1,240 | 304,470 → 266,967 |
| Bahia | 5,126 → 2,066 | 6,560 → 2,800 | 3,924,755 → 1,485,170 |
| El Badi | 2,161 → 1,100 | 2,750 → 1,540 | 3,256,754 → 1,752,763 |

The loader test starts after JS imports and ends before drawing. These are
not whole-page speedups. The tower series interleaved the reference and
candidate in ABBAAB order. Its first pair overlapped a CPU-intensive software
render and the slowest Hassan baseline took 12.1 seconds. The two subsequent
Hassan pairs were 3.34 and 3.28 seconds before versus 2.10 and 2.13 after.
An initial phone palace series mixed with other work showed a regression.
A separate run with no concurrent rendering compared the reference, first
rewrite, and final copy/yield strategy in ABC-CBA-BAC order. Median times
for the middle version were 2,457 and 1,379 ms. The final version copies
packed RGBA words, overwrites opaque canvas tiles and uses scheduler.yield
where supported. The original browser fallback remains available.

The gzip figures use level 6 on the corresponding JSON files alone. At
10 Mbit/s the 2,439,585-byte reduction for Bahia saves about 1.95 seconds
of link occupancy. Actual loading overlaps other work. This machine copied
128 MiB between warmed typed arrays in a median 40.9 ms across nine trials,
about 3.28 GB/s of useful payload. Even a single copy of Bahia's 408 MiB
full-resolution texture stack would take about 130 ms at that rate. Each
60 Hz frame allows 16.67 ms. Cutting redundant memory traffic and submission
work matters even where rendering is display-limited.

## Device validation still required

Linux WebKit exercises the WebKit engine. It cannot certify the iOS Safari
GPU driver, Android, or energy use on either device. Compare the two paths
on the same iPhone and Android phone from the same battery and thermal state.
Use fresh profiles and fixed brightness, network, quality and route. Record
time to control, p95/p99 frame time, rendered resolution and detail, thermal
state, joules to control and joules per presented frame over a sustained
walk and flight. Check room transitions, mirrors, sky changes, audio, switching
cities and offline install. A lower CPU counter or triangle count alone does
not establish energy savings.

## Output and renderer checks

SHA-256 comparisons of ordered geometry buffers matched in Chromium for
both towers and both palaces at both quality settings. The palace checks
also include floor data and all prepared texture arrays. Linux WebKit 27.2
matched its own reference for both default-detail tower meshes and phone
palace data. No shader sampling, lighting, audio, resolution or adaptive
quality settings changed. The full original Rabat software rendering run
stalled and was interrupted, so tower checks cover the generated buffers,
not whole rendered city frames.

The initial separate Chromium processes for the two palace scenes drew
identical PNGs, but had **slower** median software frame times with culling
(6.67 to 7.59 s for Bahia and 4.97 to 6.66 s for El Badi). These were
different runs on a shared VM. To separate the effects of draw submission
from loading and machine load, the frame harness also alternates both paths
in the same WebGL context. It fixes the scene, uses the same camera and
three shadow cascades, and excludes simulation and post-processing.
Five samples per path, including the first pair. Times in milliseconds.

```sh
COMPARE=isolated ONLY=palace OUT=/tmp/solid node tools/frames.mjs /tmp/preview/optimized bahia badi
COMPARE=full OUT=/tmp/all node tools/frames.mjs /tmp/preview/optimized bahia badi
```

| Work | Triangles before → after | Calls before → after | Median ms before → after |
| --- | ---: | ---: | ---: |
| Bahia solid only | 1,080,020 → 802,516 | 4 → 37 | 3,224 → 2,973 |
| El Badi solid only | 743,844 → 486,820 | 4 → 18 | 1,090 → 1,010 |
| Bahia full draw | 4,251,351 → 3,973,847 | 147 → 180 | 9,204 → 8,476 |
| El Badi full draw | 3,431,563 → 3,174,539 | 181 → 195 | 6,714 → 6,386 |

The final phone-tier screenshots matched the original PNGs byte for byte
for the two default palace camera positions. Median full-scene draw times
in this paired test fell by 7.9% and 4.9%. The samples overlap, so these are
observations, not guaranteed improvements. There is no hardware GPU or
energy meter in the VM.
