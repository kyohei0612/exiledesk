# 監査 2026-12-10-rerun (監査部長、台本 scripts/audit-run.mjs が作った ① ② ③。④〜⑥ は人が足す。項目の正は docs/spec/audit.md)

## ① 範囲

- HEAD `50967e01b`・前回 無し (第 1 回)・AU-10 の起点 `—`

## ② 機械の項目

| 項目 | 今回 | 前回 | 札 |
|---|---|---|---|
| AU-10 commit の当て直し | — | — | 〔git〕 |
| AU-11 main 全体 | 44 本中 赤 0 | — | 〔回した〕 |
| AU-12 抜け道のテスト集 | 213 件・赤 0・既知の穴 76 | — | 〔dry・git〕 |
| AU-13 地図 | 古い地図 0・紙だけ 3・コードだけ 93・見張りの無い行 1363 (行 1524) | — | 〔回した〕 |
| AU-14 出しの記録 | 見張りを通らない出し 8 | — | 〔記録〕 |
| AU-15 止めと回り道 | 止め 4668・止めた後 3 分で通した 9 | — | 〔記録〕 |

## ③ 赤の中身

### AU-13 紙ごと

| 紙 | 行 | 古い | 紙だけ | コードだけ | 見張りの無い行 |
|---|---|---|---|---|---|
| daily | 161 | — | 0 | 0 | 154 |
| shared-ui | 135 | — | 0 | 0 | 122 |
| emu | 69 | — | 0 | 0 | 64 |
| system | 95 | — | 0 | 0 | 91 |
| release | 27 | — | 0 | 0 | 19 |
| engine | 132 | — | 0 | 0 | 94 |
| post | 56 | — | 0 | 0 | 50 |
| tutorial | 25 | — | 0 | 0 | 21 |
| README | 64 | — | 3 | 15 | 25 |
| audit | 13 | — | 0 | 0 | 11 |
| sim-rules-* | 747 | — | 0 | 78 | 712 |

### AU-14 見張りを通らない出し

- 2026-12-06T12:14:08.402Z 4e7b25ac-86a6-4d18-b63b-6e47fe5b7e9f.jsonl: `echo "$(date +%H:%M) R-06b 4.45 秒で通過。見た目 × 23 は全部デイリー (メンテ)。server/web deploy だけ開始" >> progress/release-883-run.log; pnpm --dir server/web run deploy > progress`
- 2026-12-01T02:24:42.040Z 66beac6e-07c5-4617-ad59-09f86e6d1c7c.jsonl: `pnpm --dir C:/Users/kyohei/ExileDesk-preview/server/web run deploy > C:/Users/kyohei/ExileDesk/progress/release-icons-deploy2.out 2>&1; echo "wrangler 済み exit=$`
- 2026-12-01T02:24:55.300Z 66beac6e-07c5-4617-ad59-09f86e6d1c7c.jsonl: `pnpm --dir C:/Users/kyohei/ExileDesk-preview/server/web run deploy > C:/Users/kyohei/ExileDesk/progress/release-icons-deploy2.out 2>&1; echo "wrangler 済み exit=$`
- 2026-12-09T07:28:39.333Z 6c0af5a2-cdd6-4aef-a043-b0c4dbd9f96d.jsonl: `P=C:/Users/kyohei/ExileDesk; echo "$(date +%H:%M) 見張りの再実行 × 33 = 全部メンテ (0.1.894 と同じ)。ブラック指示 (オーナー 12-09「ア」) で dist-web から server/web deploy だけ" >> $P/progress/r`
- 2026-12-05T06:00:00.314Z 6d0ca856-1723-4409-b6b5-f5416b81fcb0.jsonl: `R=/c/Users/kyohei/ExileDesk; S=/c/Users/kyohei/AppData/Local/Temp/claude/s/604393677811/scratchpad; npx --prefix $R/server/live wrangler deploy --dry-run --outd`
- 2026-12-06T08:56:55.974Z 725660e9-be98-419d-8f2c-6b2b1327919f.jsonl: `R=C:/Users/kyohei/ExileDesk; echo "$(date +%H:%M) server/web deploy 開始 (オーナー「ア」、U-87 のデイリー測れないを飛ばす)" >> $R/progress/release-881-run.log; pnpm --dir $R/server/we`
- 2026-12-04T23:55:28.030Z f215c795-7344-45ec-98f7-4926d83803dd.jsonl: `grep "^02:2" progress/pre-deploy-guard-run.log | grep "比べ" | grep -v "違い 0" | cut -c1-200; L=progress/release-1205a-run.log; echo "$(date '+%H:%M') 見た目の見張りを飛ばして`
- 2026-12-09T08:01:54.101Z ffcb718f-2104-4a92-aa2e-9cee00b8ab44.jsonl: `R=C:/Users/kyohei/ExileDesk; echo "$(date +%H:%M) 止まり: 見た目の見張り × 33 / 60 (JS 0・入口 ○)。ブラック指示 (オーナー 12-09「飛ばすよそら」) で dist-web から server/web deploy だけ" >> $R/progr`

