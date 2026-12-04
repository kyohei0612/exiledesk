<!-- node scripts/rule-map.mjs --paper release --prefix R --write で作る。手で書き換えない。正は紙 (release.md) とコードのコメントの印 -->
# 地図 — release.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`R-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 26 (印 15・口 11・表 0)。印のある行 12・**紙だけ (印なのにコードの印が無い) 4**・**コードだけ (紙に無い行の名前) 17 か所 9 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| R-01 | 口 | — |
| R-02 | 印 | — |
| R-03 | 印 | scripts/check-release-tidy.mjs:(頭) |
| R-04 | 口 | — |
| R-05 | 口 | — |
| R-06 | 印 | — |
| R-06b | 印 | scripts/tree-open-speed.config.ts:(頭)・scripts/tree-open-speed.mjs:(頭)・scripts/tree-open-speed.probe.ts:(頭)・scripts/tree-open-speed.probe.ts:handMs・scripts/tree-open-speed.probe.ts:tw ほか 3 |
| R-06c | 印 | scripts/tree-drift-guard.mjs:(頭)・scripts/tree-drift-guard.mjs:GROUPS・scripts/tree-drift-guard.probe.ts:(頭)・scripts/tree-reopen-guard.config.ts:(頭)・scripts/tree-reopen-guard.mjs:(頭) ほか 6 |
| R-06d | 印 | scripts/tree-drift-guard.config.ts:(頭)・scripts/tree-drift-guard.mjs:(頭)・scripts/tree-drift-guard.probe.ts:(頭) |
| R-07 | 印 | scripts/check-release-tidy.mjs:missing |
| R-08 | 口 | — |
| R-08b | 口 | — |
| R-09 | 口 | — |
| R-10 | 印 | scripts/sim-rule-map.mjs:(頭)・scripts/sim-rule-map.mjs:mapCheck |
| R-11 | 印 | scripts/check-sim-rules.mjs:(頭)・scripts/sim-rule-map.mjs:(頭)・scripts/sim-rule-map.mjs:mapCheck |
| R-12 | 印 | scripts/check-sim-rows.mjs:(頭)・scripts/check-sim-rows.mjs:longRows・scripts/check-sim-rows.mjs:long・scripts/check-spec-tidy.mjs:msg |
| R-13 | 口 | scripts/check-sim-rows.mjs:(頭)・scripts/check-sim-rows.mjs:boxJs・scripts/sim-box-table.mjs:sectionsCheck |
| R-14 | 印 | scripts/preview-prod.mjs:child |
| R-18 | 口 | — |
| R-19 | 口 | — |
| R-20 | 印 | scripts/deploy-signal.mjs:(頭)・server/live/src/feedback.ts:REPLY_DAYS |
| R-30 | 印 | src/services/simulator/tree/tree-box-shape.ts:(頭) |
| R-31 | 口 | — |
| R-32 | 印 | — |
| R-33 | 印 | — |
| R-34 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

R-02・R-06・R-32・R-33

## コードだけ (紙に無い行の名前)

- R-8 — scripts/check-sim-rows.mjs:2 ((頭))
- R-9 — scripts/check-sim-rows.mjs:3 ((頭))
- R-8 — scripts/check-sim-rows.mjs:58 (have)
- R-9 — scripts/check-sim-rows.mjs:72 (basePath)
- R-1 — scripts/check-sim-rules.mjs:2 ((頭))
- R-2 — scripts/check-sim-rules.mjs:3 ((頭))
- R-3 — scripts/check-sim-rules.mjs:4 ((頭))
- R-4 — scripts/check-sim-rules.mjs:5 ((頭))
- R-5 — scripts/check-sim-rules.mjs:6 ((頭))
- R-6 — scripts/check-sim-rules.mjs:7 ((頭))
- R-7 — scripts/check-sim-rules.mjs:8 ((頭))
- R-5 — scripts/check-sim-rules.mjs:100 (banned)
- R-6 — scripts/check-sim-rules.mjs:107 (idx)
- R-7 — scripts/check-sim-rules.mjs:119 (findAll)
- R-8 — scripts/check-spec-tidy.mjs:307 (msg)
- R-7 — scripts/sim-dict-count.mjs:4 ((頭))
- R-8 — scripts/sim-row-table.mjs:3 ((頭))
