#!/usr/bin/env bash
# Downloads a web game's files into the "game" folder. Usage: ./fetch-game.sh "https://<host>/.../index.html"
exec node "$(dirname "$0")/fetch-game.js" "$@"
