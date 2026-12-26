#!/bin/bash
# 用指定版本的程式與素材、加上目前的拍照腳本，打包一份舊版給盲比用：tools/oldbuild.sh [git 版本] → .tmp/old/dist/index.html
set -e; cd "$(dirname "$0")/.."; R=${1:-HEAD}; mkdir -p .tmp/old; find .tmp/old -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
git archive "$R" src assets data tools package.json | tar -x -C .tmp/old; ln -sfn "$PWD/node_modules" .tmp/old/node_modules; cp src/core/shots.js .tmp/old/src/core/shots.js; (cd .tmp/old && node tools/build.mjs)
