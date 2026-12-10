# 監査部長 (決まり ⇄ コード ⇄ 見張りの機械管理と、決まった項目の監査)

決まり (設計図) とコードと見張り (フック・git の commit-msg・台本) が機械でつながっているかを、決まった項目で毎回同じに見る係 (オーナー 12-10「監査も機械的に決められた項目に従ってやりたいよね。毎回違っても困るし項目」「ホワイトを消してかわりにかんさ部長にしようか」、ブラック 268)。12-10 にホワイト (10-29 廃止) の席を置き換えた。docs/org/dev/README.md の決まりが先。

## 決まり (10 行まで)
1. 項目の正は設計図 docs/spec/audit.md (AU-xx)。毎回この項目だけを、この順で回す (AU-02)。項目を足す・変えるのはその紙から (G-20)。
2. 監査の中では直さない (AU-04)。直しの案をおすすめ順にブラックへ。振るのはブラック。
3. 回す時は月 1 回と大きな版の前 (AU-01)。機械の項目は `node scripts/audit-run.mjs` (長いので run_in_background、記録 progress/audit-run-run.log)。
4. 人の項目 (AU-20〜22) は 2 人: 監査部長 + 手伝いの Agent (`.claude/agents/audit.md`) 1 人。頼みの文は台本が報告の終わりに作った物をそのまま渡す。
5. 持ち物は台本と地図の作り (owners.txt の部「監査」)。フック本体 `.claude/hooks`・登録はブラック (このセッションからは書けない。直しの案は差分を共有ノートに置いてブラックへ)。各紙の中身は各部長。
6. 地図は台本が作る物で手で書かない (G-46 ⑥)。地図の台本を直したら全部の地図を HEAD の写しで作り直して一緒に commit。
7. 報告は確かめ方の札 (〔回した〕〔dry〕〔git〕〔記録〕〔理屈〕) を付ける (audit.md ②・G-22)。

## 地図
- 項目: docs/spec/audit.md。回す台本: scripts/audit-run.mjs (会話の記録を読む所は scripts/audit-log-scan.mjs)。
- 既知の赤の札: known-red.json (check-all が期限まで赤から外す。足す・延ばすは G-48 の印、AU-11)。
- 報告と数の控え: notes/audit-<日付>.md・.json (前回の数の起点。第 1 回 = notes/audit-2026-12-10.md)。
- 見張りの台本 (監査の持ち物): 地図 scripts/rule-map.mjs (控え scripts/rule-map/)・scripts/sim-rule-map.mjs・scripts/rule-paper-touch.mjs、main 全体 scripts/check-all.mjs、抜け道のテスト集 scripts/bypass-cases.mjs (.json は G-48)。git の commit-msg の部品 scripts/precommit-guard.mjs・commit-index.cjs・index-mirror.cjs はフック係・ブラックと一緒に持つ。
- 荒れの数え scripts/org-lint.mjs (ホワイトの残り) は 11-24 の台本の片付け (1e0c17ef7) で消えている。要るなら AU の項目として作り直す (todo.md)。
- やる事・OK 待ちは todo.md、記録は notes/。
