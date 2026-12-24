#!/bin/sh
# 声 → 読みの整合の数え → 全章の重なりの見張り (撮らない)。進みは共有メモ progress/video-contents-story-run.log
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/contents-story
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_fd79ad7d-db07-4f88-aec2-ec63c77667fe/progress/video-contents-story-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/386708277680/scratchpad/cs
log() { echo "$(date +%H:%M) [cs] $*" >> $L; }
$PY -I $T/voice.py > /dev/null 2> "$S/voice.err" || { log "エラー: 声"; exit 1; }
$PY -I $T/reading_check.py > /dev/null 2> "$S/rc.log"; log "済み: 読みの整合 $(tail -1 $S/rc.log)"
for n in 0 1 2 3 4 5 6 7 8; do
  $PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T "$n-" --out "$S/ov$n.md" > /dev/null 2> "$S/ov$n.err"
  log "済み: 章 $n 見張り $(tail -1 $S/ov$n.md)"
done
log "済み: run_prep"
