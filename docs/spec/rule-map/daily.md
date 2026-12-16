<!-- node scripts/rule-map.mjs --paper daily --prefix D --write で作る。手で書き換えない。正は紙 (daily.md) とコードのコメントの印 -->
# 地図 — daily.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`D-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 161 (印 149・口 6・表 6)。印のある行 155・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| D-01 | 印 | scripts/_daily-roll-entry.ts:builtMarks・scripts/_daily-roll-entry.ts:kindFit・server/live/src/daily/time.ts:(頭)・src/views/daily/DailyHero.vue:<template>・src/views/daily/daily-gen.ts:inCls ほか 3 |
| D-02 | 印 | scripts/_daily-roll-entry.ts:SOLVE_RATE・server/live/src/daily/time.ts:SOLVE_RATE・src/views/daily/DailySubmitAsk.vue:<template>・src/views/daily/daily-api.ts:SOLVE_RATE・src/views/daily/daily-rules-table.ts:GateId ほか 1 |
| D-02b | 印 | scripts/_daily-recount-veil.mjs:score・scripts/_daily-roll-entry.ts:score・server/live/src/daily/api.ts:rankSql・server/live/src/daily/past.ts:sq・src/views/daily/DailyPage.vue:pw ほか 6 |
| D-03 | 印 | scripts/_daily-recount-frac.mjs:FROM・src/services/simulator/tree/tree-model.ts:TreeBasePrices・src/services/simulator/tree/tree-outcome.ts:possibleOutsIn・src/services/simulator/tree/tree-sure-frac.ts:(頭)・src/views/daily/DailyFracPick.vue:props ほか 11 |
| D-03d | 印 | scripts/_daily-roll-entry.ts:TopicRow・scripts/_daily-roll-entry.ts:sampleReadOf・scripts/_daily-roll-entry.ts:quality・scripts/_daily-roll-entry.ts:verify・scripts/_daily-roll-entry.ts:withQ ほか 34 |
| D-03f | 印 | scripts/_daily-recount-frac-entry.ts:(頭)・scripts/_daily-recount-frac.mjs:(頭)・src/views/daily/DailyFracPick.vue:ODDS・src/views/simulator/tree/tree-names.ts:sureFracOdds |
| D-03g | 表 | NO_FRAC_AIMS (表) |
| D-04 | 表 | TIER_RULE (表) |
| D-04b | 印 | scripts/_daily-roll-entry.ts:RULES_VER・scripts/_daily-roll-entry.ts:fl・scripts/_pre-deploy-daily.ts:(頭)・src/views/daily/daily-gen.ts:isJewelCls・src/views/daily/daily-gen.ts:essenceFill ほか 4 |
| D-05 | 表 | WEEK_SLOTS (表) |
| D-05b | 印 | scripts/_daily-next-week.mjs:DAYMS・scripts/_daily-next-week.mjs:nextWeekPlan・scripts/_daily-roll-entry.ts:kindFit・scripts/_daily-roll-entry.ts:fitDay・scripts/_daily-roll-entry.ts:shown ほか 6 |
| D-06 | 印 | scripts/_daily-roll-entry.ts:sampleModsOf・scripts/_daily-roll-entry.ts:qOf・scripts/_pre-deploy-daily.ts:(頭)・scripts/daily-fetch-home.mjs:(頭)・scripts/daily-roll.mjs:(頭) ほか 6 |
| D-06c | 印 | src/services/simulator/tree/tree-hit.ts:(頭)・src/services/simulator/tree/tree-hit.ts:unmetAims・src/views/daily/DailyAimCard.vue:props・src/views/daily/DailyAimCard.vue:roll・src/views/daily/DailyHero.vue:rankCourse ほか 10 |
| D-06d | 印 | src/services/simulator/tree/tree-ele-any.ts:singlesOff・src/views/daily/DailyAimCard.vue:eleTags・src/views/daily/DailyFracPick.vue:cardTags・src/views/daily/DailyFracPick.vue:rowText・src/views/daily/DailyPlay.vue:restart ほか 6 |
| D-06e | 印 | scripts/_daily-roll-entry.ts:builtMarks・src/views/daily/DailyAimCard.vue:eleTags・src/views/daily/DailyAimCard.vue:leftText・src/views/daily/DailyHero.vue:rankCourse・src/views/daily/DailyPlay.vue:tryOf ほか 7 |
| D-07 | 印 | src/views/daily/daily-titles.ts:DayResult |
| D-10 | 印 | src/state/emulator/to-daily.ts:(頭)・src/views/craft-stage/StageSettings.vue:TO_DAILY_ON・src/views/craft-stage/StageSettings.vue:<template>・src/views/daily/DailyPost.vue:redo |
| D-10b | 印 | src/views/daily/daily-share.ts:text |
| D-10c | 印 | src/views/daily/DailyPage.vue:<template>・src/views/daily/daily-skin.css:<style> |
| D-11 | 印 | src/views/daily/DailyPost.vue:<template>・src/views/daily/daily-box-api.ts:(頭) |
| D-12 | 印 | src/state/emulator/post-slot.ts:(頭)・src/views/craft-stage/CraftStage.vue:HELD_KEEP・src/views/craft-stage/StageSettings.vue:TO_DAILY_ON・src/views/craft-stage/use-pin-top.ts:(頭)・src/views/daily/DailyPage.vue:postEmu ほか 5 |
| D-12b | 印 | src/state/craft-stage.ts:play・src/state/emulator/post-slot.ts:(頭)・src/views/daily/DailyPost.vue:emu・src/views/daily/DailyPost.vue:redoWhy・src/views/daily/daily-aims.ts:PostItem |
| D-13 | 印 | src/state/emulator/to-daily.ts:emuPostAsk・src/views/daily/daily-aims.ts:(頭) |
| D-14 | 印 | src/components/for-share/mod-list/mod-source.ts:isGenesisModId・src/views/daily/DailyPost.vue:block・src/views/daily/daily-aims.ts:(頭)・src/views/daily/daily-aims.ts:textOf・src/views/daily/daily-aims.ts:genesisLines ほか 6 |
| D-14b | 印 | src/views/daily/DailyAimCard.vue:props・src/views/daily/DailyPost.vue:fracs・src/views/daily/DailyPost.vue:<template>・src/views/daily/daily-aims.ts:PostBad・src/views/daily/daily-aims.ts:SOFT_SKIP ほか 2 |
| D-14c | 印 | scripts/daily-box-src.mjs:(頭)・server/live/src/daily/api.ts:srcOf・server/live/src/daily/api.ts:src・src/views/daily/DailyPost.vue:src・src/views/daily/daily-aims.ts:PostItem ほか 4 |
| D-14e | 印 | scripts/_daily-roll-entry.ts:boxAll・src/views/daily/DailyPost.vue:block・src/views/daily/daily-check.ts:boxModsOk |
| D-14f | 印 | src/views/daily/DailyFracPick.vue:noFrac・src/views/daily/DailyPost.vue:sentAims・src/views/daily/DailyPost.vue:notFull・src/views/daily/DailySanctPick.vue:<template>・src/views/daily/daily-cost.ts:noFracOf ほか 5 |
| D-15 | 印 | server/live/src/daily/api.ts:dailyBoxStatus・src/views/daily/DailyPost.vue:<template>・src/views/daily/daily-api.ts:(頭)・src/views/daily/daily-box-api.ts:(頭) |
| D-15b | 印 | src/state/emulator/to-daily.ts:openDailyPost・src/views/daily/DailyPost.vue:send・src/views/daily/daily-open.ts:goDaily |
| D-104 | 印 | scripts/admin/switch.mjs:(頭)・scripts/deploy-signal.mjs:allow・src/components/for-share/PageMaint.vue:<template>・src/views/daily/DailyMaint.vue:<template>・src/views/daily/DailyPage.vue:maint ほか 4 |
| D-20 | 印 | scripts/_daily-roll-entry.ts:checkedBox・scripts/_daily-roll-entry.ts:newly・scripts/daily-roll.mjs:(頭)・server/live/src/daily/api.ts:dailyBox・server/live/src/daily/nick.ts:BAD ほか 10 |
| D-20b | 印 | server/live/src/daily/box-notify.ts:(頭)・server/live/src/daily/routes.ts:ip・server/live/src/daily/topic-notify.ts:(頭) |
| D-20c | 印 | server/live/src/daily/api.ts:cardOf・server/live/src/daily/api.ts:src・server/live/src/daily/box-notify.ts:BoxCard・server/live/src/daily/routes.ts:ip・server/live/src/daily/topic-notify.ts:(頭) ほか 7 |
| D-20d | 印 | scripts/_daily-tune.mjs:tuneClosed・scripts/admin/read.mjs:(頭)・scripts/admin/read.mjs:boxList・scripts/admin/server.mjs:(頭)・scripts/admin/write.mjs:(頭) ほか 13 |
| D-21 | 印 | scripts/daily-roll.mjs:(頭)・src/views/daily/daily-gen.ts:TIER_FLOOR |
| D-30 | 印 | src/views/daily/DailyPlay.vue:<template>・src/views/daily/look.css:<style> |
| D-31 | 印 | src/views/daily/DailyPlay.vue:<template> |
| D-32 | 印 | scripts/vite-tree-reload.mjs:STATE・server/live/src/daily/api.ts:(頭)・server/live/src/daily/api.ts:dailySubmit・server/live/src/daily/time.ts:(頭)・src/components/for-share/TurnSideways.vue:<template> ほか 11 |
| D-32b | 印 | server/live/src/daily/api.ts:(頭)・server/live/src/daily/api.ts:aims・server/live/src/daily/past.ts:dailyPastDay・src/views/daily/DailyCourseAsk.vue:<template>・src/views/daily/DailyHero.vue:rankCourse ほか 5 |
| D-32c | 印 | src/views/daily/daily-api.ts:out・src/views/daily/daily-api.ts:lite・src/views/daily/daily-api.ts:nextCourse・src/views/daily/daily-slim.ts:(頭)・src/views/daily/daily-slim.ts:noPrices |
| D-32d | 印 | src/views/daily/DailyPlay.vue:noPaste |
| D-33 | 印 | server/live/src/daily/api.ts:dailyGiveup・src/views/daily/DailyHero.vue:<template>・src/views/daily/DailyPlay.vue:<template>・src/views/daily/daily-api.ts:getTry・src/views/daily/daily-api.ts:giveUpTry |
| D-33b | 印 | src/views/daily/DailyPlay.vue:openTree・src/views/daily/DailyPlay.vue:restart・src/views/daily/DailyPlay.vue:inTabs・src/views/daily/DailyPlay.vue:saveFn・src/views/daily/DailyPlay.vue:flushSave ほか 27 |
| D-34 | 印 | server/live/src/daily/time.ts:seedOfDay・src/views/daily/DailyPlay.vue:pick・src/views/daily/DailyPlay.vue:rigKey・src/views/daily/daily-cost.ts:(頭)・src/views/daily/daily-shape.ts:DailyTry |
| D-35 | 印 | src/views/daily/DailyPlay.vue:canSubmit |
| D-35b | 印 | src/services/simulator/tree/tree-hit.ts:(頭)・src/services/simulator/tree/tree-hit.ts:Row・src/services/simulator/tree/tree-hit.ts:aimModHit・src/services/simulator/tree/tree-hit.ts:unmetAims・src/views/daily/DailyEssNote.vue:<template> ほか 21 |
| D-35c | 印 | server/live/src/daily/api.ts:dailySubmit・src/views/daily/DailyHero.vue:over・src/views/daily/DailyHero.vue:action・src/views/daily/DailyPlay.vue:asking・src/views/daily/DailySubmitAsk.vue:<template> ほか 2 |
| D-35d | 印 | src/views/daily/DailyPlay.vue:liveRun・src/views/daily/DailySubmitAsk.vue:props・src/views/daily/daily-dev-states.ts:DEV_STATES・src/views/daily/daily-dev-states.ts:DEV_RUN0 |
| D-35e | 印 | server/live/src/daily/api.ts:SUBMIT_NOTE_MAX・server/live/src/daily/api.ts:Raw・server/live/src/daily/api.ts:note・server/live/src/daily/api.ts:noteOf・server/live/src/daily/api.ts:dailyNote ほか 11 |
| D-35e2 | 印 | src/views/daily/DailyRank.vue:<template>・src/views/daily/daily-skin.css:<style>・src/web/visual-scene-table.ts:VG_SCENES |
| D-35f | 口 | — |
| D-35g | 印 | server/live/src/daily/api.ts:rankSql・server/live/src/daily/api.ts:yesterday・server/live/src/daily/api.ts:dailyRecipe・src/views/daily/DailyHero.vue:zeroOn・src/views/daily/DailySubmitAsk.vue:zeroOn ほか 9 |
| D-36 | 印 | src/views/daily/DailyPlay.vue:noPaste・src/views/daily/DailyPlay.vue:<template> |
| D-36b | 印 | src/views/daily/DailyPlayBar.vue:props・src/views/daily/DailySaveRecipe.vue:<template>・src/views/daily/daily-save.ts:(頭)・src/views/daily/daily-shape.ts:DailyTry |
| D-36d | 印 | src/views/daily/daily-save.ts:saveDailyCopy |
| D-36e | 印 | src/components/for-share/TurnSideways.vue:(頭)・src/views/daily/DailyKeepHere.vue:<template>・src/views/daily/DailyPlay.vue:noPaste・src/views/daily/DailyPlay.vue:<template>・src/views/daily/DailyPlayBar.vue:<template> ほか 5 |
| D-36f | 印 | src/views/daily/DailyPlay.vue:openTree |
| D-37 | 印 | src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-play.css:<style>・src/views/daily/daily-skin.css:<style> |
| D-37b | 印 | server/live/src/daily/api.ts:dailyGiveup・src/views/daily/DailyGiveUpAsk.vue:<template>・src/views/daily/DailyPlay.vue:over・src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-api.ts:giveUpTry ほか 1 |
| D-37b2 | 印 | src/views/daily/DailyHero.vue:props・src/views/daily/DailyPeekAsk.vue:props・src/views/daily/DailyRank.vue:props・src/views/daily/DailyRank.vue:rankAsk |
| D-37c | 印 | src/views/daily/DailyFracPick.vue:<template>・src/views/daily/DailyPlay.vue:genesisAim・src/views/daily/daily-skin.css:<style> |
| D-37d | 印 | src/views/daily/DailyPlayBar.vue:blank・src/views/daily/DailyPlayBar.vue:<template> |
| D-37e | 印 | src/views/daily/DailyAimCard.vue:<template>・src/views/daily/DailyHero.vue:rankCourse・src/views/daily/DailyHero.vue:<template>・src/views/daily/DailyPost.vue:<template>・src/views/daily/daily-skin.css:<style> ほか 2 |
| D-37e2 | 印 | src/views/daily/DailyHero.vue:rankCourse・src/views/daily/DailyHero.vue:<template>・src/views/daily/daily-skin.css:<style> |
| D-37e3 | 印 | src/views/daily/DailyAimCard.vue:props・src/views/daily/DailyEssNote.vue:<template>・src/views/daily/DailyFracPick.vue:props・src/views/daily/daily-play.css:<style>・src/views/daily/daily-skin.css:<style> |
| D-37e4 | 印 | src/views/daily/DailyRuneLine.vue:<template>・src/web/release-flags.ts:RELEASED |
| D-37e5 | 印 | src/views/daily/DailyAimCard.vue:item・src/views/daily/daily-show-item.ts:(頭) |
| D-37e6 | 印 | src/views/daily/DailyHero.vue:rankCourse・src/views/daily/DailyRank.vue:emit |
| D-37f | 印 | src/views/daily/DailyGiveUpAsk.vue:<template>・src/views/daily/DailyHero.vue:<template>・src/views/daily/daily-skin.css:<style> |
| D-37g | 印 | src/components/for-share/ModeTabs.vue:goingFile・src/components/for-share/ModeTabs.vue:<style>・src/components/for-share/ModeTabs.vue:<template>・src/views/daily/DailyGoingPill.vue:<template>・src/views/daily/DailyPlay.vue:onTab ほか 6 |
| D-37h | 印 | scripts/dev-daily-api.mjs:sql・src/views/daily/daily-api.ts:devChecked・src/views/daily/daily-dev-states.ts:(頭) |
| D-37h2 | 印 | src/views/daily/DailyHero.vue:devBack・src/views/daily/DailyPlay.vue:rigKey・src/views/daily/daily-dev-states.ts:DEV_SEED・src/views/daily/daily-dev-states.ts:frac・src/views/daily/daily-dev-states.ts:DEV_BACK_STATES |
| D-37h3 | 印 | src/views/daily/daily-dev-states.ts:DEV_BACK_STATES |
| D-37h4 | 印 | scripts/daily-reset-one.mjs:(頭)・src/web/feedback-send.ts:emu |
| D-37i | 印 | src/views/daily/DailyPlay.vue:<template>・src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-play.css:<style> |
| D-37j | 印 | src/views/daily/DailyEssNote.vue:<template>・src/views/daily/DailyFracPick.vue:FROMS・src/views/daily/DailyFracPick.vue:peek・src/views/daily/DailyFracPick.vue:<template>・src/views/daily/DailyPlay.vue:genesisAim ほか 11 |
| D-37k | 印 | src/views/daily/DailyPage.vue:maint・src/views/daily/daily-open.ts:seated |
| D-37l | 印 | src/views/daily/DailyFracPick.vue:SHORT・src/views/daily/DailyFracPick.vue:ordered・src/views/daily/DailyFracPick.vue:<template>・src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-skin.css:<style> |
| D-37m | 印 | src/views/daily/DailyPlay.vue:sideShut・src/views/daily/DailyPlay.vue:<template>・src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-play.css:<style> |
| D-37m2 | 印 | src/styles/goal-card-full.css:<style>・src/views/daily/daily-play.css:<style> |
| D-37m3 | 印 | src/views/daily/daily-play.css:<style> |
| D-37n | 印 | src/views/daily/daily-skin.css:<style>・src/web/visual-scene-table.ts:VG_SCENES |
| D-38 | 印 | server/web/daily-card.js:(頭)・server/web/daily-card.js:easyTag・server/web/og-card.js:PACK・src/views/daily/DailyHero.vue:share・src/views/daily/DailyPage.vue:skin ほか 5 |
| D-39 | 印 | scripts/_daily-roll-entry.ts:TryRow・scripts/_daily-roll-entry.ts:RollInput・server/live/src/daily/api.ts:TryRow・server/live/src/daily/api.ts:hasEasy・server/live/src/daily/api.ts:tryOut ほか 8 |
| D-39b | 印 | scripts/_daily-roll-entry.ts:withEasy・scripts/_daily-roll-entry.ts:easyCard・server/live/src/daily/api.ts:TopicRow・server/live/src/daily/api.ts:easyTo・server/live/src/daily/roll.ts:rollPost ほか 9 |
| D-39c | 印 | src/views/daily/DailyCourseAsk.vue:last・src/views/daily/DailyCourseAsk.vue:notes・src/views/daily/DailyCourseAsk.vue:<style>・src/views/daily/DailyCourseAsk.vue:<template>・src/views/daily/DailyHero.vue:start ほか 4 |
| D-39d | 印 | server/web/daily-card.js:easyTag・src/views/daily/DailyHero.vue:easyTry・src/views/daily/DailyPlay.vue:<template>・src/views/daily/DailyRank.vue:course0・src/views/daily/daily-course.ts:(頭) ほか 2 |
| D-39e | 印 | server/live/src/daily/api.ts:endFn・server/live/src/daily/api.ts:dailyStart・server/live/src/daily/api.ts:dailySubmit・server/live/src/daily/easy.ts:twoCols・server/live/src/daily/time.ts:HARD_LIMIT_MS ほか 22 |
| D-39f | 印 | scripts/daily-reset-one.mjs:(頭)・server/live/src/daily/api.ts:twoOn・server/live/src/daily/api.ts:dailyStart・server/live/src/daily/api.ts:dailyMine・server/live/src/daily/api.ts:dailyGiveup ほか 27 |
| D-39g | 表 | COURSE_MARKS (表) |
| D-39h | 印 | src/views/daily/DailyHero.vue:words・src/views/daily/DailyHero.vue:<template>・src/views/daily/daily-skin.css:<style>・src/web/release-flags.ts:RELEASED |
| D-39i | 印 | src/views/daily/DailyPage.vue:weekTabs・src/views/daily/DailyRankTabs.vue:tabs・src/views/daily/DailyRankTabs.vue:<template>・src/web/release-flags.ts:RELEASED |
| D-39j | 印 | src/views/daily/DailyPlay.vue:exactOf・src/views/daily/DailyPlay.vue:fresh・src/views/daily/DailyPlay.vue:extra・src/views/daily/daily-cost.ts:exactOn・src/views/daily/daily-cost.ts:extraOf ほか 6 |
| D-39k | 印 | src/views/daily/DailyRank.vue:course0・src/views/daily/daily-course.ts:VIEW_KEY・src/web/release-flags.ts:RELEASED |
| D-40 | 印 | src/views/daily/daily-skin.css:<style> |
| D-40b | 印 | src/views/daily/DailyPlay.vue:<template>・src/views/daily/DailyPlayBar.vue:<template>・src/views/daily/daily-skin.css:<style> |
| D-40c | 印 | src/styles/forge-more.css:<style>・src/styles/forge-tabs.css:<style>・src/styles/forge-tools.css:<style>・src/views/daily/DailyPlay.vue:more・src/views/daily/DailyPlayBar.vue:emit ほか 16 |
| D-41 | 印 | src/views/daily/DailyPlay.vue:<template>・src/views/daily/daily-aims.ts:(頭)・src/views/daily/daily-skin.css:<style>・src/views/simulator/tree/use-tree-run.ts:TreeRunRig |
| D-50 | 印 | scripts/_daily-roll-entry.ts:Verify・server/live/src/daily/api.ts:rankSql・server/live/src/daily/past.ts:tried・src/views/daily/DailyRank.vue:courseOpen・src/views/daily/DailyRank.vue:<template> ほか 4 |
| D-50b | 印 | scripts/dev-daily-api.mjs:yt・server/live/src/daily/api.ts:dailyRecipe・src/views/daily/DailyPage.vue:maint・src/views/daily/DailyPage.vue:yTopic・src/views/daily/DailyPage.vue:<template> ほか 8 |
| D-50b2 | 印 | src/views/simulator/recipe-share.ts:tr2 |
| D-50c | 印 | server/live/src/daily/api.ts:dailyGiveup・server/live/src/daily/api.ts:dailyRecipe・server/live/src/daily/past.ts:tried・server/live/src/daily/turnout.ts:(頭)・server/live/src/daily/two.ts:preGiveUp ほか 12 |
| D-50c2 | 印 | src/views/daily/daily-api.ts:act・src/web/release-flags.ts:RELEASED |
| D-50e | 印 | scripts/daily-views.mjs:(頭)・server/live/src/daily/api.ts:views・server/live/src/daily/routes.ts:ip・server/live/src/daily/views.ts:(頭)・src/views/daily/daily-api.ts:viewPost ほか 3 |
| D-50f | 印 | server/live/src/daily/api.ts:turnRows・server/live/src/daily/turnout.ts:(頭)・src/views/daily/DailyTurnout.vue:<template>・src/views/daily/daily-shape.ts:DailyTopic・src/views/daily/daily-skin.css:<style> |
| D-50g | 印 | server/live/src/daily/api.ts:turnRows・server/live/src/daily/turnout.ts:(頭)・src/views/daily/DailyPage.vue:triedOf・src/views/daily/DailyRankTabs.vue:<template>・src/views/daily/DailyTurnout.vue:<template> ほか 2 |
| D-50h | 印 | scripts/_daily-recount-veil.mjs:(頭)・server/live/src/daily/api.ts:BOX_PER_HOUR・server/live/src/daily/api.ts:dailyRecipe・src/services/simulator/tree/tree-built.ts:DailyPast・src/services/simulator/tree/tree-model.ts:TreeDoc ほか 11 |
| D-50i | 印 | src/views/daily/daily-skin.css:<style> |
| D-50j | 印 | src/views/daily/DailyHero.vue:sp・src/views/daily/DailyPage.vue:pageZ・src/views/daily/daily-skin.css:<style>・src/web/visual-scene-table.ts:VG_SCENES |
| D-50g2 | 印 | server/live/src/daily/api.ts:endFn・server/live/src/daily/turnout.ts:Turnout・server/live/src/daily/turnout.ts:AWAY_MS・server/live/src/daily/turnout.ts:turnoutOf・src/views/daily/daily-course.ts:seen ほか 2 |
| D-50k | 印 | server/live/src/daily/api.ts:courseSql・server/live/src/daily/api.ts:aims・server/live/src/daily/api.ts:hard・server/live/src/daily/api.ts:topicsBundle・src/views/daily/DailyHero.vue:period ほか 8 |
| D-50l | 印 | src/views/daily/DailyBandTip.vue:<template>・src/views/daily/DailyRank.vue:tipOf・src/views/daily/daily-band.ts:BAND_RATE_MIN・src/views/daily/daily-shape.ts:DailyRankRow |
| D-50m | 印 | server/live/src/daily/past.ts:(頭)・server/live/src/daily/routes.ts:cache・src/views/daily/DailyPage.vue:pastList・src/views/daily/DailyPage.vue:topic・src/views/daily/DailyPast.vue:<template> ほか 5 |
| D-51 | 印 | scripts/_blog-ugc-react.js:WIDTH・server/live/src/daily/nick.ts:NICK_WIDTH_MAX・server/live/src/daily/nick.ts:BAD・src/views/daily/DailyHero.vue:choosing・src/views/daily/DailyHero.vue:<template> ほか 7 |
| D-51b | 印 | src/views/daily/DailyPlay.vue:askNick・src/views/daily/daily-api.ts:wiped・src/views/daily/daily-api.ts:startTry |
| D-51a | 印 | scripts/_blog-ugc-react.js:WIDTH・server/live/src/daily/nick.ts:NICK_WIDTH_MAX・server/live/src/daily/nick.ts:nameError・server/live/src/post/check.ts:(頭)・src/views/daily/DailyNick.vue:decide ほか 2 |
| D-52 | 印 | scripts/_daily-roll-entry.ts:all・server/live/src/daily/nick.ts:NICK_WIDTH_MAX・src/views/daily/DailyNick.vue:<template>・src/views/daily/daily-api.ts:(頭)・src/views/daily/daily-api.ts:out ほか 5 |
| D-54 | 印 | server/live/src/daily/api.ts:titlesOf・server/live/src/daily/api.ts:dailyTitle・server/live/src/post/api.ts:TitleTag・server/web/blog-u.js:authorsOf・src/views/daily/DailyName.vue:<template> ほか 6 |
| D-55 | 印 | src/views/daily/daily-api.ts:submitTry |
| D-56 | 印 | server/live/src/daily/api.ts:(頭)・server/live/src/daily/api.ts:BOX_PER_HOUR・server/live/src/daily/api.ts:dailySubmit・server/live/src/daily/nick.ts:NICK_WIDTH_MAX・server/live/src/daily/routes.ts:(頭) ほか 13 |
| D-56b | 印 | server/live/src/daily/api.ts:topic・src/views/daily/DailyHero.vue:sync・src/views/daily/daily-api.ts:save・src/views/daily/daily-api.ts:syncTodayTry |
| D-56c | 印 | server/live/src/daily/api.ts:TryRow・server/live/src/daily/api.ts:Raw・server/live/src/daily/api.ts:band・server/live/src/daily/band.ts:(頭)・src/views/daily/DailyBandTip.vue:<template> ほか 8 |
| D-57 | 印 | server/live/src/daily/live.ts:(頭)・src/views/daily/daily-api.ts:viewPost・src/views/daily/daily-live.ts:(頭) |
| D-57b | 印 | scripts/daily-live.mjs:(頭)・scripts/daily-roll.mjs:pickAt・server/live/src/daily/live.ts:(頭)・server/live/src/daily/live.ts:TREE_MAX・server/live/src/daily/routes.ts:out ほか 11 |
| D-58 | 印 | scripts/_daily-roll-entry.ts:Verify・scripts/_daily-roll-entry.ts:VERIFY_TOP・scripts/daily-roll.mjs:(頭)・scripts/daily-roll.mjs:VERIFY・src/services/simulator/tree/tree-luck-band.ts:seedOf ほか 4 |
| D-58d | 表 | ALIGN_FAMILY (表) |
| D-58c | 口 | — |
| D-58e | 印 | src/views/daily/DailyPlay.vue:liveRun・src/views/daily/DailyPlay.vue:runN・src/views/daily/daily-cost.ts:FIFTY_FROM・src/web/release-flags.ts:RELEASED |
| D-59 | 印 | scripts/_daily-next-week.mjs:DAYMS・scripts/_daily-redo.mjs:(頭)・scripts/_daily-redo.mjs:NO_RES・scripts/_daily-roll-entry.ts:(頭)・scripts/_daily-roll-entry.ts:Verify ほか 26 |
| D-80 | 印 | server/live/src/daily/api.ts:aims・src/views/daily/daily-gen.ts:(頭)・src/views/daily/daily-gen.ts:devSamples・src/views/daily/daily-types.ts:DailyType |
| D-80b | 印 | scripts/_daily-roll-entry.ts:qOf・server/live/src/ninja/fetch.ts:(頭)・server/live/src/ninja/job.ts:(頭)・server/live/src/ninja/job.ts:people・server/live/src/ninja/protobuf.ts:PbValue ほか 3 |
| D-80c | 印 | scripts/_daily-roll-entry.ts:plain・server/live/src/ninja/job.ts:(頭)・src/views/daily/daily-gen.ts:(頭) |
| D-80d | 印 | scripts/_daily-roll-entry.ts:text・server/live/src/ninja/character.ts:(頭)・server/live/src/ninja/character.ts:RareItem |
| D-80e | 印 | scripts/_d1-shim.mjs:(頭)・scripts/_daily-next-week.mjs:DAYMS・scripts/daily-fetch-home.mjs:(頭)・scripts/daily-roll.mjs:(頭)・scripts/daily-roll.mjs:market ほか 1 |
| D-80f | 印 | scripts/_daily-next-week.mjs:DAYMS・scripts/_daily-roll-entry.ts:RULES_VER・scripts/_daily-roll-entry.ts:PlanRow・scripts/_daily-roll-entry.ts:RollInput・scripts/_daily-roll-entry.ts:sampleRowsOf ほか 12 |
| D-80g | 印 | scripts/_daily-roll-entry.ts:(頭)・scripts/_daily-roll-entry.ts:PlanRow・scripts/_daily-roll-entry.ts:qOf・scripts/_daily-roll-entry.ts:pinnedFit・scripts/_daily-roll-entry.ts:pick ほか 16 |
| D-82 | 印 | scripts/_daily-next-week.mjs:DAYMS・scripts/_daily-roll-entry.ts:PlanDay・scripts/_daily-roll-entry.ts:fitDay・scripts/_pre-deploy-daily.ts:(頭)・server/live/src/daily/roll.ts:rollPost ほか 6 |
| D-83 | 印 | src/views/daily/daily-gen.ts:(頭)・src/views/daily/daily-gen.ts:aimsOfSample・src/views/daily/daily-gen.ts:fullAimsOfSample・src/views/daily/daily-gen.ts:pool・src/views/daily/daily-plan-check.ts:planCheck |
| D-84 | 印 | scripts/_daily-roll-entry.ts:pickBox・scripts/_daily-roll-entry.ts:roll・scripts/daily-roll.mjs:(頭)・server/live/src/daily/api.ts:(頭)・server/live/src/daily/api.ts:boxCutoff ほか 8 |
| D-84b | 印 | scripts/_daily-roll-entry.ts:pickBox・scripts/_daily-roll-entry.ts:shown・src/web/release-flags.ts:RELEASED |
| D-85 | 口 | — |
| D-85b | 印 | scripts/_daily-roll-entry.ts:(頭)・scripts/_daily-roll-entry.ts:t・scripts/_daily-roll-entry.ts:card・scripts/_daily-roll-entry.ts:easyCard・scripts/_daily-tune.mjs:(頭) ほか 16 |
| D-100 | 印 | scripts/_daily-roll-entry.ts:Verify・server/live/src/daily/live.ts:pruneDailyLive・src/views/daily/daily-api.ts:rankByScore・src/views/daily/daily-titles.ts:DayResult |
| D-101 | 表 | TITLES (表) |
| D-102 | 印 | src/views/daily/daily-titles.ts:shownAward |
| D-103 | 印 | src/views/daily/daily-api.ts:myResults・src/views/daily/daily-titles.ts:DayResult |
| D-70 | 印 | src/utils/view-only.ts:(頭)・src/views/daily/DailyHero.vue:narrow・src/views/daily/DailyHero.vue:<template>・src/views/daily/DailyPlay.vue:phone・src/views/daily/daily-play.css:<style> ほか 1 |
| D-70c | 印 | src/components/for-share/PcPlayButton.vue:(頭)・src/utils/phone-pc-view.ts:(頭)・src/views/daily/DailyHero.vue:narrow・src/views/daily/DailyHero.vue:<template>・src/views/daily/DailyPlay.vue:<template> ほか 2 |
| D-90 | 印 | src/views/daily/DailyPage.vue:<template>・src/views/daily/DailyPlay.vue:<template> |
| D-60 | 印 | server/web/daily-card.js:(頭)・server/web/daily-card.js:dye・src/state/site-skin.ts:(頭)・src/views/daily/DailyPage.vue:<template>・src/views/daily/daily-forge.css:<style> ほか 2 |
| D-60a | 印 | src/views/daily/DailyPage.vue:SKIN_KEY・src/views/daily/DailySkins.vue:<template>・src/views/daily/skin/skin.ts:skinContrast |
| D-60b | 印 | src/views/daily/DailyFracPick.vue:<template>・src/views/daily/DailyPlay.vue:fuse・src/views/daily/daily-skin.css:<style> |
| D-60c | 印 | src/views/daily/skin/skin.ts:(頭) |
| D-60d | 印 | src/views/daily/DailyPage.vue:top3・src/views/daily/DailyPage.vue:WD・src/views/daily/daily-api.ts:weekBoard・src/views/daily/daily-api.ts:yesterdayTop・src/views/daily/daily-skin.css:<style> ほか 1 |
| D-60d2 | 印 | src/views/daily/daily-skin.css:<style> |
| D-60e | 口 | — |
| D-60e2 | 印 | src/components/for-share/item/mod-range.ts:(頭)・src/views/daily/DailyAimCard.vue:roll・src/views/daily/DailyAimCard.vue:<template>・src/web/release-flags.ts:RELEASED |
| D-61 | 印 | src/web/WebApp.vue:textPage・src/web/WebApp.vue:<template> |
| D-62 | 口 | — |
| D-63 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 145

