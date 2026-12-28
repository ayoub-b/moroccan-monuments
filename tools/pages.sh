#!/bin/bash
# Put the current build on the gh-pages branch as one review round: tools/pages.sh <round>. Earlier rounds stay; the front page opens the latest one.
# tools/pages.sh <round> v1 keeps the same build a second time under v1/ as well. A version that is online is never written over.
# The latest round is also put under rabat/, an address that does not change: that copy is the one a phone installs and keeps for use with no connection.
set -e; N=$1; [[ $N =~ ^[0-9]+$ ]] || { echo "usage: tools/pages.sh <round number> [v<number>]"; exit 1; }; V=$2; [[ -z $V || $V =~ ^v[0-9]+$ ]] || { echo "a version is called v1, v2 ..."; exit 1; }
ROOT=$(git rev-parse --show-toplevel); cd "$ROOT"; [ -z "$(git status --porcelain)" ] || { echo "commit first: a round must match a commit"; exit 1; }
SRC=$(git rev-parse --short HEAD); OUT=$(mktemp -d); trap 'set +e; cd "$ROOT"; git worktree remove --force "$OUT/w" 2>/dev/null; git branch -D pages-new 2>/dev/null; rm -rf "$OUT"' EXIT
npx vite build --outDir "$OUT/b" --emptyOutDir > /dev/null; git worktree prune
if git fetch -q --depth 1 origin gh-pages 2>/dev/null; then git worktree add -q --detach "$OUT/w" FETCH_HEAD; else git worktree add -q --detach "$OUT/w"; git -C "$OUT/w" checkout -q --orphan pages-new; git -C "$OUT/w" rm -rqf .; fi
cd "$OUT/w"; rm -rf "round-$N"; cp -r ../b "round-$N"; touch .nojekyll
sed -i 's#<head>#<head><meta name="robots" content="noindex">#' "round-$N/index.html"
rm -f "round-$N/sw.js" "round-$N/manifest.webmanifest"   # a round is a record and stays an ordinary page: a phone keeps rabat/ only
if [ -n "$V" ]; then [ -e "$V" ] && { echo "$V is online already and stays as it is"; exit 1; }; cp -r "round-$N" "$V"; fi
K=""; for d in $(ls -d v[0-9]* 2>/dev/null | sort -V); do K="<li><a href=\"./$d/\">Version ${d#v}</a>, kept as it is</li>$K"; done; L=""; LAST=0; for d in $(ls -d round-* | sort -t- -k2 -n); do k=${d#round-}; LAST=$k; L="<li><a href=\"./$d/\">Round $k</a></li>$L"; done
if [ "$N" = "$LAST" ]; then rm -rf rabat; cp -r ../b rabat; sed -i 's#<head>#<head><meta name="robots" content="noindex">#' rabat/index.html; node "$ROOT/tools/offline.mjs" rabat; fi   # index.html has changed: the list of files is written again
FRONT=rabat; [ -d rabat ] || FRONT="round-$LAST"
cat > index.html <<H
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=./$FRONT/"><title>Hassan Tower, Rabat</title></head><body><p><a href="./$FRONT/">Open the latest round</a></p></body></html>
H
cat > rounds.html <<H
<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Hassan Tower: every round</title><style>body{margin:3rem auto;max-width:36rem;padding:0 1.2rem;background:#16211d;color:#f3ede2;font:1.1rem/1.6 system-ui,sans-serif}a{color:#8fd3b2}</style></head><body><h1>Hassan Tower, Rabat</h1><p>Work in progress, non-commercial. Each round stays at its own address.</p><p><a href="./$FRONT/">The latest round</a> can be put on a phone's home screen. It then opens with no connection.</p><ul>$K</ul><ul>$L</ul></body></html>
H
git add -A; git commit -q -m "Round $N, built from $SRC" -m "${TRAILER:-}"; echo "round $N ready: $(du -sh "round-$N" | cut -f1), from $SRC"
[ "$PUSH" = 1 ] && git push origin HEAD:refs/heads/gh-pages || echo "dry run: set PUSH=1 to put it online"
