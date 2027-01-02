#!/usr/bin/env bash
# Build the complete GitHub Pages preview into a new directory. Nothing is pushed.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
dest=$(realpath -m "${1:?give a fresh output directory ending in /optimized2}")
[[ ${dest##*/} == optimized2 && ! -e $dest ]] || { echo "Expected a new optimized2 directory" >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
names=(home hassan koutoubia bahia badi)
export VITE_RABAT=../hassan/ VITE_KOUTOUBIA=../koutoubia/ VITE_BAHIA=../bahia/ VITE_BADI=../badi/
cp -r home "$tmp/home"
cp src/core/pocket.js "$tmp/home/"
sed -i 's|"id": "/moroccan-monuments/"|"id": "/moroccan-monuments/optimized2/"|' "$tmp/home/monuments.webmanifest"
for name in hassan koutoubia bahia badi; do
  case "$name" in
    hassan) page=index; sounds=(colonnade estuary grove canopy tide alley arch billroll);;
    koutoubia) page=marrakech; sounds=(bazaar copper alley citrus);;
    bahia) page=bahia; sounds=(riad passage);;
    badi) page=badi; sounds=(rampart cistern billroll);;
  esac
  d="$tmp/$name"
  ONLY=$page node_modules/.bin/vite build --outDir "$d" --emptyOutDir --logLevel warn
  if [[ $page != index ]]; then
    mv "$d/$page.html" "$d/index.html"
    find "$d/data" -maxdepth 1 -type f ! -name life.json -delete
    rm "$d/still.webp"
  else
    rm -rf "$d/data/near"
  fi
  for city in marrakech bahia badi; do
    if [[ $page != "$city" ]]; then
      rm "$d/still_$city.webp"
      if [[ $city == marrakech && $page != index ]]; then
        find "$d/data/marrakech" -type f ! -name atlas.json -delete
      else
        rm -rf "$d/data/$city"
      fi
    fi
  done
  sed -i 's#<head>#<head><meta name="robots" content="noindex">#' "$d/index.html"
  tools/own_audio.sh "$d" "${sounds[@]}"
done
# The installer needs all five sizes before it decides which doors are online.
for name in "${names[@]}"; do cp "$tmp/$name/index.html" "$tmp/$name.html"; done
for pass in 1 2; do
  for name in "${names[@]}"; do
    others=()
    for n in "${names[@]}"; do
      if [[ $n != "$name" ]]; then others+=("$tmp/$n/pack.json"); fi
    done
    up=../
    if [[ $name == home ]]; then up=./; fi
    cp "$tmp/$name.html" "$tmp/$name/index.html"
    node tools/offline.mjs "$tmp/$name" "$name" "$up" "${others[@]}"
  done
done
mkdir -p "$dest"
cp -r "$tmp/home/." "$dest"
cp -r "$tmp"/{hassan,koutoubia,bahia,badi} "$dest/"
