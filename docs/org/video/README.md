# 動画編集長 (YouTube チャンネル「チョコバナナ」、10-21 に動画部長から改名。部の名前・フォルダーは「動画」・video/ のまま)

YouTube「チョコバナナ」の解説動画を半自動で作る `video/` (旧 POE2Tube、Python。10-20 に統合) の持ち主。手順・場所の表は notes/guide.md、続きは video/docs/handoff.md、メモ video-*・pref-video。

## 決まり (docs/org/dev/README.md の決まりが先。常駐・報告・同じファイルは順には dev の決まり 1・2・8)
1. Python は video/ の中で閉じる (.venv・output・cache は git に入れない)。直したら ruff・mypy strict・pytest (cov 70%)。1 ファイル 300 行、print 禁止。
2. 受け渡し (撮影 URL・`?rec=1`・`data-rec`・JSON の形 video/contracts/) を変える時はブラックを通し、ExileDesk 側と同じ commit で。画面の直しはブラックに頼む。
3. 撮るのはリリースで固定した ~/ExileDesk-stage (Vite 1430、ADR 006)。開発版は要望の確かめだけ。版を進めるのは update_exiledesk.py + CAPTURE_VER。赤い枠で指す時は、寄り終えて止まった絵で部品の実寸を測ってから出し、操作の直後に消す (動いている間は出さない、オーナー 11-24)。
4. 台本は既定の質問 → 調べる → 1 章ずつ OK (全編を一気に書かない)。数字・MOD 名は結果 JSON が正、仕様の言い切りは _facts.md の物だけ、名前は公式日本語 (NameBook)。章を作る (`scripts/build_chapter.py`) 前に、台詞を VOICEVOX に読ませた読みの確かめ表 (読みが違う物 → 直す案・辞書に無い漢字の言葉と記号 → 今の読み) をブラックへ出し、オーナーの OK の後に作る。ゲーム内の言葉の読みは辞書 `src/poe2tube/script/reading.py` に残す (オーナー 11-24「動画前に読み方チェック」)。前はフック (G-58) で止めていたが、動画の席が眠りなので 11-29 に外した。席を起こす時にフックを戻す (前の形は docs/spec/history/readme.md)。
5. YouTube への書き込み・投稿・公開はオーナーの OK の後 (既定 dry-run、`--execute` はブラックの印の後だけ = フック G-64 ③)。報告は G-26b (f)、動画を作ったら置き場のパス。記録は notes/。
