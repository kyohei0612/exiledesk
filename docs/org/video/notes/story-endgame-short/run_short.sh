#!/bin/sh
# ショート (縦 1080x1920): 声 → 読みの整合 → 見張り (重なり・改行・端・空の画面・置かない枠)。--build で 0 なら撮って重ね、480p も作る。
# 使い方: sh run_short.sh [--build]   進みは共有メモ progress/video-endgame-story-run.log。出る物 = video/output/story_endgame_short-short.mp4・story_endgame_short-short_phone.mp4
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/story-endgame-short
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=/c/Users/kyohei/ExileDesk/progress/video-endgame-story-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/936365555189/scratchpad
O=/c/Users/kyohei/ExileDesk/video/output
log() { echo "$(date +%H:%M) [eg-short ショート] $*" >> $L; }
$PY -I $T/voice.py --short > /dev/null 2> "$S/voice_short.err" || { log "エラー: ショートの声"; exit 1; }
$PY -I $T/reading_check.py --short > /dev/null 2> "$S/rc_short.log"; log "済み: ショート 読みの整合 $(tail -1 $S/rc_short.log)"
$PY -I /c/Users/kyohei/ExileDesk/video/scripts/check_overlap.py $T --short --out "$S/short.md" > /dev/null 2> "$S/short.err"
log "済み: ショート 見張り $(tail -1 $S/short.md)"
[ "$1" = "--build" ] || { log "済み: run_short (撮らない)"; exit 0; }
grep -q "重なり 0 か所" "$S/short.md" || { log "止めた: 見張りが 0 でない"; exit 1; }
$PY -I $T/build_all.py --short --jobs 2 > /dev/null 2>&1 || { log "エラー: ショートの撮り"; exit 1; }
$PY -I $T/compose.py --short --jobs 2 > /dev/null 2>&1 || { log "エラー: ショートの重ね"; exit 1; }
ffmpeg -y -loglevel error -i $O/story_endgame_short-short.mp4 -vf scale=480:-2 -c:v libx264 -crf 28 -preset fast -c:a aac -b:a 64k $O/story_endgame_short-short_phone.mp4 || { log "エラー: ショートの 480p"; exit 1; }
log "済み: ショート 1 本と 480p (video/output/story_endgame_short-short.mp4・story_endgame_short-short_phone.mp4)"
