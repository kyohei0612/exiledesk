#!/bin/sh
# 指定の絵を撮り直し (sh run_redo.sh <id の頭>...) → 全部を重ねて 1 本 → 480p 版
log() { echo "$(date +%H:%M) $*" >> /c/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_9865418d-e8cb-4994-9a7a-d3d368e4355a/progress/video-story-act2-run.log; }
/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe -I /c/Users/kyohei/ExileDesk/docs/org/video/notes/story-act2/build_all.py "$@" --jobs 4 > /dev/null 2>&1 || { log "エラー: 撮り直し"; exit 1; }
log "済み: 撮り直し $*"
/c/Users/kyohei/ExileDesk/video/.venv/Scripts/python.exe -I /c/Users/kyohei/ExileDesk/docs/org/video/notes/story-act2/compose.py --jobs 3 > /dev/null 2>&1 || { log "エラー: 本番の重ね"; exit 1; }
O=/c/Users/kyohei/ExileDesk/video/output
ffmpeg -y -loglevel error -hwaccel cuda -i $O/story_act2-v2.mp4 -vf scale=-2:480 -c:v h264_nvenc -preset p5 -cq 32 -c:a aac -b:a 64k $O/story_act2-v2_phone.mp4 || { log "エラー: 480p"; exit 1; }
log "済み: 本番 1 本と 480p (video/output/story_act2-v2.mp4・story_act2-v2_phone.mp4)"
