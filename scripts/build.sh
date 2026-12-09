#!/bin/sh
set -eu

cd "$(dirname "$0")/.."
mkdir -p dist
rm -f dist/x-streak.zip
(cd extension && zip -q -r ../dist/x-streak.zip .)
printf 'Built dist/x-streak.zip\n'
