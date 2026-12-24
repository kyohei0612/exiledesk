# 公開の時の手順 — story_endgame_short (残りのお話 4:12) とショート (12-24 に用意)

YouTube に書くのは、オーナーの OK (動画の中身・サムネ・題) が出て、ブラックから印 `~/.claude/exiledesk-video-ok` つきで知らせが来てから (G-64)。それまでは何も上げない。本筋 (12-23) と同じ流れ。

## 0. 用意してある物

| 物 | 置き場 |
|---|---|
| 本編 1080p (1920x1080 30fps、-24.8 LUFS = 本筋 -25.0 と同じ) | video/output/story_endgame_short.mp4 |
| 本編 480p (見る用) | video/output/story_endgame_short_phone.mp4 |
| ショート (縦 1080x1920) と 480p | video/output/story_endgame_short-short.mp4・story_endgame_short-short_phone.mp4 |
| 上げる時の中身 (題・説明欄・タグ) | video/data/publish/story_endgame_short.json・story_endgame_short-short.json |
| 題の案 3 つ・説明欄の元 | description.md (この隣) |
| X の案 | post-x.md (この隣) |
| サムネの背景 3 枚 (字はオーナー) | progress/owner-snaps/endgame-short-1224-thumb/ |

## 1. サムネと題を入れる

1. オーナーの字入りのサムネを jpg (1280x720、2MB まで) にして video/output/story_endgame_short-thumb/owner_final.jpg に置く (本筋と同じ。png なら PIL で jpg に直す)
2. story_endgame_short.json の `"thumbnail"` をそのパス (`output/story_endgame_short-thumb/owner_final.jpg`) に、`"title"` をオーナーの選んだ題 (サムネの字を頭に) にする。説明欄の 2 行目の要約もサムネの字に合わせる
3. カレンシー・ボスの名前を足したら、check-names (scratchpad/check-names-1224.mjs) で表にあるか照らす

## 2. 本編を上げる

1. dry-run: `cd video && PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/publish_video.py story_endgame_short` (説明欄に ▶ があるので -I を付けず utf-8 で。cp932 のエラーを避ける)
2. 中身を目で見て、よければ同じ物に `--execute`
3. 読み戻し: `build_service().videos().list(part="snippet,status", id=<id>)` で題・説明欄・公開の状態・サムネを照らす
4. URL を post-x.md の `<本編の URL>`・story_endgame_short-short.json の説明欄の「(本編の URL は公開の後に入れる)」に入れる

## 3. ショートを上げる

1. ショートの絵の終わりの「本編の絵」は、今は本編の題の絵 (img/0-01-title-still.png)。オーナーのサムネができたら slides_short.py の `_main()` をそのサムネに替えて `sh run_short.sh --build` で作り直す (本筋のショートと同じ。VOICEVOX は声が変わらないので要らないが、立ったら止める)
2. dry-run → `--execute` → 読み戻し (本編と同じ)

## 4. 関連の動画 (API では書けない)

- ショートの「関連動画」は YouTube Data API に欄が無い (12-23 に確かめた)。オーナーが YouTube Studio で入れる:
  Studio → コンテンツ → ショート → 対象のショートの「詳細」→「関連動画」→ 本編 (story_endgame_short) を選ぶ → 保存
- 本筋の本編 (https://youtu.be/RMhYfrNL8lU) の説明欄に、この本編への案内を足すか (「▶ 残りのお話はこちら」) はオーナーに聞く。足すなら publish の update で説明欄だけ書き換える

## 5. 出した後

- progress/video-endgame-story.md の 3 行目と run.log に URL と時刻
- post-x.md の URL を入れ替えてオーナーへ (X に出すのはオーナー)
- ブラックに 2〜5 行で知らせる
