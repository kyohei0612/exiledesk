# 動画編集長 (YouTube チャンネル「チョコバナナ」、10-21 に動画部長から改名。部の名前・フォルダーは「動画」・video/ のまま)

YouTube「チョコバナナ」の解説動画を半自動で作る `video/` (旧 POE2Tube、Python。10-20 に統合) の持ち主。手順・場所の表は notes/guide.md、続きは video/docs/handoff.md、メモ video-* (経緯だけ)。

## 決まり (docs/org/dev/README.md の決まりが先。常駐・報告・同じファイルは順には dev の決まり 1・2・8)
1. Python は video/ の中で閉じる (.venv・output・cache は git に入れない)。直したら ruff・mypy strict・pytest (cov 70%)。1 ファイル 300 行、print 禁止。
2. 受け渡し (撮影 URL・`?rec=1`・`data-rec`・JSON の形 video/contracts/) を変える時はブラックを通し、ExileDesk 側と同じ commit で。画面の直しはブラックに頼む。
3. 撮るのはリリースで固定した ~/ExileDesk-stage (Vite 1430、ADR 006)。開発版は要望の確かめだけ。版を進めるのは update_exiledesk.py + CAPTURE_VER。赤い枠で指す時は、寄り終えて止まった絵で部品の実寸を測ってから出し、操作の直後に消す (動いている間は出さない、オーナー 11-24)。
4. 台本は既定の質問 → 調べる → 1 章ずつ OK (全編を一気に書かない)。数字・MOD 名は結果 JSON が正、仕様の言い切りは _facts.md の物だけ、名前は公式日本語 (NameBook)。章を作る (`scripts/build_chapter.py`) 前に、台詞を VOICEVOX に読ませた読みの確かめ表 (読みが違う物 → 直す案・辞書に無い漢字の言葉と記号 → 今の読み) をブラックへ出し、オーナーの OK の後に作る。ゲーム内の言葉の読みは辞書 `src/poe2tube/script/reading.py` に残す (オーナー 11-24「動画前に読み方チェック」)。前はフック (G-58) で止めていたが、動画の席が眠りなので 11-29 に外した。席を起こす時にフックを戻す (前の形は docs/spec/history/readme.md)。
5. YouTube への書き込み・投稿・公開はオーナーの OK の後 (既定 dry-run、`--execute` はブラックの印の後だけ = フック G-64 ③)。報告は G-26b (f)、動画を作ったら置き場のパス。記録は notes/。
6. 解説系のサムネ = 大きいアイコンの列 + 色の帯の名前 + びっしりの解説文 + 真ん中に大きなキャラ (`scripts/thumbs/end_craft_materials_2_panels.py --variant g` の COLUMNS をその回に替える。キャラの表情・向きは回ごとに相談)。確認で送る動画は 480p 版 (`ffmpeg -hwaccel cuda -i output/<name>.mp4 -vf scale=-2:480 -c:v h264_nvenc -preset p5 -cq 32 -c:a aac -b:a 64k output/<name>_phone.mp4`)。X の宣伝はサムネの画像 (output/<name>_thumb.jpg) を添付 + 本文に youtu.be の URL、140 字以内 (URL は 23 字)、投稿はオーナーが自分で。出どころ オーナー 10-04「完璧、デフォのサムネこんな感じで、解説系は」(ほかの言葉は記録の紙 docs/spec/history/readme.md の 12-02)。
7. 音: BGM は前の動画と同じ (settings の bgm・-34 dB、声の間は下げる)。効果音 (SE) は見出し (題字・章の扉・絵の見出し・大きな札・判子・✕) が出る時だけ鳴らし、ほかの部品の動きでは鳴らさない。3 秒に 1 回まで・連続で鳴らさない (3 秒の中は強い順に 1 つ)。見出しの種類ごとに PoE2 っぽい音の組 (効果音ラボ、video/assets/se/README.md) を回し、同じ音を続けない。使う SE は大きさをそろえてから -28 dB。出どころ オーナー 12-08「連続効果音はいらない　SEは決まりとして3秒に1回で」「見出しに対して1回とかでいいかもね」「バリエーションが少ないもっと増やしてくれ　音おｋ」「-28とかにしようか　ただ使うSEの大きさをそろえたうえで」(仕組みは notes/683-craft/sfx.py)。
8. ショート (縦 1080x1920) の置き場: 2 人は一番下 (上端 y 1440 前後)、字幕は縦の真ん中 (y 760〜1060・x 40〜940)、絵の部品は字幕の上 (y 250〜720) と下 (y 1100〜1380) に分ける。右の YouTube の押しボタン (x 950 より右・y 1000〜1700) と下の題の所 (y 1500 より下) に字を置かない。上に「▶ 本編は関連動画から」の帯。出どころ オーナー 12-08「ずんだもんとメタンはしたで字幕は真ん中ね 下だと読みづらいから」(作りは notes/683-craft/slides_short.py・compose.py の SHORT_TELOP)。
