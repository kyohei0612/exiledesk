#!/bin/sh
# 本番の書き出し (1920x1080): 声 → 全章の見張り → 全部 0 なら撮って重ねて 1 本 (video/output/contents_story.mp4 と _phone.mp4)。
# 使い方: sh run_full.sh   進みは 共有メモ progress/video-contents-story-run.log
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/contents-story
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_fd79ad7d-db07-4f88-aec2-ec63c77667fe/progress/video-contents-story-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/386708277680/scratchpad/cs
log() { echo "$(date +%H:%M) [cs] $*" >> $L; }
$PY -I $T/voice.py > /dev/null 2> "$S/voice.err" || { log "エラー: 声"; exit 1; }
bad=0
for n in 0 1 2 3 4 5 6 7 8; do
  $PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T "$n-" --out "$S/full$n.md" > /dev/null 2> "$S/full$n.err"
  log "済み: 本番前 章 $n 見張り $(tail -1 $S/full$n.md)"
  grep -q "重なり 0 か所" "$S/full$n.md" || bad=1
done
[ $bad = 0 ] || { log "中止: 見張りが 0 でない章がある (本番は撮らない)"; exit 1; }
$PY -I $T/build_all.py --jobs 2 > /dev/null 2>&1 || { log "エラー: 本番の撮り"; exit 1; }
log "済み: 本番の撮り (1920x1080)"
$PY -I $T/compose.py --jobs 2 > /dev/null 2>&1 || { log "エラー: 本番の重ね"; exit 1; }
log "済み: 本番 1 本 (video/output/contents_story.mp4・contents_story_phone.mp4)"
