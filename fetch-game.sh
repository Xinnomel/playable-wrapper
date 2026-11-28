#!/usr/bin/env bash
# Usage: ./fetch-game.sh "https://<game-iframe-url>/index.html"
# Mirrors the game's files into ./game
set -e
URL="$1"
[ -z "$URL" ] && { echo "Usage: $0 <game-index-url>"; exit 1; }
rm -rf game && mkdir game
wget --mirror --page-requisites --no-parent --no-host-directories \
     --adjust-extension --cut-dirs=0 -e robots=off -P game "$URL"
echo "Done. Check game/index.html exists, then: npm install && npm start"
