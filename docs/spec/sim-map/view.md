<!-- node scripts/sim-rule-map.mjs --write で作る。手で書き換えない。正は紙 (sim-rules-*.md) とコードのコメントの印 -->
# 地図 — sim-rules-view.md の行 → コード

直の印 = コメントに行の名前 (`view A1` の形)。古い印 = 「元」の S-xx で引いた候補 (2 行以上に当たる S-xx は「ほか n 行」)。場所は ファイル:関数。

| 行 | コード | 直の印 | 古い印の候補 |
|---|---|---|---|
| A0 | ○ | src/components/for-share/item/StageItemCard.vue:fitOn | — |
| A1 | ○ | src/views/simulator/tree/use-side-narrow.ts:NARROW_PANEL | — |
| A2 | 口 | — | — |
| A3 | ○ | src/views/simulator/tree/TreeCanvasTools.vue:MAP_KEY・src/web/release-flags.ts:RELEASED | — |
| A4 | ○ | src/views/simulator/tree/TreeGoalCard.vue:<template> | — |
| A5 | 口 | — | — |
| A6 | ○ | src/views/simulator/tree/TreeGoalCard.vue:balanceRows・src/views/simulator/tree/TreeGoalCard.vue:<style>・src/web/release-flags.ts:RELEASED | — |
| A7 | ○ | src/components/for-share/item/StageItemCard.vue:props | — |
| A8 | ○ | src/views/simulator/tree/SimTreePage.vue:SIDE_KEY・src/views/simulator/tree/SimTreePage.vue:<template> | — |
| A9 | ○ | — | src/views/simulator/tree/SimTreePage.vue:row (S-94hx2 ほか 1 行)・src/views/simulator/tree/SimTreePage.vue:<template> (S-94hx2 ほか 1 行)・src/views/simulator/tree/use-side-narrow.ts:(頭) (S-94hx2 ほか 1 行)・src/web/release-flags.ts:RELEASED (S-94hx2 ほか 1 行) |
| A10 | ○ | — | src/views/simulator/tree/SimTreePage.vue:row (S-94hx2 ほか 1 行)・src/views/simulator/tree/SimTreePage.vue:<template> (S-94hx2 ほか 1 行)・src/views/simulator/tree/use-side-narrow.ts:(頭) (S-94hx2 ほか 1 行)・src/web/release-flags.ts:RELEASED (S-94hx2 ほか 1 行) |
| A11 | 口 | — | — |
| A12 | ○ | src/views/simulator/tree/TreeRecipeBar.vue:<template> | — |
| A12b | ○ | src/views/simulator/tree/TreeRecipeBar.vue:startRename | — |
| A12c | ○ | src/views/simulator/tree/TreeRecipeBar.vue:popV | — |
| A13 | ○ | src/views/daily/DailySaveRecipe.vue:<template>・src/views/daily/daily-save.ts:dailySavedNow | — |
| B1 | ○ | src/views/simulator/tree/SimTreePage.vue:<template>・src/views/simulator/tree/TreeRunSum.vue:props・src/views/simulator/tree/TreeRunSum.vue:holding・src/views/simulator/tree/TreeRunSum.vue:<template>・src/views/simulator/tree/TreeTabs.vue:emit・src/views/simulator/tree/use-side-narrow.ts:barNeed | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B2 | ○ | src/views/simulator/tree/TreeRunBar.vue:props・src/views/simulator/tree/TreeRunBar.vue:<template> | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B3 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B4 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B5 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/SimTreePage.vue:<template> (S-94n ほか 2 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeTabs.vue:emit (S-94n ほか 2 行) ほか 6 |
| B6 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:emit (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:FORGE_MAX (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:<template> (S-94n ほか 2 行) ほか 2 |
| B7 | ○ | src/views/simulator/tree/SimTreePage.vue:full | — |
| B8 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:emit (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:FORGE_MAX (S-94n ほか 2 行)・src/views/simulator/tree/TreeTabs.vue:<template> (S-94n ほか 2 行) ほか 2 |
| B9 | ○ | src/web/release-flags.ts:RELEASED | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B10 | ○ | — | src/views/simulator/tree/SimTreePage.vue:<template> (S-94k3 ほか 6 行)・src/views/simulator/tree/TreeRunSum.vue:props (S-94k3 ほか 6 行)・src/views/simulator/tree/sim-forge.ts:(頭) (S-94k3 ほか 6 行)・src/web/release-flags.ts:RELEASED (S-94k3 ほか 6 行) |
| B11 | ○ | src/views/simulator/tree/TreeCanvas.vue:findSpot・src/views/simulator/tree/TreeHandFind.vue:<template>・src/views/simulator/tree/TreeTopTools.vue:<template>・src/views/simulator/tree/tree-hand-find.ts:(頭) | — |
| C0 | 口 | — | — |
| C1 | ○ | src/services/simulator/tree/tree-sure-gone.ts:(頭)・src/views/simulator/tree/TreeBox.vue:cardDoomed | — |
| C2 | 口 | — | — |
| C3 | ○ | src/views/simulator/tree/tree-names.ts:VAL | — |
| C4 | 口 | — | — |
| C5 | ○ | src/views/simulator/tree/TreeBox.vue:<style> | — |
| C6 | ○ | src/components/for-share/item/StageItemCard.vue:props・src/components/for-share/item/StageItemCard.vue:<template>・src/views/simulator/tree/TreeBox.vue:runeNames | — |
| C7 | ○ | src/components/for-share/item/StageItemCard.vue:n・src/components/for-share/item/stage-item-row-tag.ts:RowTag・src/views/simulator/tree/TreeStartPage.vue:missTags・src/views/simulator/tree/tree-row-tags.ts:out・src/views/simulator/tree/tree-row-tags.ts:missWhy・src/views/simulator/tree/tree-row-tags.ts:missTag ほか 1 | src/services/simulator/tree/tree-box-shape.ts:all (S-82 ほか 1 行)・src/services/simulator/tree/tree-judge.ts:aimedOfSample (S-82 ほか 1 行)・src/services/simulator/tree/tree-outcome.ts:countedAims (S-82 ほか 1 行)・src/services/simulator/tree/tree-veil.ts:midAims (S-82 ほか 1 行) ほか 6 |
| C8 | ○ | — | src/services/simulator/tree/tree-box-shape.ts:all (S-82 ほか 1 行)・src/services/simulator/tree/tree-judge.ts:aimedOfSample (S-82 ほか 1 行)・src/services/simulator/tree/tree-outcome.ts:countedAims (S-82 ほか 1 行)・src/services/simulator/tree/tree-veil.ts:midAims (S-82 ほか 1 行) ほか 7 |
| C9 | ○ | — | src/views/simulator/tree/use-hand-keep.ts:dupIds (S-83 ほか 1 行) |
| C10 | ○ | src/services/simulator/tree/tree-out-words.ts:OUT_WORDS | — |
| C11 | ○ | src/services/simulator/tree/tree-box-table.ts:GOLD | — |
| C12 | ○ | — | src/services/simulator/tree/tree-chip-under.ts:(頭) (S-142s2 ほか 1 行)・src/services/simulator/tree/tree-row-tops.ts:off (S-142s2 ほか 1 行)・src/views/simulator/tree/TreeHandChip.vue:laneRgb (S-142s2 ほか 1 行)・src/views/simulator/tree/tree-chip-tags.ts:(頭) (S-142s2 ほか 1 行) ほか 3 |
| C13 | ○ | — | src/services/simulator/tree/tree-chip-under.ts:(頭) (S-142s2 ほか 1 行)・src/services/simulator/tree/tree-row-tops.ts:off (S-142s2 ほか 1 行)・src/views/simulator/tree/TreeHandChip.vue:laneRgb (S-142s2 ほか 1 行)・src/views/simulator/tree/tree-chip-tags.ts:(頭) (S-142s2 ほか 1 行) ほか 3 |
| C14 | ○ | src/services/simulator/tree/tree-chip-under.ts:NotePart・src/views/simulator/tree/tree-chip-tags.ts:noteWords | src/views/simulator/tree/TreeBackClear.vue:<template> (S-142s3 ほか 3 行)・src/views/simulator/tree/TreeHandShelf.vue:<template> (S-142s3 ほか 3 行)・src/web/release-flags.ts:RELEASED (S-142s3 ほか 3 行) |
| C15 | ○ | src/views/simulator/tree/SimTreePage.vue:clearHandOf・src/views/simulator/tree/TreeBox.vue:CARD_W・src/views/simulator/tree/TreeBox.vue:<template> | src/views/simulator/tree/TreeBackClear.vue:<template> (S-142s3 ほか 3 行)・src/views/simulator/tree/TreeHandShelf.vue:<template> (S-142s3 ほか 3 行)・src/web/release-flags.ts:RELEASED (S-142s3 ほか 3 行) |
| C16 | ○ | — | src/views/simulator/tree/TreeBackClear.vue:<template> (S-142s3 ほか 3 行)・src/views/simulator/tree/TreeHandShelf.vue:<template> (S-142s3 ほか 3 行)・src/web/release-flags.ts:RELEASED (S-142s3 ほか 3 行) |
| C17 | ○ | src/views/simulator/tree/TreeRunLayer.vue:<template> | — |
| C18 | ○ | src/views/simulator/tree/TreeRunLayer.vue:<template> | — |
| C19 | ○ | src/views/simulator/tree/tree-names.ts:halfHitBox | src/views/simulator/tree/TreeBox.vue:kind (S-22d2 ほか 2 行)・src/views/simulator/tree/tree-names.ts:eleGoneNos (S-22d2 ほか 2 行) |
| D0 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:k (S-28h ほか 4 行) ほか 47 |
| D1 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| D2 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| D3 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| D4 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| D5 | ○ | — | src/services/simulator/tree/tree-strip-fold.ts:r (S-146c ほか 1 行) |
| D6 | ○ | src/services/simulator/tree/tree-strip-fold.ts:(頭) | src/services/simulator/tree/tree-last-one.ts:(頭) (S-28n ほか 2 行)・src/services/simulator/tree/tree-last-one.ts:ownAnnulOut (S-28n ほか 2 行)・src/services/simulator/tree/tree-last-one.ts:markOwnBack (S-28n ほか 2 行)・src/services/simulator/tree/tree-model.ts:TreeBox (S-28n ほか 2 行) ほか 20 |
| D7 | ○ | — | src/services/simulator/tree/tree-fold-frac-chaos.ts:on (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-first.ts:routeMemo (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-hide.ts:v (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-line.ts:r (S-142t ほか 1 行) ほか 2 |
| D8 | ○ | src/services/simulator/tree/tree-fold-frac-chaos.ts:fracChaosFolds | — |
| D9 | ○ | src/services/simulator/tree/tree-fold-frac-chaos.ts:mine | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:k (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:g (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:fracChaosFolds (S-28h ほか 4 行) ほか 23 |
| D10 | ○ | src/services/simulator/tree/tree-fold-frac-chaos.ts:oddCol・src/services/simulator/tree/tree-ideal-hide.ts:hiddenRaw | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:k (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:g (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:fracChaosFolds (S-28h ほか 4 行) ほか 23 |
| D11 | ○ | src/views/simulator/tree/SimTreePage.vue:clearHandOf・src/views/simulator/tree/tree-junk-same.ts:copyToMates | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:k (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:g (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:fracChaosFolds (S-28h ほか 4 行) ほか 23 |
| D11b | ○ | src/views/simulator/tree/tree-junk-same.ts:cur・src/views/simulator/tree/tree-junk-same.ts:base | — |
| D12 | ○ | src/services/simulator/tree/tree-ideal-first.ts:oneOn・src/services/simulator/tree/tree-ideal-first.ts:lostPass | src/services/simulator/tree/tree-fold-frac-chaos.ts:on (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-first.ts:routeMemo (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-hide.ts:v (S-142t ほか 1 行)・src/services/simulator/tree/tree-ideal-line.ts:r (S-142t ほか 1 行) ほか 1 |
| D13 | ○ | src/services/simulator/tree/tree-step-rows.ts:(頭)・src/services/simulator/tree/tree-strip-fold.ts:depthOf | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28h ほか 4 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:k (S-28h ほか 4 行) ほか 48 |
| D14 | ○ | src/services/simulator/tree/tree-ideal-hide.ts:key・src/services/simulator/tree/tree-ideal-hide.ts:hiddenRaw・src/web/release-flags.ts:RELEASED | — |
| D15 | ○ | src/services/simulator/tree/tree-strip-fold.ts:one・src/services/simulator/tree/tree-strip-fold.ts:reach・src/views/simulator/tree/use-tree-edges.ts:edges・src/web/release-flags.ts:RELEASED | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| D16 | ○ | src/services/simulator/tree/tree-drawn-bounds.ts:(頭)・src/services/simulator/tree/tree-model.ts:addHit・src/views/simulator/tree/use-tree-flow.ts:bounds | — |
| D17 | ○ | src/services/simulator/tree/tree-strip-fold.ts:downStack・src/views/simulator/tree/TreeStripFold.vue:<template>・src/views/simulator/tree/use-strip-fold.ts:countsOf | src/services/simulator/tree/tree-fold-frac-chaos.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-fold-frac-chaos.ts:ownDown (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:(頭) (S-28i ほか 7 行)・src/services/simulator/tree/tree-strip-fold.ts:downStack (S-28i ほか 7 行) ほか 20 |
| E1 | ○ | src/views/simulator/tree/TreeGoalPage.vue:<template> | — |
| E2 | 口 | — | — |
| E3 | ○ | — | src/views/simulator/tree/TreeGoalPage.vue:<template> (S-10d ほか 1 行) |
| E4 | ○ | src/views/simulator/tree/TreeGoalPage.vue:<template> | src/views/simulator/tree/TreeGoalPage.vue:<template> (S-10d ほか 1 行) |
| F0 | 口 | src/views/simulator/tree/SimTreePage.vue:viewWidth | — |
| F1 | 口 | src/views/simulator/tree/TreeMergeLayer.vue:COLOR | — |
| F2 | ○ | src/utils/phone-pc-view.ts:(頭)・src/views/simulator/phone/phone-goal-steps.ts:(頭)・src/views/simulator/tree/SimTreePage.vue:<template>・src/web/WebApp.vue:fitZoom | — |
| F3 | ○ | src/views/craft-stage/StageSettings.vue:TO_SIM_ON・src/views/simulator/phone/phone-goal-steps.ts:(頭)・src/views/simulator/tree/SimTreePage.vue:PHONE_GOAL | — |
| F4 | ○ | src/views/simulator/StageRecipesPage.vue:viewWidth・src/views/simulator/tree/TreeRecipeBar.vue:props | — |
| G1 | 口 | scripts/tree-checks.mjs:(頭)・scripts/tree-checks.mjs:files・src/services/simulator/tree/tree-hit-way.ts:hitWayTail・src/services/simulator/tree/tree-model.ts:setHand | — |
| G2 | 口 | — | — |
| G3 | ○ | — | src/state/craft-stage.ts:it (S-211 ほか 1 行)・src/state/for-share/sim-links.ts:openEmuWithGoals (S-211 ほか 1 行)・src/views/simulator/tree/TreeGoalCard.vue:emuOk (S-211 ほか 1 行)・src/views/simulator/tree/TreeGoalCard.vue:<template> (S-211 ほか 1 行) |
| G4 | ○ | src/views/simulator/tree/TreeGoalCard.vue:<template> | — |
| G5 | ○ | src/services/craft-stage/start-place.ts:(頭)・src/state/craft-stage.ts:startPlaced・src/state/craft-stage.ts:startWithSpec・src/state/craft-stage.ts:undo・src/state/for-share/sim-links.ts:openEmuWithGoals・src/state/for-share/sim-links.ts:td ほか 2 | — |
| G6 | ○ | src/services/simulator/tree/tree-ele-any.ts:dropAnyEleForEmu・src/state/for-share/sim-links.ts:openEmuWithGoals・src/views/simulator/tree/TreeGoalCard.vue:emuOk | src/state/craft-stage.ts:it (S-211 ほか 1 行)・src/state/for-share/sim-links.ts:openEmuWithGoals (S-211 ほか 1 行)・src/views/simulator/tree/TreeGoalCard.vue:emuOk (S-211 ほか 1 行)・src/views/simulator/tree/TreeGoalCard.vue:<template> (S-211 ほか 1 行) |
| G7 | ○ | scripts/tree-fx-guard.mjs:(頭)・src/views/simulator/tree/TreeCanvas.vue:chipOf・src/views/simulator/tree/use-tree-fx.ts:(頭)・src/views/simulator/tree/use-tree-fx.ts:onUp | — |
| G8 | ○ | scripts/tree-fx-guard.mjs:(頭)・src/views/simulator/tree/TreeCanvasTools.vue:<template>・src/views/simulator/tree/use-tree.ts:grown | — |
| G9 | ○ | scripts/tree-fx-guard.mjs:(頭)・src/views/simulator/tree/SimTreePage.vue:(頭)・src/views/simulator/tree/SimTreePage.vue:<template>・src/views/simulator/tree/TreeA3Side.vue:<template>・src/views/simulator/tree/TreeBox.vue:a3・src/views/simulator/tree/TreeCanvas.vue:a3Backs ほか 3 | — |
| H1 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/services/simulator/tree/tree-box-shape.ts:all (S-22 ほか 4 行)・src/services/simulator/tree/tree-frame.ts:outsOf (S-60e2 ほか 2 行)・src/services/simulator/tree/tree-hand-core.ts:back (S-60e2 ほか 2 行)・src/services/simulator/tree/tree-hit-way.ts:(頭) (S-60e2 ほか 2 行) ほか 27 |
| H2 | ○ | src/services/simulator/tree/tree-box-kind.ts:kindRgbOf・src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/views/simulator/tree/TreeBox.vue:kind (S-22d2 ほか 2 行)・src/views/simulator/tree/tree-names.ts:eleGoneNos (S-22d2 ほか 2 行) |
| H3 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/components/for-share/item/mod-range.ts:(頭) (S-202 ほか 7 行)・src/services/simulator/sim-engine/outcomes.ts:(頭) (S-202 ほか 7 行)・src/services/simulator/sim-engine/outcomes.ts:LOW (S-202 ほか 7 行)・src/services/simulator/tree/tree-divine.ts:(頭) (S-202 ほか 7 行) ほか 29 |
| H4 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/services/simulator/tree/tree-frac-pick.ts:junkKeyOf (S-41 ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:handOutcome (S-41 ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:nextKeyed (S-41 ほか 5 行)・src/services/simulator/tree/tree-sure-frac.ts:(頭) (S-41 ほか 5 行) ほか 3 |
| H5 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/services/simulator/tree/tree-frac-pick.ts:junkKeyOf (S-41 ほか 5 行)・src/services/simulator/tree/tree-frame.ts:rs (S-65b ほか 3 行)・src/services/simulator/tree/tree-frame.ts:ocs (S-65b ほか 3 行)・src/services/simulator/tree/tree-frame.ts:exFloored (S-65b ほか 3 行) ほか 46 |
| H6 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES | src/services/simulator/sim-engine/hand-effect.ts:fillCatalyst (S-31b ほか 5 行)・src/services/simulator/tree/tree-check.ts:afterCat (S-31b ほか 5 行)・src/services/simulator/tree/tree-judge.ts:afterQuality (S-31b ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:boxOutcomeRaw (S-31b ほか 5 行) ほか 4 |
| H7 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES・src/views/simulator/tree/tree-names.ts:title | scripts/_tree-clash-probe.test.ts:(頭) (S-33e2 ほか 10 行)・src/components/for-share/item/stage-item-row-tag.ts:RowTag (S-33g ほか 7 行)・src/services/simulator/tree/tree-ess-clash-arrive.ts:(頭) (S-33e2 ほか 10 行)・src/services/simulator/tree/tree-ess-clash-carry.ts:(頭) (S-33e2 ほか 10 行) ほか 104 |
| H8 | ○ | src/services/simulator/tree/tree-box-table.ts:BOX_NOTES・src/views/simulator/tree/tree-names.ts:title | src/components/for-share/item/stage-item-row-tag.ts:RowTag (S-65c ほか 20 行)・src/services/simulator/tree/tree-band.ts:(頭) (S-65c ほか 20 行)・src/services/simulator/tree/tree-band.ts:bandGroup (S-65c ほか 20 行)・src/services/simulator/tree/tree-band.ts:bandsTogether (S-65c ほか 20 行) ほか 102 |
