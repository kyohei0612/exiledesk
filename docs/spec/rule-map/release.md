<!-- node scripts/rule-map.mjs --paper release --prefix R --write で作る。手で書き換えない。正は紙 (release.md) とコードのコメントの印 -->
# 地図 — release.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`R-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 27 (印 15・口 12・表 0)。印のある行 17・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| R-01 | 口 | — |
| R-02 | 印 | src/web/release-flags.ts:RELEASED |
| R-03 | 印 | scripts/check-release-tidy.mjs:(頭) |
| R-04 | 口 | — |
| R-05 | 口 | — |
| R-06 | 印 | scripts/bump-version.mjs:(頭)・scripts/pre-deploy-guard.mjs:(頭) |
| R-06b | 印 | scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:run・scripts/tree-open-speed.config.ts:(頭)・scripts/tree-open-speed.mjs:(頭)・scripts/tree-open-speed.probe.ts:(頭) ほか 5 |
| R-06c | 印 | scripts/recipe-guards.mjs:(頭)・scripts/tree-drift-guard.mjs:(頭)・scripts/tree-drift-guard.mjs:GROUPS・scripts/tree-drift-guard.probe.ts:(頭)・scripts/tree-reopen-guard.config.ts:(頭) ほか 7 |
| R-06d | 印 | scripts/pre-deploy-guard.mjs:common・scripts/pre-deploy-table.mjs:COMPARES・scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:run・scripts/tree-drift-guard.config.ts:(頭) ほか 2 |
| R-06e | 印 | scripts/pre-deploy-scope.mjs:(頭)・scripts/recipe-guards.mjs:(頭)・scripts/visual-guard-scope.mjs:(頭) |
| R-07 | 印 | scripts/check-release-tidy.mjs:missing |
| R-08 | 口 | — |
| R-08b | 口 | scripts/reply-put.mjs:(頭) |
| R-09 | 口 | scripts/pre-deploy-guard.mjs:entryCheck・scripts/pre-deploy-guard.mjs:ent |
| R-10 | 口 | — |
| R-11 | 印 | scripts/build-changelog.mjs:out |
| R-12 | 印 | scripts/build-changelog.mjs:POPUP |
| R-13 | 口 | — |
| R-14 | 印 | scripts/preview-prod.mjs:child |
| R-18 | 口 | — |
| R-19 | 口 | — |
| R-20 | 印 | scripts/admin/server.mjs:(頭)・scripts/admin/source.mjs:REPLY_TTL・scripts/admin/source.mjs:reply・scripts/admin/write.mjs:(頭)・scripts/admin/write.mjs:STEPS ほか 3 |
| R-30 | 印 | src/services/simulator/tree/tree-box-shape.ts:(頭) |
| R-31 | 口 | — |
| R-32 | 印 | src/services/simulator/tree/tree-sample-shape.ts:shapeSampleWithNote |
| R-33 | 印 | scripts/check-ja-terms.mjs:pk |
| R-34 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## コードだけ (紙に無い行の名前)

- 無し
