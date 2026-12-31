#!/bin/bash
# Put the current build of Rabat on the gh-pages branch, at /hassan/: tools/pages.sh <round>. The number is only for the history: earlier rounds are not kept online any more, git has them (sources/VERSIONS.md).
# The front page, with the choice between Rabat and Marrakech, is the folder home/ made ready by tools/front.sh. It and /hassan/ are parts of one app that can be installed (tools/offline.mjs). koutoubia/, bahia/ and badi/ belong to other scripts (tools/pages_koutoubia.sh, tools/pages_bahia.sh, tools/pages_badi.sh) and are never touched.
# tools/pages.sh <round> v1 keeps the same build a second time under v1/ as well. A version that is online is never written over.
set -e; N=$1; [[ $N =~ ^[0-9]+$ ]] || { echo "usage: tools/pages.sh <round number> [v<number>]"; exit 1; }; V=$2; [[ -z $V || $V =~ ^v[0-9]+$ ]] || { echo "a version is called v1, v2 ..."; exit 1; }
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"; [ -z "$(git status --porcelain)" ] || { echo "commit first: a round must match a commit"; exit 1; }
SRC=$(git rev-parse --short HEAD); OUT=$(mktemp -d); trap 'set +e; cd "$ROOT"; git worktree remove --force "$OUT/w" 2>/dev/null; git branch -D pages-new 2>/dev/null; rm -rf "$OUT"' EXIT
ONLY=index npx vite build --outDir "$OUT/b" --emptyOutDir > /dev/null; rm -rf "$OUT/b/data/marrakech" "$OUT/b/still_marrakech.webp" "$OUT/b/data/bahia" "$OUT/b/still_bahia.webp" "$OUT/b/data/badi" "$OUT/b/data/near" "$OUT/b/still_badi.webp"; [ ! -e "$OUT/b/marrakech.html" ] || { echo "stopped: Marrakech is in the build of Rabat"; exit 1; }   # both cities live in one tree; each goes online with its own files only
tools/own_audio.sh "$OUT/b" colonnade estuary grove canopy tide alley arch billroll
git worktree prune
if git fetch -q --depth 1 origin gh-pages 2>/dev/null; then git worktree add -q --detach "$OUT/w" FETCH_HEAD; else git worktree add -q --detach "$OUT/w"; git -C "$OUT/w" checkout -q --orphan pages-new; git -C "$OUT/w" rm -rqf .; fi
cd "$OUT/w"; rm -rf hassan round-[0-9]*; cp -r ../b hassan; touch .nojekyll   # a round-<number> is a copy of an earlier build that no page links to
for p in hassan/*.html; do sed -i 's#<head>#<head><meta name="robots" content="noindex">#' "$p"; done
if [ -n "$V" ]; then [ -e "$V" ] && { echo "$V is online already and stays as it is"; exit 1; }; cp -r hassan "$V"; fi
# the front page: its files are listed in .front, so that the next one can take them away again and nothing else
if [ -f .front ]; then while read -r f; do [[ $f =~ ^[A-Za-z0-9_.-]+$ && $f != . && $f != .. ]] && rm -rf "./$f"; done < .front; fi
H="$OUT/w/hassan"; K="$OUT/w/koutoubia"; Q="$OUT/w/bahia"; Z="$OUT/w/badi"; [ -f "$K/pack.json" ] || echo "note: koutoubia/pack.json is missing, the app would not keep Marrakech"
"$ROOT/tools/front.sh" "$OUT/f" "$H/none" "$K/pack.json" "$Q/pack.json" "$Z/pack.json" > /dev/null; (cd "$ROOT"; node tools/offline.mjs "$H" hassan ../ "$OUT/f/pack.json" "$K/pack.json" "$Q/pack.json" "$Z/pack.json"); rm -rf "$OUT/f"; "$ROOT/tools/front.sh" "$OUT/f" "$H/pack.json" "$K/pack.json" "$Q/pack.json" "$Z/pack.json"   # each page names the sizes of the other parts
ls -A "$OUT/f" > .front; while read -r f; do [ ! -e "$f" ] || { echo "$f is online already and is not part of the front page"; exit 1; }; done < .front
cp -r "$OUT/f/." .; OTHER=$(git status --porcelain -- koutoubia bahia badi 'v[0-9]*' | grep -v "^?? $V/" || true); [ -z "$OTHER" ] || { echo "stopped, this would change other pages: $OTHER"; exit 1; }
git add -A; git commit -q -m "Round $N, built from $SRC" -m "${TRAILER:-}"; echo "round $N ready: $(du -sh hassan | cut -f1), from $SRC, commit $(git rev-parse HEAD)"
[ -n "$KEEP" ] && { mkdir -p "$KEEP"; cp -r . "$KEEP/"; rm -f "$KEEP/.git"; }
[ "$PUSH" = 1 ] && git push origin HEAD:refs/heads/gh-pages || echo "dry run: set PUSH=1 to put it online"
