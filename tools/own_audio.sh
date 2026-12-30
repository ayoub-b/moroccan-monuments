#!/bin/bash
# The long recordings that belong to one place (src/audio/places.js) go online only with the page that plays them. tools/own_audio.sh <built page> <its own recordings ...>
set -e; O=$1/audio; shift; ALL="colonnade estuary grove canopy tide alley arch bazaar copper riad passage rampart cistern billroll citrus"
for k in "$@"; do ls "$O/$k"-*.mp3 > /dev/null || { echo "stopped: no recording called $k"; exit 1; }; done
for k in $ALL; do [[ " $* " == *" $k "* ]] || rm -f "$O/$k"-[0-9]*.mp3; done
