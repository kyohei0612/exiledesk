<!-- node scripts/rule-map.mjs --paper emu --prefix M --write で作る。手で書き換えない。正は紙 (emu.md) とコードのコメントの印 -->
# 地図 — emu.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`M-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 73 (印 67・口 6・表 0)。印のある行 68・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| M-01 | 口 | — |
| M-02 | 印 | src/views/craft-stage/CraftStage.vue:guidePage・src/views/craft-stage/CraftStage.vue:<template>・src/views/craft-stage/StageBasePage.vue:<template>・src/views/craft-stage/StageHomeBar.vue:<template>・src/views/craft-stage/use-stage-base.ts:emuNoBase ほか 2 |
| M-21b | 印 | src/views/craft-stage/StageRuneforgedBases.vue:<template> |
| M-03 | 印 | src/state/emulator/stage-saves.ts:(頭)・src/views/craft-stage/CraftStage.vue:pickMode・src/views/craft-stage/StageHomeBar.vue:<template>・src/views/craft-stage/use-stage-base.ts:emuNoBase・src/views/craft-stage/use-stage-base.ts:markChosen ほか 6 |
| M-04 | 印 | src/views/craft-stage/CraftStage.vue:guidePage・src/views/craft-stage/StageBasePage.vue:<template>・src/views/craft-stage/StageRoutesPage.vue:<template> |
| M-05 | 印 | src/components/for-share/item/StageQualityBar.vue:wbtnQ・src/services/craft-stage/trade-search.ts:ModGroupsSearchOpts・src/services/craft-stage/trade-search.ts:modGroupsQuery・src/services/craft-stage/trade-search.ts:searchModGroups・src/services/trade2/query/spec.ts:SpecQueryOptions ほか 9 |
| M-06 | 印 | src/views/craft-stage/StageSettings.vue:TO_SIM_ON・src/views/simulator/tree/tree-paste.ts:(頭)・src/views/simulator/tree/tree-paste.ts:requestEmuItem・src/views/simulator/tree/tree-paste.ts:aimsOfReading |
| M-06b | 印 | src/state/emulator/to-daily.ts:(頭)・src/views/craft-stage/StageSettings.vue:TO_DAILY_ON・src/views/craft-stage/StageSettings.vue:<template> |
| M-06c | 印 | src/state/craft-stage.ts:play・src/state/craft-stage.ts:startWith・src/state/emulator/post-slot.ts:(頭)・src/views/craft-stage/use-stage-base.ts:handNoBase |
| M-06d | 印 | src/state/for-share/sim-links.ts:simEmuNote・src/state/for-share/sim-links.ts:openEmuWithGoals・src/views/craft-stage/CraftStage.vue:toModList・src/views/craft-stage/CraftStage.vue:<template> |
| M-07 | 印 | src/views/craft-stage/CraftStage.vue:<template>・src/web/release-flags.ts:RELEASED |
| M-10 | 印 | src/views/craft-stage/CraftStage.vue:hold・src/views/craft-stage/CraftStage.vue:<template> |
| M-11 | 印 | src/views/craft-stage/CraftStage.vue:<template> |
| M-12 | 印 | src/views/craft-stage/CraftStage.vue:HELD_KEEP |
| M-12b | 印 | src/views/craft-stage/CraftStage.vue:HELD_KEEP |
| M-13 | 印 | src/state/craft-stage.ts:undoOmensTo |
| M-14 | 印 | src/state/craft-stage.ts:undoOmensTo・src/state/emulator/omen-memory.ts:useOmenMemory・src/views/craft-stage/CraftStage.vue:HELD_KEEP |
| M-15 | 印 | src/views/craft-stage/StageHistory.vue:cutAt・src/views/craft-stage/StageHistory.vue:<template> |
| M-15c | 印 | scripts/emu-case-table.mjs:codeGaps・scripts/emu-case-table.mjs:saveGaps・src/state/emulator/emu-case-table.ts:SAVE_EMU・src/state/emulator/stage-saves.ts:(頭)・src/views/craft-stage/CraftStage.vue:<template> ほか 5 |
| M-16 | 印 | src/views/craft-stage/StageSettings.vue:resetArm |
| M-16b | 印 | src/views/craft-stage/StageSettings.vue:resetArm |
| M-16c | 印 | scripts/_emu-case-entry.ts:tabletCases・scripts/emu-case-table.mjs:T・src/components/for-share/item/StageItemCard.vue:<template>・src/components/items/BaseCardGrid.vue:<template>・src/components/items/BaseCatalog.vue:props ほか 9 |
| M-16d | 印 | scripts/_emu-case-entry.ts:waystoneCases・scripts/build-base-art-from-client.mjs:want・scripts/emu-case-table.mjs:W・src/components/for-share/BasePickBody.vue:withDefaults・src/components/for-share/item/StageItemCard.vue:<template> ほか 22 |
| M-17 | 印 | src/views/craft-stage/CraftStage.vue:otherDialog・src/views/craft-stage/CraftStage.vue:<template> |
| M-18 | 印 | src/components/for-share/item/StageItemCard.vue:onRowClick |
| M-18b | 印 | src/state/emulator/forge-pick.ts:(頭)・src/state/emulator/forge-pick.ts:forgeAttach・src/state/emulator/forge-pick.ts:it・src/state/emulator/forge-pick.ts:forgeReforge・src/views/craft-stage/CraftStage.vue:(頭) ほか 10 |
| M-18c | 印 | src/state/emulator/forge-pick.ts:(頭)・src/views/craft-stage/CraftStage.vue:(頭)・src/views/craft-stage/CraftStage.vue:forge・src/views/craft-stage/CraftStage.vue:<template>・src/views/craft-stage/StagePhoneBar.vue:<template> ほか 2 |
| M-19 | 印 | src/services/craft-stage/apply-currency.ts:forceReason・src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/types.ts:StageApply・src/views/craft-stage/ModAddPicker.vue:ways・src/views/simulator/tree/TreeAttachPick.vue:<template> |
| M-20 | 印 | src/views/craft-stage/StageModList.vue:aimSel |
| M-21 | 印 | src/state/for-share/stage-tuning.ts:(頭)・src/views/craft-stage/StageWeightEdit.vue:<template> |
| M-21a | 印 | src/views/craft-stage/StageAimPanel.vue:oddsNote・src/views/craft-stage/StageWeightEdit.vue:<template> |
| M-21c | 印 | src/views/craft-stage/stage-level-line.ts:(頭)・tests/stage-level-line.test.ts:(頭) |
| M-22 | 印 | src/views/craft-stage/CraftStage.vue:openRecipeUrl |
| M-30 | 印 | src/state/emulator/aim-state.ts:AIM_MAX・src/state/emulator/emu-rule-table.ts:AIM_ODDS・src/views/craft-stage/StageAimPicker.vue:<template>・src/views/craft-stage/use-tab-fresh.ts:(頭) |
| M-31 | 印 | scripts/emu-rule-table.mjs:(頭)・src/state/emulator/emu-rule-table.ts:AIM_ODDS・src/state/emulator/emu-rule-table.ts:AIM_ORDER・src/state/emulator/emu-rule-table.ts:AIM_HIDE・src/state/emulator/emu-rule-table.ts:AIM_HOW ほか 3 |
| M-31b | 印 | src/state/emulator/emu-rule-table.ts:AIM_ODDS・src/state/emulator/emu-rule-table.ts:HIT_LABEL・src/views/craft-stage/StageAimPanel.vue:hitOf・src/web/release-flags.ts:RELEASED |
| M-32 | 印 | src/views/craft-stage/CraftStage.vue:HELD_KEEP |
| M-33 | 印 | src/state/emulator/emu-rule-table.ts:AIM_ROLLS・src/views/craft-stage/StageAimPanel.vue:ROLLS |
| M-34 | 印 | src/state/emulator/emu-rule-table.ts:AIM_ODDS・src/views/craft-stage/StageAimPanel.vue:recompute |
| M-40 | 印 | src/views/craft-stage/CraftStage.vue:preview |
| M-41 | 印 | src/state/emulator/forge-pick.ts:forgeHeldKey・src/views/craft-stage/CraftStage.vue:<template> |
| M-42 | 印 | src/views/craft-stage/CraftStage.vue:fx・src/views/craft-stage/StagePhoneBar.vue:<template> |
| M-43 | 印 | scripts/_emu-case-entry.ts:(頭)・scripts/_emu-case-entry.ts:heldCases・scripts/_emu-case-entry.ts:bloodCases・scripts/emu-case-table.mjs:(頭)・scripts/emu-case-table.mjs:codeGaps ほか 7 |
| M-43a | 印 | scripts/emu-case-table.mjs:(頭)・src/components/for-share/mod-list/level-rows.ts:(頭)・src/components/for-share/mod-list/use-held-shares.ts:blockedTitle・src/components/for-share/mod-list/use-held-shares.ts:tierFreeShare・src/services/craft-stage/mod-list.ts:ListTier ほか 3 |
| M-43b | 印 | scripts/_emu-case-entry.ts:SCENES・scripts/_emu-case-entry.ts:UNSEEN・scripts/_emu-case-entry.ts:boneHeld・src/views/craft-stage/StageModList.vue:canStart |
| M-43c | 印 | scripts/_emu-case-entry.ts:boneHeld・src/state/emulator/emu-case-table.ts:BLOOD_SECTION・src/views/craft-stage/StageModList.vue:canStart |
| M-44 | 印 | src/views/craft-stage/StageAimPanel.vue:pct |
| M-45 | 印 | src/views/craft-stage/CraftStage.vue:histCut・src/views/craft-stage/StageHistory.vue:cutAt・src/views/craft-stage/StageHistory.vue:<template> |
| M-46 | 印 | src/views/craft-stage/StageHistory.vue:<template> |
| M-47 | 印 | src/views/craft-stage/StageForesight.vue:<template> |
| M-48 | 印 | src/views/craft-stage/CraftStage.vue:<template> |
| M-49 | 印 | src/state/for-share/tier-word.ts:TIER |
| M-50 | 印 | src/views/craft-stage/CraftStage.vue:<template> |
| M-51 | 印 | scripts/emu-case-table.mjs:(頭)・scripts/emu-case-table.mjs:qualityHoldOf・scripts/emu-case-table.mjs:q・src/state/emulator/emu-case-table.ts:HELD_STATES・src/state/emulator/emu-case-table.ts:QUALITY_HOLD ほか 2 |
| M-52 | 印 | src/components/for-share/item/StageQualityBar.vue:natural・src/views/craft-stage/CraftStage.vue:<template> |
| M-53 | 印 | src/views/craft-stage/CraftStage.vue:<template> |
| M-54 | 印 | src/views/craft-stage/CraftStage.vue:setQuality・src/views/craft-stage/CraftStage.vue:<template> |
| M-55 | 印 | src/components/for-share/item/StageItemCard.vue:props・src/views/craft-stage/CraftStage.vue:sanctifySample |
| M-60 | 印 | src/views/craft-stage/StageAimPicker.vue:MAX・src/views/craft-stage/StageAimPicker.vue:decide・src/views/craft-stage/StageRoutesPage.vue:ROUTE_NAME・src/views/craft-stage/StageRoutesPage.vue:t |
| M-60a | 印 | src/state/emulator/aim-state.ts:aimPicker・src/views/craft-stage/StageAimPicker.vue:listItem・src/views/craft-stage/StageRoutesPage.vue:pickItem |
| M-61 | 印 | src/state/emulator/emu-rule-table.ts:SPAM_PEOPLE・src/state/emulator/spam-pick.ts:(頭)・src/state/emulator/spam-pick.ts:spamPickable・src/views/craft-stage/StageRouteLuck.vue:byPlace・src/views/craft-stage/StageRouteLuck.vue:code ほか 5 |
| M-62 | 印 | src/views/craft-stage/StageRoutesPage.vue:<template> |
| M-63 | 印 | scripts/_emu-case-entry.ts:(頭)・scripts/_emu-case-entry.ts:routeFromCases・scripts/emu-case-table.mjs:(頭)・scripts/emu-case-table.mjs:codeGaps・src/services/craft-stage/route-race.ts:routeFromBlockKey ほか 7 |
| M-64 | 印 | src/services/craft-stage/apply-spam.ts:(頭)・src/services/emulator/emu-engine/route-runes.ts:wearAimRunes・src/views/craft-stage/StageRouteLuck.vue:noPlace・src/views/craft-stage/route-place.ts:runesFit・src/views/craft-stage/route-place.ts:placeOnStage |
| M-65 | 印 | src/views/daily/daily-share.ts:(頭) |
| M-70 | 印 | src/views/craft-stage/StagePhoneBar.vue:<template> |
| M-72 | 印 | src/views/craft-stage/CraftStage.vue:<template>・src/views/craft-stage/use-pin-top.ts:(頭) |
| M-72b | 印 | src/views/craft-stage/CraftStage.vue:rootEl・src/views/craft-stage/CraftStage.vue:<style>・src/views/craft-stage/use-pin-top.ts:(頭) |
| M-90 | 口 | — |
| M-91 | 口 | — |
| M-92 | 口 | src/views/craft-stage/StageSaves.vue:<template> |
| M-93 | 口 | — |
| M-94 | 口 | — |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 61

M-01・M-02・M-21b・M-04・M-05・M-06・M-06b・M-06c・M-06d・M-07・M-10・M-11・M-12・M-12b・M-13・M-14・M-15・M-16・M-16b・M-17・M-18・M-18b・M-18c・M-19・M-20・M-21・M-21a・M-22・M-30・M-31b・M-32・M-33・M-34・M-40・M-41・M-42・M-44・M-45・M-46・M-47・M-48・M-49・M-50・M-52・M-53・M-54・M-55・M-60・M-60a・M-61・M-62・M-64・M-65・M-70・M-72・M-72b・M-90・M-91・M-92・M-93・M-94

## コードだけ (紙に無い行の名前)

- 無し
