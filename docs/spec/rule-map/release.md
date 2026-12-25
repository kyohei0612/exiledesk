<!-- node scripts/rule-map.mjs --paper release --prefix R --write で作る。手で書き換えない。正は紙 (release.md) とコードのコメントの印 -->
# 地図 — release.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`R-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 32 (印 20・口 12・表 0)。印のある行 24・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| R-01 | 口 | — |
| R-02 | 印 | src/web/release-flags.ts:RELEASED |
| R-03 | 印 | scripts/admin/release-log.mjs:(頭)・scripts/admin/release.mjs:judge・scripts/admin/release.mjs:releaseState・scripts/admin/req-shipped.mjs:(頭)・scripts/check-release-tidy.mjs:(頭) ほか 1 |
| R-04 | 口 | — |
| R-05 | 口 | — |
| R-06 | 印 | scripts/admin/release-steps.mjs:(頭)・scripts/admin/release-steps.mjs:tscCmd・scripts/admin/release-steps.mjs:own・scripts/admin/release.mjs:releaseState・scripts/bump-version.mjs:(頭) ほか 1 |
| R-06b | 印 | scripts/admin/release-steps.mjs:stageItems・scripts/admin/release-steps.mjs:own・scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:run・scripts/tree-checks.mjs:(頭) ほか 8 |
| R-06c | 印 | scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:PICK・scripts/recipe-guards.mjs:ONE・scripts/recipe-pick.mjs:(頭)・scripts/tree-checks.mjs:(頭) ほか 12 |
| R-06d | 印 | scripts/pre-deploy-guard.mjs:common・scripts/pre-deploy-table.mjs:COMPARES・scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:PICK・scripts/recipe-guards.mjs:ONE ほか 8 |
| R-06e | 印 | scripts/admin/release-steps.mjs:stageItems・scripts/pre-deploy-scope.mjs:(頭)・scripts/recipe-guards.mjs:(頭)・scripts/recipe-guards.mjs:PICK・scripts/recipe-guards.mjs:ONE ほか 6 |
| R-07 | 印 | scripts/check-release-tidy.mjs:missing |
| R-08 | 口 | scripts/admin/release-steps.mjs:(頭) |
| R-08b | 口 | scripts/deploy-signal.mjs:(頭)・scripts/deploy-signal.mjs:liveDir・scripts/reply-put.mjs:(頭) |
| R-09 | 口 | scripts/admin/release-log.mjs:(頭)・scripts/admin/release-pre.mjs:NOT・scripts/admin/release.mjs:(頭)・scripts/admin/release.mjs:releaseState・scripts/pre-deploy-guard.mjs:entryCheck ほか 1 |
| R-10 | 口 | scripts/admin/release-steps.mjs:(頭)・scripts/admin/release-steps.mjs:paperRow・scripts/admin/release.mjs:judge |
| R-11 | 印 | scripts/build-changelog.mjs:out |
| R-12 | 印 | scripts/build-changelog.mjs:POPUP |
| R-13 | 口 | — |
| R-14 | 印 | scripts/preview-prod.mjs:child |
| R-18 | 口 | — |
| R-19 | 口 | — |
| R-20 | 印 | scripts/admin/reply-bg.mjs:(頭)・scripts/admin/server.mjs:(頭)・scripts/admin/server.mjs:get・scripts/admin/source.mjs:REPLY_TTL・scripts/admin/source.mjs:reply ほか 9 |
| R-40 | 印 | scripts/bump-version.mjs:(頭)・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-app-release.mjs:(頭)・scripts/check-app-release.mjs:lock・src/components/LeftSidebar.vue:appVersion |
| R-41 | 印 | scripts/check-app-release.mjs:(頭)・scripts/check-app-release.mjs:up |
| R-42 | 印 | scripts/asset-packs.mjs:(頭)・scripts/check-app-release.mjs:(頭)・scripts/check-app-release.mjs:packs |
| R-43 | 印 | scripts/app-latest-json.mjs:(頭)・scripts/check-app-release.mjs:(頭)・scripts/check-app-release.mjs:m |
| R-44 | 印 | scripts/app-latest-json.mjs:(頭)・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-app-release.mjs:(頭)・scripts/check-app-release.mjs:ep |
| R-30 | 印 | src/services/simulator/tree/tree-box-shape.ts:(頭) |
| R-31 | 口 | — |
| R-32 | 印 | src/services/simulator/tree/tree-sample-shape.ts:shapeSampleWithNote |
| R-33 | 印 | scripts/check-ja-terms.mjs:pk |
| R-34 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 18

R-01・R-02・R-04・R-05・R-08・R-08b・R-09・R-10・R-11・R-12・R-13・R-14・R-18・R-19・R-30・R-31・R-32・R-34

## コードだけ (紙に無い行の名前)

- 無し
