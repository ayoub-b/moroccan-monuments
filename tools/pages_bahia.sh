#!/bin/bash
# Put the Bahia on the gh-pages branch in a folder of its own, bahia/. Nothing outside that folder is touched: the Hassan Tower, the Koutoubia, the rounds and the front page stay as they are, and the script stops if they would not.
# tools/pages_bahia.sh makes a dry run and leaves the pages in $KEEP, if given; PUSH=1 puts them online.
set -e; D=bahia; ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"; [ -z "$(git status --porcelain)" ] || { echo "commit first: what is online must match a commit"; exit 1; }
SRC=$(git rev-parse --short HEAD); OUT=$(mktemp -d); trap 'set +e; cd "$ROOT"; git worktree remove --force "$OUT/w" 2>/dev/null; rm -rf "$OUT"' EXIT
ONLY=bahia VITE_RABAT=../hassan/ VITE_KOUTOUBIA=../koutoubia/ VITE_BADI=../badi/ npx vite build --outDir "$OUT/b" --emptyOutDir > /dev/null; mv "$OUT/b/bahia.html" "$OUT/b/index.html"; sed -i 's#<head>#<head><meta name="robots" content="noindex">#' "$OUT/b/index.html"
find "$OUT/b/data" -maxdepth 1 -type f ! -name life.json -delete; find "$OUT/b/data/marrakech" -type f ! -name atlas.json -delete; rm -f "$OUT/b/still.webp" "$OUT/b/still_marrakech.webp" "$OUT/b/still_badi.webp"; rm -rf "$OUT/b/data/badi"   # of the other places only the animals and the mountains are needed here
[ -s "$OUT/b/data/marrakech/atlas.json" ] || { echo "stopped: the mountains are missing"; exit 1; }
[ -s "$OUT/b/data/life.json" ] || { echo "stopped: data/life.json is missing, the town would never be finished"; exit 1; }
tools/own_audio.sh "$OUT/b" riad passage
git worktree prune; git fetch -q origin gh-pages; git worktree add -q --detach "$OUT/w" FETCH_HEAD
node tools/offline.mjs "$OUT/b" bahia ../ "$OUT/w/pack.json" "$OUT/w/hassan/pack.json" "$OUT/w/koutoubia/pack.json" "$OUT/w/badi/pack.json"   # last: part of the app of the front page, works without a network
[ -s "$OUT/b/pack.json" ] || { echo "stopped: pack.json is missing, installed phones would never get a newer version"; exit 1; }
cd "$OUT/w"; rm -rf "$D"; cp -r ../b "$D"; git add -A
OTHER=$(git diff --cached --name-only | grep -v "^$D/" || true); [ -z "$OTHER" ] || { echo "stopped, this would change other pages:"; echo "$OTHER"; exit 1; }
git diff --cached --quiet && { echo "already online as it is"; exit 0; }
git commit -q -m "Bahia, built from $SRC" -m "${TRAILER:-}"; echo "bahia ready: $(du -sh "$D" | cut -f1), from $SRC; $(git diff --name-only HEAD~1 | grep -vc "^$D/" || true) files changed elsewhere"
[ -n "$KEEP" ] && { mkdir -p "$KEEP"; cp -r . "$KEEP/"; rm -f "$KEEP/.git"; }
if [ "$PUSH" = 1 ]; then git push origin HEAD:refs/heads/gh-pages; else echo "dry run: set PUSH=1 to put it online"; fi
