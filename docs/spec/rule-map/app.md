<!-- node scripts/rule-map.mjs --paper app --prefix A --write で作る。手で書き換えない。正は紙 (app.md) とコードのコメントの印 -->
# 地図 — app.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`A-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 42 (印 40・口 2・表 0)。印のある行 41・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 2 か所 1 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| A-01 | 印 | src-tauri/src/lib.rs:<rust>・src-tauri/src/startup.rs:<rust>・src/App.vue:(頭)・src/components/LeftSidebar.vue:(頭)・src/composables/useKeyboardShortcuts.ts:NAV_BY_DIGIT |
| A-02 | 印 | src-tauri/src/lib.rs:<rust>・src-tauri/src/settings.rs:<rust>・src/components/useAppUpdater.ts:(頭)・src/components/useAppUpdater.ts:PERIODIC_CHECK_MS・src/components/useAppUpdater.ts:dismiss |
| A-03 | 印 | src/App.vue:useKeyboardShortcuts・src/components/AssetPackToast.vue:<template> |
| A-04 | 印 | src-tauri/src/app_log.rs:<rust> |
| A-05 | 印 | src/App.vue:useKeyboardShortcuts・src/components/LeftSidebar.vue:appVersion・tests/app-changelog-off.test.ts:(頭) |
| A-10 | 印 | src/main.ts:(頭)・src/services/market/ninja-table.ts:ninjaMarket・src/services/trade2/exchange.ts:fetchBuy・src/views/CurrencyRanking.vue:<template>・src/views/currency/currency-ranking-cache.ts:CACHE_VERSION ほか 5 |
| A-11 | 印 | src/views/CurrencyRanking.vue:hideTip・src/views/CurrencyRanking.vue:<template>・src/views/currency/currency-ranking-cache.ts:(頭)・src/views/currency/ninja-economy.ts:(頭)・src/views/currency/ninja-economy.ts:NINJA_TTL_MS ほか 3 |
| A-12 | 印 | src/views/CurrencyRanking.vue:<template>・src/views/currency/useCurrencyRanking.ts:(頭)・src/views/currency/useCurrencyRanking.ts:seq・src/views/unique/UniqueTab.vue:load |
| A-13 | 印 | src/api/poe2scout/rank.ts:RankedItem・src/components/currency/RankingTable.vue:cells・src/components/currency/RankingTable.vue:bp・src/components/currency/RankingTable.vue:<template>・src/views/currency/ninja-economy.ts:(頭) ほか 1 |
| A-14 | 印 | src/components/currency/RankingTable.vue:unitOf・src/components/currency/RankingTable.vue:<template>・src/components/currency/RateHeader.vue:<template>・src/views/currency/currency-ranking-cache.ts:(頭)・src/views/currency/useCurrencyRanking.ts:rates |
| A-15 | 印 | src/components/currency/RankingTable.vue:<template>・src/views/currency/currency-ranking-cache.ts:(頭) |
| A-16 | 印 | src/services/market/ninja-table.ts:NinjaEconomy・src/views/CurrencyRanking.vue:errorJa・src/views/CurrencyRanking.vue:<template> |
| A-17 | 印 | src/api/poe2scout/history.ts:ItemTrend・src/components/currency/RankingTable.vue:props・src/views/currency/PriceDetail.vue:props・src/views/currency/ninja-economy.ts:(頭)・src/views/currency/price-history.ts:(頭) ほか 3 |
| A-17b | 印 | server/live/src/market/uniques.ts:(頭)・src/components/currency/RankingTable.vue:props・src/components/currency/RankingTable.vue:<template>・src/views/CurrencyRanking.vue:selected・src/views/CurrencyRanking.vue:<template> ほか 7 |
| A-17c | 印 | scripts/check-app-unique.mjs:(頭)・src/components/currency/CategorySidebar.vue:props・src/components/currency/CategorySidebar.vue:<template>・src/components/currency/RankingTable.vue:emit・src/components/currency/RankingTable.vue:onStar ほか 10 |
| A-18 | 印 | src/api/poe2scout/rank.ts:RankedItem・src/components/currency/CategorySidebar.vue:<template>・src/i18n/categories-ja.ts:jaCategory・src/services/market/ninja-table.ts:NinjaRow・src/views/currency/currency-ranking-cache.ts:(頭) ほか 8 |
| A-19 | 印 | src/components/currency/CategorySidebar.vue:<template>・src/components/currency/RankingTable.vue:JA・src/components/currency/RankingTable.vue:<template>・src/views/CurrencyRanking.vue:props・src/views/CurrencyRanking.vue:<template> ほか 7 |
| A-19b | 印 | scripts/check-app-unique.mjs:(頭)・scripts/commit-index.cjs:PROTECTED・server/live/src/index.ts:(頭)・server/live/src/index.ts:one・server/live/src/index.ts:scheduled ほか 20 |
| A-20 | 印 | src-tauri/src/trade_history.rs:<rust> |
| A-21 | 印 | src-tauri/src/trade_history.rs:<rust>・src/services/trade-history.ts:(頭)・src/state/poe-session.ts:(頭) |
| A-22 | 印 | src/services/trade-history/store.ts:Game・src/views/trade-history/use-trade-session.ts:(頭)・src/views/trade-history/use-trade-session.ts:maybeAutoFetch |
| A-23 | 印 | src/services/trade-history.ts:leaguesCache・src/views/TradeHistory.vue:<template>・src/views/trade-history/use-trade-session.ts:(頭)・src/views/trade-history/use-trade-session.ts:loadLeagues・src/views/trade-history/use-trade-session.ts:market |
| A-24 | 印 | src/services/trade-history/currency-name.ts:(頭)・src/views/TradeHistory.vue:<template>・src/views/trade-history/EntryTable.vue:priceAmount・src/views/trade-history/EntryTable.vue:jaName・src/views/trade-history/EntryTable.vue:shownName ほか 1 |
| A-25 | 印 | src/services/trade-history.ts:(頭)・src/services/trade-history/store.ts:Game |
| A-30 | 印 | src/web/release-flags.ts:RELEASED・src/web/vaal/VaalAppPage.vue:<template>・src/web/vaal/VaalWebPage.vue:<template>・src/web/vaal/use-vaal-web.ts:(頭) |
| A-31 | 印 | scripts/check-gem-math.mjs:r・scripts/check-gem-math.mjs:byId・scripts/check-gem-math.mjs:most・src/views/gem-corrupt/gem-sources.ts:(頭)・src/views/gem-corrupt/ledger-stage.ts:ledgerCounts ほか 19 |
| A-31s | 印 | scripts/check-gem-fav.mjs:DIMS・scripts/check-gem-math-reset.mjs:q2・src/styles/vaal-web.css:<style>・src/views/gem-corrupt/gem-list.ts:SOCKET_PLANS・src/views/gem-corrupt/gem-sockets.ts:(頭) ほか 26 |
| A-31b | 印 | scripts/check-gem-math.mjs:byId・src/styles/vaal-web.css:<style>・src/views/gem-corrupt/buy23-line.ts:(頭)・src/views/gem-corrupt/useGemCorrupt.ts:buy23・src/web/vaal/StepPrices.vue:b23 |
| A-32 | 印 | scripts/check-gem-math.mjs:P5・scripts/check-gem-math.mjs:byId・src/views/gem-corrupt/buy23-line.ts:(頭)・src/views/gem-corrupt/model-probs.ts:qualityTopShare・src/views/gem-corrupt/model-probs.ts:crystalHitLevel ほか 4 |
| A-33 | 印 | scripts/check-gem-math.mjs:byId・server/live/src/market/ninja.ts:(頭)・server/live/src/market/ninja.ts:PAY_IDS・server/live/src/market/ninja.ts:NinjaRow・server/live/src/market/ninja.ts:payRows ほか 43 |
| A-34 | 印 | src/styles/vaal-web.css:<style>・src/views/gem-corrupt/buy23-line.ts:buy23Line・src/views/gem-corrupt/gem-sources.ts:(頭)・src/views/gem-corrupt/gem-sources.ts:GemSaleApi・src/views/gem-corrupt/model-counts.ts:outcomeCounts ほか 32 |
| A-35 | 印 | scripts/check-gem-math-reset.mjs:run・scripts/check-gem-math.mjs:byId・scripts/check-vaal-look.mjs:led0・src/components/CountInput.vue:expected・src/components/CountInput.vue:<template> ほか 41 |
| A-36 | 印 | scripts/check-gem-fav.mjs:(頭)・scripts/check-gem-math.mjs:byId・src/views/gem-corrupt/gem-sockets.ts:(頭)・src/views/gem-corrupt/model-routes.ts:routeLabel・src/views/gem-corrupt/open-shape.ts:(頭) ほか 18 |
| A-37 | 印 | scripts/check-gem-math.mjs:byId・src/styles/vaal-web.css:<style>・src/views/gem-corrupt/quick-best.ts:FavSaleOf・src/views/gem-corrupt/use-gem-sale-app.ts:(頭)・src/web/vaal/AppSaleHead.vue:<template> ほか 6 |
| A-40 | 印 | scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-cargo-test.mjs:(頭)・src-tauri/src/lib.rs:<rust>・src-tauri/src/trade2/gate.rs:<rust>・src-tauri/src/trade2/pace.rs:<rust> ほか 6 |
| A-41 | 印 | src/components/WatchToggleButton.vue:<template>・src/state/watch-replace.ts:(頭)・src/state/watch-settings-defaults.ts:WatchSettings・src/state/watch-settings.ts:(頭)・src/state/watch-settings.ts:dropWatchGem ほか 11 |
| A-42 | 印 | src-tauri/src/market_flow/sweep.rs:<rust>・src/App.vue:useKeyboardShortcuts・src/state/gem-watch-auto.ts:(頭)・src/state/watch-settings-defaults.ts:CYCLE_HOUR_OPTIONS・src/views/GemWatch.vue:nowMs ほか 1 |
| A-43 | 印 | src-tauri/src/market_flow/seed.rs:<rust>・src/App.vue:useKeyboardShortcuts・src/state/gem-watch-auto.ts:(頭)・src/state/gem-watch-auto.ts:currentLeague・src/state/gem-watch-auto.ts:rebuildIfQueryChanged |
| A-44 | 印 | src-tauri/src/market_flow/seed.rs:<rust>・src-tauri/src/startup.rs:<rust>・src/App.vue:useKeyboardShortcuts・src/services/flow-seed.ts:(頭) |
| A-45 | 印 | src/views/GemWatch.vue:<template> |
| A-50 | 口 | src-tauri/src/settings.rs:<rust>・src/views/Settings.vue:(頭)・src/views/useAppSettings.ts:(頭) |
| A-90 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 26

A-01・A-02・A-03・A-04・A-11・A-12・A-13・A-14・A-15・A-16・A-17・A-20・A-21・A-22・A-23・A-24・A-25・A-30・A-34・A-41・A-42・A-43・A-44・A-45・A-50・A-90

## コードだけ (紙に無い行の名前)

- A-4 — src/services/craft-stage/defence.ts:9 ((頭))
- A-4 — src/views/tutorial/VideoEvasion.vue:6 (<template>)
