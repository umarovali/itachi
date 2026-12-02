#!/usr/bin/env bash
set -euo pipefail
BASE=https://nodejs.org/dist/latest-v24.x
DIR=/opt/itachi/node
TMP=$(mktemp -d)
cd "$TMP"
curl -fsSL "$BASE/SHASUMS256.txt" -o SHASUMS256.txt
FILE=$(grep -o 'node-v[0-9.]*-linux-x64\.tar\.xz' SHASUMS256.txt | head -1)
curl -fsSL "$BASE/$FILE" -o "$FILE"
grep " $FILE\$" SHASUMS256.txt | sha256sum -c -
rm -rf "$DIR" && mkdir -p "$DIR"
tar -xJf "$FILE" -C "$DIR" --strip-components=1
rm -rf "$TMP" "$DIR/include" "$DIR/share"
"$DIR/bin/node" -v
