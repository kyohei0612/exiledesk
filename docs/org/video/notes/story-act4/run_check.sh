#!/bin/sh
# 章ごとの見本: 声 → 重なり・改行の見張り → 0 なら撮って重ねる (確認用 960x540) → 480p 版。
# 使い方: sh run_check.sh <章の頭 例 0-> [<章の頭>...]   進みは 共有メモ progress/video-story-act4-run.log
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/story-act4
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=/c/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_9865418d-e8cb-4994-9a7a-d3d368e4355a/progress/video-story-act4-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/185788151249/scratchpad
O=C:/Users/kyohei/ExileDesk/video/output
log() { echo "$(date +%H:%M) $*" >> $L; }
$PY -I $T/voice.py > /dev/null 2> "$S/voice.err" || { log "エラー: 声"; exit 1; }
for c in "$@"; do
  n=${c%-}
  $PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T "$c" --out "$S/overlap$n.md" > /dev/null 2> "$S/overlap$n.err"
  log "済み: 章 $n 見張り $(tail -1 $S/overlap$n.md)"
  if grep -q "重なり 0 か所" "$S/overlap$n.md"; then
    $PY -I $T/build_all.py "$c" --low --jobs 4 > /dev/null 2>&1 && $PY -I $T/compose.py "$c" --low > /dev/null 2>&1 \
      && ffmpeg -y -loglevel error -i $O/story_act4-ch$n-check.mp4 -vf scale=-2:480 -c:v h264_nvenc -preset p5 -cq 32 -c:a aac -b:a 64k $O/story_act4-ch${n}_phone.mp4 \
      && log "済み: 章 $n 見本 (video/output/story_act4-ch${n}_phone.mp4)" || log "エラー: 章 $n 撮り"
  else
    log "止め: 章 $n 見張りが 0 でない ($S/overlap$n.md)"
  fi
done
log "済み: run_check $*"