D-01・D-02・D-02b・D-03・D-03d・D-03f・D-05b・D-06c・D-06d・D-06e・D-07・D-10・D-10b・D-10c・D-11・D-12・D-12b・D-13・D-14・D-14b・D-14c・D-14e・D-14f・D-15・D-15b・D-20・D-20b・D-20c・D-21・D-30・D-31・D-32・D-32b・D-32c・D-32d・D-33・D-33b・D-34・D-35・D-35b・D-35c・D-35d・D-35e・D-35e2・D-35f・D-35g・D-36・D-36b・D-36d・D-36e・D-36f・D-37・D-37b・D-37b2・D-37c・D-37d・D-37e・D-37e2・D-37e3・D-37e4・D-37e5・D-37e6・D-37f・D-37g・D-37h・D-37h2・D-37h3・D-37h4・D-37i・D-37j・D-37k・D-37l・D-37m・D-37m2・D-37m3・D-37n・D-38・D-39・D-39b・D-39c・D-39d・D-39e・D-39f・D-39h・D-39i・D-39j・D-39k・D-40・D-40b・D-40c・D-41・D-50・D-50b・D-50b2・D-50c・D-50c2・D-50e・D-50f・D-50g・D-50h・D-50i・D-50j・D-50g2・D-50k・D-50l・D-50m・D-51・D-51b・D-51a・D-52・D-54・D-55・D-56・D-56b・D-56c・D-57・D-58・D-58c・D-58e・D-80・D-80b・D-80c・D-80d・D-80f・D-83・D-84・D-84b・D-85・D-100・D-102・D-103・D-70・D-70c・D-90・D-60・D-60a・D-60b・D-60c・D-60d・D-60d2・D-60e・D-60e2・D-61・D-62・D-63

## コードだけ (紙に無い行の名前)

- 無し
