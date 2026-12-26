i=0
for r in 2996dd9:00 6910c2d:01 05f25b8:02 f35a7ef:04 7c71444:05 b47f537:06 77705f6:08 196a4b1:09 1e9e176:13 a348a51:14 96820a3:15; do R=${r%%:*}; N=${r##*:}
 if tools/oldbuild.sh $R > .tmp/hist/b$N.log 2>&1; then cp .tmp/old/dist/index.html .tmp/hist/r$N.html; echo "$N ok"; else
  # 新的拍照腳本對不上舊版，改用那一版自己的
  git show $R:src/core/shots.js > .tmp/old/src/core/shots.js; (cd .tmp/old && node tools/build.mjs) > .tmp/hist/b$N.log 2>&1 && cp .tmp/old/dist/index.html .tmp/hist/r$N.html && echo "$N ok(own shots)" || echo "$N FAIL $(tail -n 2 .tmp/hist/b$N.log)"; fi; done