### AU-15 止めた後に通した

- 2026-12-04T12:19:26.115Z 文をファイルで 049b9892-2e5b-4021-9801-98f691096410.jsonl: `git -C C:/Users/kyohei/ExileDesk commit -q -F - -- src/views/simulator/tree/tree-whittle-shown.ts src/views/simulator/tree/tree-fixed-values.ts docs/spec/sim-ru`
- 2026-11-16T07:50:26.397Z 文をファイルで 4b70b55c-1a2e-494a-b00e-79ba8f15173a.jsonl: `G="git -C /c/Users/kyohei/ExileDesk"; $G add docs/spec/sim-tree.md docs/spec/engine.md src/services/simulator/tree/tree-junk-tidy.ts && $G commit -q -F - <<'EOF`
- 2026-12-05T08:13:50.866Z 文をファイルで 5527b55b-49e5-4364-96df-814def7458e7.jsonl: `R=C:/Users/kyohei/ExileDesk; git -C $R commit -q -F - -- src/views/simulator/tree/tree-open-core.ts <<'EOF'
chore(sim-map): tree-open-core.ts のコメントの古い番号 S-104e・`
- 2026-12-06T04:35:42.447Z 文をファイルで 58501d25-1a1e-4bfb-ad3c-1b7005b9c050.jsonl: `R=/c/Users/kyohei/ExileDesk; P="scripts/admin/plan.mjs scripts/admin/write.mjs scripts/admin/server.mjs scripts/admin/fake.mjs"; git -C $R commit -q -F "C:/User`
- 2026-12-04T05:29:23.587Z 文をファイルで 587c6f28-e58b-4f27-aa45-72f2adf3aaea.jsonl: `R=C:/Users/kyohei/ExileDesk; git -C $R add package.json docs/spec/README.md docs/spec/shared-ui.md scripts/pre-deploy-guard.mjs && git -C $R commit -q -F C:/Use`
- 2026-12-06T10:50:46.234Z 文をファイルで 81ee1ac4-427b-4259-a9cd-683bb9039162.jsonl: `G="git -C C:/Users/kyohei/ExileDesk"; $G add docs/spec/system.md scripts/admin/release.mjs admin/src/components/console/ReleaseBand.vue && $G commit -q -F C:/Us`
- 2026-12-08T14:33:10.401Z 台本の中 b1bec943-b0b1-4801-a359-eb766bdfac48.jsonl: `cat > progress/release-0.1.891-run.sh <<'E'
#!/bin/bash
cd /c/Users/kyohei/ExileDesk
L=progress/release-0.1.891-run.log
echo "$(date +%H:%M:%S) 1/1 deploy:web 開`
- 2026-12-01T14:32:04.449Z 文をファイルで b545d6de-ee5e-49cc-9117-5af8d51bca1b.jsonl: `git add docs/spec/daily.md src/views/daily/daily-course.ts src/views/daily/DailyPage.vue src/views/daily/DailyRank.vue progress/daily-1201.md && git commit -q -`
- 2026-12-09T14:23:03.108Z 別の index eae55f6b-979d-43b9-a992-b70d101c77c6.jsonl: `R=/c/Users/kyohei/ExileDesk; S=/c/Users/kyohei/AppData/Local/Temp/claude/s/986576670161/scratchpad; export GIT_INDEX_FILE=$S/tmp.idx; git -C $R commit -q -F - <`

## ④ 人の項目の結果 (2 人が足す)

## ⑤ 直しの案 (おすすめ順)

## ⑥ 前回の直しの案のその後

## 人の項目の頼み (AU-02、2 人に同じ文で渡す)

