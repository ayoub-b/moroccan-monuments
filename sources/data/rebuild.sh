#!/bin/bash
# Rebuild public/data from the source files. Run from anywhere:
#   sources/data/rebuild.sh restore   copy sources/data/raw back to data/raw (works offline)
#   sources/data/rebuild.sh fetch     or download the same files again from where they came
#   sources/data/rebuild.sh bake      make every file in public/data, in the order they need each other (about 2 minutes)
#   sources/data/rebuild.sh check     compare public/data with the last commit
set -eo pipefail; cd "$(dirname "$0")/../.."; PY=${PYTHON:-python3}; mkdir -p data/raw public/data
case $1 in
restore) cp sources/data/raw/* data/raw/; mkdir -p data/raw/marrakech; cp sources/data/marrakech/* data/raw/marrakech/;;
fetch) for k in building water land_use segment infra land; do $PY tools/fetch_overture.py $k; done; for k in dem canopy s2; do $PY tools/fetch_rasters.py $k; done
  for k in building water land_use segment infra land; do $PY tools/marrakech/fetch_overture.py $k; done; for k in dem canopy s2 atlas; do $PY tools/marrakech/fetch_rasters.py $k; done;;
bake) for s in site ground city landmarks quay street lights facades royal; do echo "-- $s"; $PY tools/bake_$s.py | cut -c1-200; done; $PY tools/pack.py; echo '-- marrakech'; $PY tools/marrakech/bake_site.py | cut -c1-200; $PY tools/marrakech/bake_minaret.py | cut -c1-200;;
check) git diff --stat --exit-code -- public/data && echo "public/data is the same as in the last commit";;
*) sed -n 2,6p sources/data/rebuild.sh; exit 1;;
esac
