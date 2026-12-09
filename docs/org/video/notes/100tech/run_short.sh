#!/bin/sh
# ショートの見本 (縦 1080x1920): 声 → 見張り (重なり・改行・端・空の画面) → 0 なら撮って重ねる。
# 使い方: sh run_short.sh [--low]   進みは progress/video-100tech-run.log。出る物 = video/output/100tech-short.mp4
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/100tech
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=/c/Users/kyohei/ExileDesk/progress/video-100tech-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/732266338696/scratchpad
log() { echo "$(date +%H:%M) $*" >> $L; }
$PY -I $T/voice.py --short > /dev/null 2> "$S/voice_short.err" || { log "エラー: ショートの声"; exit 1; }
$PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T --short --out "$S/short.md" > /dev/null 2> "$S/short.err"
log "済み: ショート 見張り $(tail -1 $S/short.md)"
grep -q "重なり 0 か所" "$S/short.md" || exit 1
$PY -I $T/build_all.py --short $1 --jobs 4 > /dev/null 2>&1 || { log "エラー: ショートの撮り"; exit 1; }
$PY -I $T/compose.py --short --jobs 4 > /dev/null 2>&1 || { log "エラー: ショートの重ね"; exit 1; }
log "済み: ショート 1 本 (video/output/100tech-short.mp4)"
