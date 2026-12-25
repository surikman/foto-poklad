#!/usr/bin/env bash
# Zvýši číslo verzie v index.html (vidno ho na úvode) aj v sw.js (offline cache). Spusti pred každým nasadením.
set -euo pipefail
cd "$(dirname "$0")/.."
v=$(( $(sed -nE "s/^const V='poklad-v([0-9]+)'.*/\1/p" sw.js) + 1 ))
perl -pi -e "s/^const V='poklad-v\d+'/const V='poklad-v$v'/" sw.js
perl -pi -e "s/^const VERSION=\d+/const VERSION=$v/" index.html
grep -q "^const V='poklad-v$v'" sw.js && grep -q "^const VERSION=$v," index.html && echo "version $v"
