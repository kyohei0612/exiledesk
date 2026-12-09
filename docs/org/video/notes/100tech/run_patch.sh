#!/bin/sh
# 差し替え (オーナー 12-09「そこだけやり直し」): 声 (変えた行だけ新しく作られる) → 直した絵だけ撮って重ねる → 1 本につなぎ直す。
# 続けてショート (縦) を声 → 撮り → 重ね。機械チェックは回さない (オーナー 12-09「機械チェックなしで動画作っておk」)。
# 使い方: sh run_patch.sh   進みは progress/video-100tech-run.log
T=C:/Users/kyohei/ExileDesk/docs/org/video/notes/100tech
PY=/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe
L=/c/Users/kyohei/ExileDesk/progress/video-100tech-run.log
S=C:/Users/kyohei/AppData/Local/Temp/claude/s/732266338696/scratchpad
IDS="0-01 0-05 1-04 2-04 3-04 4-02 4-03"
log() { echo "$(date +%H:%M) $*" >> $L; }
log "差し替え 始め ($IDS)"
$PY -I $T/voice.py > /dev/null 2> "$S/voice.err" || { log "エラー: 声"; exit 1; }
$PY -I $T/build_all.py $IDS --jobs 4 > /dev/null 2> "$S/patch_build.err" || { log "エラー: 差し替えの撮り"; exit 1; }
log "済み: 差し替えの撮り (7 枚)"
$PY -I $T/compose.py $IDS --jobs 3 > /dev/null 2> "$S/patch_compose.err" || { log "エラー: 差し替えの重ね"; exit 1; }
log "済み: 差し替え 本編 1 本 (video/output/100tech.mp4・100tech_phone.mp4)"
$PY -I $T/voice.py --short > /dev/null 2> "$S/voice_short.err" || { log "エラー: ショートの声"; exit 1; }
$PY -I $T/build_all.py --short --jobs 4 > /dev/null 2> "$S/short_build.err" || { log "エラー: ショートの撮り"; exit 1; }
$PY -I $T/compose.py --short --jobs 3 > /dev/null 2> "$S/short_compose.err" || { log "エラー: ショートの重ね"; exit 1; }
log "済み: ショート 1 本"
