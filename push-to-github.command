#!/bin/zsh
cd "$(dirname "$0")" || exit 1
git --git-dir=/Users/ryanhua/Documents/Codex/game-center-git-data --work-tree=/Users/ryanhua/Documents/Codex/game-center push -u origin main
