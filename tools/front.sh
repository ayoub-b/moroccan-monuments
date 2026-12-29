#!/bin/bash
# The front page as it goes online: the folder home/, the module that installs the app, its worker and its list of files. tools/front.sh <folder to write to> [pack.json of a city ...]
set -e; cd "$(dirname "$0")/.."; O=$1; shift; mkdir -p "$O"; cp -r home/. "$O/"; cp src/core/pocket.js "$O/"; node tools/offline.mjs "$O" home ./ "$@"
