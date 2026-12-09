#!/bin/sh
# 章ごとの見本: 声 → 重なり・改行の見張り → 0 なら撮って重ねる (確認用 960x540)。
# 使い方: sh run_check.sh <章の頭 例 0-> [<章の頭>...]   進みは progress/video-100tech-run.log
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/100tech
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=/c/Users/kyohei/ExileDesk/progress/video-100tech-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/732266338696/scratchpad
log() { echo "$(date +%H:%M) $*" >> $L; }
$PY -I $T/voice.py > /dev/null 2> "$S/voice.err" || { log "エラー: 声"; exit 1; }
for c in "$@"; do
  n=${c%-}
  $PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T "$c" --out "$S/overlap$n.md" > /dev/null 2> "$S/overlap$n.err"
  log "済み: 章 $n 見張り $(tail -1 $S/overlap$n.md)"
  if grep -q "重なり 0 か所" "$S/overlap$n.md"; then
    $PY -I $T/build_all.py "$c" --low --jobs 4 > /dev/null 2>&1 && $PY -I $T/compose.py "$c" --low > /dev/null 2>&1 \
      && log "済み: 章 $n 見本 (video/output/100tech-ch$n-check.mp4)" || log "エラー: 章 $n 撮り"
  fi
done
log "済み: run_check $*"
