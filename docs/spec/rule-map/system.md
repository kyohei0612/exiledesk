<!-- node scripts/rule-map.mjs --paper system --prefix Y --write で作る。手で書き換えない。正は紙 (system.md) とコードのコメントの印 -->
# 地図 — system.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`Y-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 99 (印 79・口 20・表 0)。印のある行 87・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| Y-01 | 口 | server/web/recipe-card.js:(頭) |
| Y-02 | 印 | server/live/src/types.ts:Env |
| Y-03 | 口 | — |
| Y-04 | 印 | scripts/owner-of.mjs:(頭) |
| Y-10 | 印 | src/web/page.ts:(頭) |
| Y-11 | 口 | — |
| Y-12 | 印 | src/web/WebApp.vue:<template>・src/web/page.ts:(頭) |
| Y-13 | 印 | src/web/page.ts:stop・src/web/vaal-page.ts:tabScreenOf |
| Y-14 | 印 | src/web/release-flags.ts:RELEASED |
| Y-15 | 印 | scripts/build-seo-pages.mjs:(頭) |
| Y-16 | 印 | server/web/recipe-share.js:to |
| Y-17 | 口 | — |
| Y-20 | 印 | src/web/WebApp.vue:(頭) |
| Y-21 | 印 | src/utils/ads.ts:(頭) |
| Y-22 | 印 | scripts/build-seo-pages.mjs:ADS_ON_AUTO_PAGES |
| Y-22b | 口 | — |
| Y-23 | 印 | src/web/WebApp.vue:(頭) |
| Y-24 | 印 | scripts/build-blog-pages.mjs:withMidAd |
| Y-25 | 口 | — |
| Y-26 | 印 | scripts/build-blog-pages.mjs:page・src/utils/ads.ts:ADS_LIVE |
| Y-27 | 印 | scripts/build-cosmetics-pages.mjs:ROOT・src/components/for-share/ModeTabs.vue:EXTRA・src/web/WebApp.vue:textPage |
| Y-30 | 印 | server/web/move-gate.js:(頭) |
| Y-31 | 印 | scripts/check-www-redirect.mjs:(頭) |
| Y-32 | 印 | server/web/limits.js:WEB_LIMITS・server/web/og-card.js:SPAM_CODE・server/web/og-card.js:now・server/web/recipe-share.js:ID |
| Y-32b | 印 | src/views/daily/daily-share.ts:SHARE_TAGS_JA |
| Y-33 | 印 | scripts/keep-prev-assets.mjs:(頭) |
| Y-34 | 印 | src/web/pwa.ts:(頭) |
| Y-35 | 印 | server/web/limits.js:WEB_LIMITS・server/web/og-card.js:OWN_ORB・server/web/recipe-card.js:(頭)・server/web/recipe-card.js:MAX_MODS・server/web/recipe-card.js:o ほか 4 |
| Y-35b | 印 | server/web/limits.js:WEB_LIMITS・server/web/recipe-share.js:ID |
| Y-40 | 印 | scripts/poe2db-daily.mjs:checkMarket・server/live/src/index.ts:one |
| Y-41 | 印 | scripts/build-market-fallback.mjs:(頭)・scripts/dev-ranking-fallback.mjs:(頭)・src/services/market/ranking.ts:(頭) |
| Y-42 | 印 | server/live/src/discord.ts:pullDiscordNow・server/live/src/index.ts:scheduled・server/live/src/market/history.ts:(頭)・server/live/src/market/uniques.ts:(頭)・src/state/market-store.ts:MarketLoader |
| Y-43 | 印 | server/live/src/feedback-images.ts:MAX_IMAGES・server/live/src/feedback.ts:MAX_TEXT・server/live/src/feedback.ts:MAX_CONTEXT・server/live/src/feedback.ts:REPLY_DAYS・server/live/src/gates.ts:Num |
| Y-43b | 印 | server/live/src/feedback.ts:MAX_TEXT・server/live/src/feedback.ts:Limited・server/live/src/feedback.ts:TREE_STOP_BURST・server/live/src/gates.ts:Num・server/live/src/index.ts:limited ほか 5 |
| Y-43c | 印 | scripts/admin/fake.mjs:seedFeedback・scripts/admin/read.mjs:WATCH_MIN・server/live/src/feedback.ts:ID_KEY |
| Y-44 | 印 | server/live/src/gates.ts:Num・server/live/src/monitor.ts:ALERT_TTL |
| Y-44b | 印 | server/live/src/index.ts:VISITORS_KEY・server/live/src/index.ts:VISITORS_WATCH_KEY・server/live/src/logs.ts:visitsByHour・server/live/src/visit-watch.ts:(頭)・tests/visit-watch.test.ts:(頭) |
| Y-45 | 印 | scripts/daily-roll.mjs:(頭)・scripts/poe2db-daily.mjs:(頭)・scripts/poe2db-daily.mjs:dailyLine・server/live/src/ai-review.ts:(頭) |
| Y-45b | 印 | scripts/post-ai-review.mjs:LIMIT・scripts/report-inflow.mjs:(頭) |
| Y-46 | 印 | scripts/admin/discord-req.mjs:(頭)・server/live/src/discord.ts:(頭)・server/live/src/discord.ts:DISCORD_CRON・server/live/src/discord.ts:MAX_CALLS・server/live/src/gates.ts:Num ほか 2 |
| Y-46b | 印 | scripts/admin/discord-req.mjs:(頭)・scripts/admin/discord-req.mjs:discordPull・scripts/admin/fake.mjs:sf・scripts/admin/read.mjs:(頭)・scripts/admin/read.mjs:prev ほか 7 |
| Y-47 | 口 | — |
| Y-50 | 口 | — |
| Y-51 | 印 | scripts/poe2db-daily.mjs:checkMarket・server/live/src/index.ts:(頭)・server/live/src/index.ts:one・server/live/src/index.ts:scheduled・server/live/src/market.ts:(頭) |
| Y-52 | 口 | scripts/check-poe2db-daily.mjs:(頭)・scripts/check-poe2db-daily.mjs:urls・scripts/daily-fetch-home.mjs:fetched・scripts/dev-ranking-fallback.mjs:(頭)・scripts/poe2db-daily.mjs:(頭) ほか 1 |
| Y-42b | 口 | scripts/check-app-unique.mjs:(頭)・scripts/check-poe2db-daily.mjs:(頭)・scripts/poe2db-daily.mjs:(頭)・server/live/src/market/uniques.ts:(頭)・src/utils/home-app-trade.ts:(頭) ほか 3 |
| Y-53 | 印 | scripts/_d1-shim.mjs:(頭)・scripts/_daily-roll-entry.ts:roll・scripts/_marks.mjs:(頭)・scripts/daily-fetch-home.mjs:(頭)・scripts/daily-roll.mjs:(頭) ほか 5 |
| Y-53b | 印 | scripts/check-all.mjs:NOTICE・scripts/check-poe2db-daily.mjs:(頭)・scripts/check-poe2db-daily.mjs:bad・scripts/check-poe2db-daily.mjs:urls・scripts/check-poe2db-daily.mjs:outside ほか 1 |
| Y-53c | 印 | scripts/check-all.mjs:NOTICE・scripts/check-poe2db-daily.mjs:(頭)・scripts/check-poe2db-daily.mjs:skill |
| Y-60 | 印 | server/live/src/gates.ts:Num・server/live/src/logs.ts:MAX_BODY・src/views/daily/paste-log.ts:logPaste |
| Y-60b | 印 | src/views/simulator/tree/tree-odd-log.ts:(頭)・src/views/simulator/tree/tree-stop-log.ts:(頭) |
| Y-61 | 印 | server/live/src/events.ts:MAX_EVENTS・server/live/src/gates.ts:Num・server/live/src/index.ts:VISITORS_KEY・server/live/src/logs.ts:visitsBetween |
| Y-62 | 印 | scripts/admin/comments.mjs:(頭)・scripts/admin/log.mjs:(頭)・scripts/admin/read.mjs:(頭)・scripts/admin/read.mjs:prev・scripts/admin/read.mjs:boxList ほか 6 |
| Y-63 | 印 | server/live/src/forget.ts:MAX・server/live/src/gates.ts:Num・src/views/daily/daily-api.ts:livePost・src/views/daily/daily-api.ts:viewPost・src/views/daily/paste-log.ts:logPaste ほか 1 |
| Y-64 | 印 | scripts/vite-dev-log.mjs:DIR・scripts/vite-dev-log.mjs:configureServer・server/live/src/index.ts:handle・src/views/daily/paste-log.ts:(頭)・src/views/daily/paste-log.ts:logPaste ほか 2 |
| Y-65 | 印 | src/state/tutorial/craft-lesson.ts:retryStep・src/state/tutorial/craft-topic.ts:topicNext・src/web/ui-tally.ts:(頭) |
| Y-66 | 印 | scripts/pull-server-notes.mjs:(頭)・scripts/pull-server-notes.mjs:days・server/live/src/gates.ts:Num・server/live/src/logs-prune.ts:(頭)・server/live/src/logs-prune.ts:LOGS_LIMIT_BYTES |
| Y-67 | 印 | scripts/check-ui-names.mjs:(頭)・src/components/currency/CategorySidebar.vue:catKey・src/views/simulator/tutorial/use-sim-tutorial.ts:tutTick・src/views/skins/SkinCard.vue:<template>・src/web/track.ts:ut ほか 1 |
| Y-70 | 口 | — |
| Y-70b | 印 | scripts/vite-recipe-short.mjs:(頭)・src/views/simulator/recipe-share.ts:SHORT_HOST・src/views/simulator/recipe-share.ts:treeShortUrl・src/views/simulator/recipe-share.ts:shortUrl・src/views/simulator/recipe-share.ts:shortIdOf ほか 2 |
| Y-70c | 印 | scripts/rule-map.mjs:codeFiles・vite.web.config.ts:OUT |
| Y-71 | 印 | scripts/daily-roll.mjs:(頭)・scripts/dev-daily-api.mjs:(頭)・scripts/dev-daily-api.mjs:todayFromProd・scripts/dev-post-servers.mjs:(頭)・scripts/preview-prod.mjs:(頭) |
| Y-72 | 印 | src/utils/ads.ts:AD_FRAMES |
| Y-73 | 口 | scripts/_blog-ugc-mine.js:(頭)・server/live/src/post/views.ts:(頭)・src/views/post/post-draft.ts:(頭) |
| Y-74 | 口 | — |
| Y-75 | 口 | — |
| Y-76 | 口 | scripts/admin/read.mjs:feedbackList・server/live/src/ninja/job.ts:(頭)・server/web/recipe-share.js:FULL_MAX |
| Y-80 | 印 | src/i18n/lang.ts:(頭) |
| Y-81 | 印 | scripts/build-seo-pages.mjs:(頭) |
| Y-82 | 印 | scripts/build-seo-pages.mjs:(頭) |
| Y-83 | 印 | scripts/build-seo-pages.mjs:(頭)・scripts/check-robots.mjs:(頭)・scripts/check-robots.mjs:BLOCKED |
| Y-84 | 印 | scripts/build-seo-pages.mjs:(頭)・scripts/build-seo-pages.mjs:MAKE_BASES・scripts/build-seo-pages.mjs:REMOVED_SITEMAP・server/live/src/daily/past.ts:PAST_PAGE・server/live/src/daily/routes.ts:cache ほか 1 |
| Y-90 | 印 | scripts/_d1-shim.mjs:(頭)・scripts/admin/discord-req.mjs:(頭)・scripts/admin/discord-req.mjs:discordPull・scripts/daily-fetch-home.mjs:(頭)・scripts/daily-reset-one.mjs:(頭) ほか 2 |
| Y-91 | 口 | scripts/blog-post-review.mjs:(頭) |
| Y-92 | 口 | — |
| Y-93 | 印 | server/live/scripts/gates-table.mjs:(頭)・server/live/src/daily/roll.ts:(頭)・server/live/src/gates.ts:Num・server/live/src/gates.ts:Access・server/live/src/ninja/job.ts:fetchItemsJson |
| Y-94 | 印 | server/live/src/daily/nick.ts:NICK_PER_HOUR・server/live/src/daily/routes.ts:dailyRoute・server/live/src/gates.ts:Num・server/live/src/gates.ts:Route・server/web/limits.js:WEB_LIMITS ほか 1 |
| Y-94b | 印 | server/live/src/gates.ts:ROUTES |
| Y-95 | 口 | — |
| Y-96 | 印 | scripts/_d1-shim.mjs:wrangler・scripts/_marks.mjs:(頭)・scripts/_marks.mjs:MARK_TTL_MS・scripts/_marks.mjs:d1Routine・scripts/_marks.mjs:d1WriteGate ほか 9 |
| Y-110 | 口 | scripts/admin/fake.mjs:(頭)・scripts/admin/fingerprint.mjs:(頭)・scripts/admin/launch.mjs:(頭)・scripts/admin/server.mjs:(頭)・scripts/admin/server.mjs:restartWhenFree ほか 1 |
| Y-111 | 印 | scripts/admin/fake.mjs:arrive・scripts/admin/queue.mjs:(頭)・scripts/admin/read.mjs:(頭)・scripts/admin/read.mjs:WATCH_MIN・scripts/admin/reply-bg.mjs:(頭) ほか 9 |
| Y-112 | 印 | scripts/admin/comments.mjs:(頭)・scripts/admin/comments.mjs:UNDO_COMMENT・scripts/admin/fake.mjs:arrive・scripts/admin/log.mjs:(頭)・scripts/admin/queue.mjs:(頭) ほか 8 |
| Y-113 | 印 | scripts/_daily-tune.mjs:(頭)・scripts/_marks.mjs:ADMIN_KINDS・scripts/_marks.mjs:SIGNAL_KINDS・scripts/_marks.mjs:why・scripts/admin/comments.mjs:(頭) ほか 19 |
| Y-114 | 口 | scripts/_marks.mjs:ADMIN_KINDS・scripts/admin/server.mjs:(頭) |
| Y-115 | 印 | scripts/admin/server.mjs:get |
| Y-116 | 印 | scripts/admin/fake.mjs:arrive・scripts/admin/server.mjs:post・scripts/admin/source.mjs:realSource・scripts/admin/switch.mjs:(頭)・scripts/admin/switch.mjs:WEB_TABS ほか 21 |
| Y-117 | 印 | scripts/admin/release-copy.mjs:(頭)・scripts/admin/release-format.mjs:VER_RE・scripts/admin/release-log.mjs:(頭)・scripts/admin/release-pct.mjs:OK・scripts/admin/release-pre.mjs:NOT ほか 4 |
| Y-118 | 印 | scripts/admin/announce.mjs:(頭)・scripts/admin/fake.mjs:arrive・scripts/admin/server.mjs:post・scripts/admin/source.mjs:realSource・scripts/admin/write.mjs:tag ほか 8 |
| Y-119 | 印 | scripts/admin/log.mjs:(頭)・scripts/admin/log.mjs:logResolve・scripts/admin/log.mjs:byId・scripts/admin/server.mjs:post |
| Y-120 | 印 | scripts/admin/discord-req.mjs:(頭)・scripts/admin/read.mjs:readHolds・scripts/admin/req-shipped.mjs:(頭)・scripts/admin/req-state.mjs:(頭)・scripts/admin/server.mjs:LOCAL_ONLY ほか 7 |
| Y-120b | 印 | scripts/admin/discord-req.mjs:(頭)・scripts/admin/fake.mjs:seedFeedback・scripts/admin/read.mjs:threads・scripts/admin/req-shipped.mjs:(頭)・scripts/admin/req-shipped.mjs:lastOf |
| Y-120c | 印 | scripts/admin/fake.mjs:plan・scripts/admin/read.mjs:openOf・src/state/craft-stage.ts:raw |
| Y-100 | 印 | scripts/_blog-ugc-react.js:(頭)・server/live/src/daily/live.ts:(頭)・server/live/src/post/views.ts:(頭)・src/state/feedback-replies.ts:checkPushed・src/views/daily/daily-api.ts:viewPost ほか 5 |
| Y-101 | 印 | scripts/admin/release-copy.mjs:(頭)・server/web/move-gate.js:(頭)・src/web/maint.ts:(頭) |
| Y-102 | 印 | scripts/preview-prod.mjs:(頭)・server/live/src/index.ts:handle |
| Y-103 | 印 | scripts/build-market-fallback.mjs:(頭) |
| Y-104 | 印 | scripts/keep-prev-assets.mjs:(頭) |
| Y-105 | 印 | src/web/page.ts:stop・src/web/track.ts:track |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 78

Y-01・Y-02・Y-03・Y-10・Y-11・Y-12・Y-13・Y-14・Y-15・Y-16・Y-17・Y-20・Y-21・Y-22・Y-22b・Y-23・Y-24・Y-25・Y-26・Y-27・Y-30・Y-31・Y-32・Y-32b・Y-33・Y-34・Y-35・Y-35b・Y-40・Y-41・Y-42・Y-43・Y-43b・Y-43c・Y-44・Y-45・Y-47・Y-50・Y-51・Y-52・Y-42b・Y-60・Y-60b・Y-61・Y-63・Y-64・Y-65・Y-66・Y-70・Y-70b・Y-70c・Y-71・Y-72・Y-73・Y-74・Y-75・Y-76・Y-80・Y-81・Y-82・Y-84・Y-91・Y-92・Y-94・Y-94b・Y-95・Y-110・Y-114・Y-115・Y-117・Y-120b・Y-120c・Y-100・Y-101・Y-102・Y-103・Y-104・Y-105

## コードだけ (紙に無い行の名前)

- 無し