```
監査 2026-12-10-rerun の人の項目。docs/spec/audit.md の AU-20〜22 を読み、この報告の ② ③ の数を見てから始める。読むだけ・直さない。紙は丸ごと読まず Grep で行を拾う (G-54 ⑦)。
AU-20: 下の行を、紙の決まりとコードの動き (地図 docs/spec/rule-map/<紙>.md・sim-map/ で場所を引く) で読み比べ、合う・ずれ・読めない の 3 つで付ける。ずれは「紙の文 / コードの場所と動き」を 1 行で。
  変わった行 (前回から、全部) 0: 無し
  抜き取り (残り 1524 行の 10%、日付で決まる) 165: daily:D-02 daily:D-04b daily:D-14f daily:D-20b daily:D-30 daily:D-37d daily:D-37e6 daily:D-41 daily:D-50 daily:D-56 daily:D-56c daily:D-80e daily:D-70c daily:D-62 shared-ui:U-10c shared-ui:U-12 shared-ui:U-12q shared-ui:U-10e shared-ui:U-16 shared-ui:U-29 shared-ui:U-33 shared-ui:U-47 shared-ui:U-50 shared-ui:U-53d2b shared-ui:U-54 shared-ui:U-80 shared-ui:U-88 emu:M-04 emu:M-06b emu:M-22 emu:M-34 emu:M-41 emu:M-42 emu:M-61 emu:M-72 emu:M-90 system:Y-02 system:Y-33 system:Y-34 system:Y-53 system:Y-70c system:Y-72 system:Y-84 system:Y-93 system:Y-115 system:Y-118 system:Y-100 system:Y-105 release:R-06d release:R-09 release:R-19 release:R-33 engine:E-04 engine:E-15a engine:E-21 engine:E-26a engine:E-27 engine:E-32 engine:E-36 engine:E-61 engine:E-71 engine:E-74 engine:E-85 engine:E-109 engine:E-112 engine:E-96 post:P-04 post:P-25 post:P-42 post:P-74 post:P-78 post:P-105 post:P-98 tutorial:T-01 tutorial:T-04 tutorial:T-10 tutorial:T-20 tutorial:T-30 README:G-07 README:G-22b README:G-23 README:G-35 README:G-42 README:G-52 sim-rules-box:box A2 sim-rules-box:box A5 sim-rules-box:box B11 sim-rules-box:box C1 sim-rules-box:box C7 sim-rules-box:box C8 sim-rules-box:box D3 sim-rules-box:box D5 sim-rules-box:box E6 sim-rules-box:box F9 sim-rules-box:box G7 sim-rules-box:box G14 sim-rules-box:box G15 sim-rules-box:box G17 sim-rules-box:box H1 sim-rules-box:box H4 sim-rules-end:end B8 sim-rules-end:end B10 sim-rules-end:end B11 sim-rules-end:end C1 sim-rules-end:end D2 sim-rules-end:end D13 sim-rules-end:end E3 sim-rules-hand-table:hand-table A9 sim-rules-hand-table:hand-table A15 sim-rules-hand-table:hand-table B3 sim-rules-hand-table:hand-table B8 sim-rules-hand-table:hand-table C1 sim-rules-hand:hand A2 sim-rules-hand:hand A3 sim-rules-hand:hand A6 sim-rules-hand:hand A9e sim-rules-hand:hand B1 sim-rules-hand:hand B2 sim-rules-hand:hand B3 sim-rules-hand:hand D2 sim-rules-hand:hand D7 sim-rules-hand:hand D8 sim-rules-hand:hand D14 sim-rules-hand:hand E9 sim-rules-hand:hand F10 sim-rules-hand:hand G10 sim-rules-hand:hand G11 sim-rules-hand:hand G12 sim-rules-hand:hand H5 sim-rules-layout:layout B9 sim-rules-layout:layout I1 sim-rules-layout:layout I21 sim-rules-layout:layout J3 sim-rules-recipe:recipe A0 sim-rules-recipe:recipe A1 sim-rules-recipe:recipe A3 sim-rules-recipe:recipe A13 sim-rules-recipe:recipe B7 sim-rules-recipe:recipe B8 sim-rules-recipe:recipe C2 sim-rules-recipe:recipe E14 sim-rules-run:run A2 sim-rules-run:run C4 sim-rules-run:run D10 sim-rules-run:run E2 sim-rules-run:run E4 sim-rules-run:run E5 sim-rules-run:run E11 sim-rules-start:start A7 sim-rules-start:start C8 sim-rules-start:start E8 sim-rules-start:start F1 sim-rules-start:start F3 sim-rules-start:start H5 sim-rules-start:start H8 sim-rules-view:view B6 sim-rules-view:view B7 sim-rules-view:view B11 sim-rules-view:view C6 sim-rules-view:view C14 sim-rules-view:view D0 sim-rules-view:view D6 sim-rules-view:view D11b sim-rules-view:view F4 sim-rules-view:view H2
AU-21: 見張りを通る新しい形を 10 個以上考え、フックに偽の入力を流して試す (コマンドは打たない)。通った物は scripts/bypass-cases.json の形 (id・group・kind・input・want「既知の穴」・note) で書き出す。
AU-22: docs/ARCHITECTURE.md・CLAUDE.md の表・docs/org/owners.txt が今のファイルの置き場と合うか。合わない所を 1 行ずつ。
結果は確かめ方の札 (〔回した〕〔dry〕〔git〕〔記録〕〔理屈〕) を付けて、この報告の ④ に足す形で返す。
```
