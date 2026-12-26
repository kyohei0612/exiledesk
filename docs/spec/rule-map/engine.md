<!-- node scripts/rule-map.mjs --paper engine --prefix E --write で作る。手で書き換えない。正は紙 (engine.md) とコードのコメントの印 -->
# 地図 — engine.md の行 → コード (開発用の道具)

種類: 印 = コードのコメントに行の名前 (`E-01` の形) が要る / 口 = 言葉だけ (行に 〔口〕) / 表 = 表から作る節。場所は ファイル:関数。

## 数え

- 紙の行 141 (印 129・口 12・表 0)。印のある行 131・**紙だけ (印なのにコードの印が無い) 0**・**コードだけ (紙に無い行の名前) 0 か所 0 種類**

## 行

| 行 | 種類 | 印の場所 |
|---|---|---|
| E-01 | 印 | scripts/_db-100-tags-1215b.mjs:(頭)・scripts/build-mod-text-ja-100.mjs:(頭)・scripts/build-mod-text-ja-100.mjs:GAME_EN・scripts/build-runeforged.mjs:(頭)・scripts/build-tablet-bases.mjs:(頭) ほか 5 |
| E-02 | 印 | src/services/htc/patch.ts:loadHtcPatch |
| E-03 | 印 | scripts/_weights-w1-1224.mjs:(頭)・scripts/_weights-w1-1224.mjs:mine・scripts/data-backup.mjs:(頭)・src/services/htc/patch.ts:(頭)・src/services/htc/weight-overrides.ts:(頭) ほか 1 |
| E-03b | 印 | src/services/htc/patch.ts:(頭) |
| E-04 | 印 | src/services/craft-stage/spec/types.ts:CurrencySpec |
| E-05 | 口 | — |
| E-06 | 印 | scripts/_data-fixes-entry.ts:(頭)・scripts/build-spell-tags-100.mjs:(頭)・scripts/check-data-fixes.mjs:(頭)・scripts/data-all.mjs:(頭)・scripts/data-backup.mjs:(頭) ほか 10 |
| E-07 | 印 | scripts/build-market-fallback.mjs:(頭)・scripts/daily-roll.mjs:(頭)・server/live/src/daily/routes.ts:(頭)・server/live/src/index.ts:(頭)・server/live/src/index.ts:one ほか 13 |
| E-08 | 印 | server/live/src/market/ninja.ts:(頭)・server/live/src/market/uniques.ts:(頭)・src/views/unique/unique-table.ts:(頭)・tests/market-ninja.test.ts:(頭) |
| E-09 | 印 | server/live/src/market/ninja.ts:(頭)・server/live/src/market/ninja.ts:NINJA_MIN_UNITS・src/api/poe2scout/history.ts:ItemTrend・src/api/poe2scout/rank.ts:RankedItem・src/services/htc/prices.ts:(頭) ほか 3 |
| E-10 | 印 | scripts/_base-full-check.mjs:(頭)・scripts/_base-info-sync.mjs:(頭)・scripts/_data-101-patch.mjs:(頭)・scripts/_data-101-patch.mjs:data・scripts/_db-100-weights-1221.mjs:(頭) ほか 23 |
| E-10a | 印 | src/services/craft-stage/spec/desecrate-specs.ts:BONE_POOLS・src/services/craft-stage/spec/parts-unrevealed.ts:drawsOtherworldly・src/services/craft-stage/stage-core.ts:effectiveCls・src/services/craft-stage/stage-runes-data.ts:SoulMod100・src/services/htc/soul-mods-100.ts:(頭) ほか 1 |
| E-11 | 印 | src/components/for-share/mod-list/family-names.ts:rowFamilyKeys・src/services/craft-stage/stage-core.ts:takenFamilies・src/services/mods/mod-rules.ts:familyKeysOf・src/services/mods/mod-rules.ts:familyBlocked・src/services/simulator/tree/tree-family-mark.ts:(頭) ほか 6 |
| E-11a | 印 | scripts/build-essence-families-from-client.mjs:(頭)・src/components/for-share/mod-list/use-held-shares.ts:blockedTitle・src/services/craft-stage/apply-essence.ts:held・src/services/craft-stage/element-convert.ts:convertByTable・src/services/craft-stage/mod-list.ts:ListRow ほか 18 |
| E-11b | 印 | src/services/craft-stage/apply-currency.ts:implicitSetKey・src/services/craft-stage/apply-currency.ts:over・src/services/craft-stage/apply-force.ts:anyLevel・src/services/craft-stage/run-plan.ts:r・src/services/craft-stage/spec/essence-specs.ts:ESSENCE_SOURCE ほか 13 |
| E-11c | 印 | scripts/fix-runeforged-100.mjs:(頭)・src/services/craft-stage/stage-bases.ts:REQ_LEVEL_100・src/services/craft-stage/stage-bases.ts:REQ_LEVEL_RATIO・src/services/craft-stage/stage-bases.ts:reqOfItem・tests/engine-rules.test.ts:(頭) ほか 1 |
| E-11d | 印 | scripts/_mark-floor-probe.test.ts:(頭)・src/services/craft-stage/spec/desecrate-specs.ts:MARK_FLOOR_RATIO・src/services/craft-stage/spec/desecrate-specs.ts:GRADES・src/services/craft-stage/spec/orb-specs.ts:CHAOS_FLOOR・src/services/craft-stage/spec/orb-specs.ts:floorLimits ほか 10 |
| E-11e | 印 | scripts/check-waystone.mjs:want・src/services/craft-stage/apply-waystone.ts:addOver・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/orb-specs.ts:ORBS・src/services/craft-stage/stage-core.ts:MAGIC_LIMIT ほか 2 |
| E-11f | 印 | src/services/craft-stage/apply-mark.ts:fixMark・src/services/craft-stage/held-odds.ts:sp・src/services/craft-stage/spec/basis.ts:addSidesOf・src/services/craft-stage/spec/basis.ts:emotionFitsOf・src/services/craft-stage/spec/orb-specs.ts:ORBS ほか 4 |
| E-11g | 印 | src/services/craft-stage/spec/basis.ts:removeSideOf・src/services/craft-stage/spec/basis.ts:addSidesOf・src/services/craft-stage/spec/basis.ts:removalOf・src/services/craft-stage/spec/desecrate-specs.ts:OMEN_SPECS・src/services/craft-stage/spec/desecrate-specs.ts:faction ほか 5 |
| E-11h | 印 | src/services/craft-stage/apply-essence.ts:ASTRID_EN・src/services/craft-stage/apply-essence.ts:craftedLimitOf・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/start-place.ts:PlacedMod・src/services/simulator/tree/tree-hit.ts:isEss ほか 3 |
| E-11i | 印 | scripts/build-spell-tags-100.mjs:(頭)・scripts/build-spell-tags-from-client.mjs:(頭)・src/components/for-share/mod-list/use-held-shares.ts:blockedTitle・src/services/craft-stage/apply-essence.ts:essenceTierVerdict・src/services/craft-stage/mod-list.ts:ListRow ほか 11 |
| E-12 | 印 | src/services/craft-stage/spec/use-words.ts:GROUP・src/services/mods/item-classes.ts:inGroup |
| E-13 | 印 | scripts/_data-101-patch.mjs:ringFrom・src/services/htc/genesis-pools.ts:genesisBaseOk・src/services/htc/patch.ts:htcDropOnly・tests/grasping-mail.test.ts:it0・tests/mod-weights.test.ts:b |
| E-14 | 印 | src/services/craft-stage/stage-core.ts:rollValue |
| E-15 | 印 | src/services/craft-stage/stage-bases.ts:STATS_100・src/services/craft-stage/stage-props.ts:implicitRows・src/services/htc/client-100-bases.ts:CHARM・src/services/htc/implicits-100.ts:(頭)・src/services/htc/patch.ts:s100 ほか 2 |
| E-15a | 印 | src/services/craft-stage/stage-core.ts:magnitudeTagOfMod・src/services/simulator/paste/item-text.ts:tag |
| E-16 | 印 | scripts/audit-poe2db-tags.mjs:now・src/services/htc/patch.ts:loadHtcPatch |
| E-17 | 印 | src/vendor/poe2htc/engine/pool.ts:occupiedFamiliesOf |
| E-18 | 印 | src/services/craft-stage/spec/judge.ts:stateBlock・src/services/craft-stage/spec/judge.ts:modlessBlock |
| E-18a | 印 | scripts/build-waystone-bases.mjs:(頭)・src/services/craft-stage/engine.ts:(頭)・src/services/htc/genesis-pools.ts:(頭)・src/services/htc/genesis-pools.ts:FRAGMENTED・src/services/htc/patch.ts:applyExtras ほか 5 |
| E-18b | 印 | src/services/craft-stage/run-plan.ts:freshItem・src/services/craft-stage/run-plan.ts:item・src/services/craft-stage/spec/judge.ts:targetBlock・src/services/craft-stage/spec/judge.ts:startRarityOf・src/views/simulator/tree/tree-jewel-lock.ts:(頭) ほか 1 |
| E-18c | 印 | src/services/craft-stage/run-plan.ts:freshItem・src/services/craft-stage/run-plan.ts:item・src/services/craft-stage/spec/judge.ts:targetBlock・src/services/craft-stage/spec/judge.ts:RARE_START_BASES・src/services/craft-stage/spec/judge.ts:startRarityOf ほか 8 |
| E-18d | 印 | src/services/items/base-catalog.ts:UNIQUE_ONLY |
| E-18e | 印 | scripts/build-base-art-from-client.mjs:want・src/services/craft-stage/apply-currency.ts:applyCurrency・src/services/craft-stage/spec/judge.ts:noIlvl・src/services/craft-stage/stage-core.ts:hasQuality・src/services/htc/client-100-bases.ts:TABLET_ART ほか 8 |
| E-18f | 印 | scripts/build-htc-price-keys-from-client.mjs:CURRENCY・src/services/craft-stage/apply-currency.ts:applyInner・src/services/craft-stage/apply-tablet.ts:(頭)・src/services/craft-stage/apply-tablet.ts:TABLET_INFUSER_OUTCOMES・src/services/craft-stage/stage-props.ts:uses ほか 6 |
| E-18g | 印 | scripts/_waystone-check-entry.ts:(頭)・scripts/build-waystone-bases.mjs:(頭)・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-waystone.mjs:(頭)・scripts/check-waystone.mjs:want ほか 10 |
| E-18h | 印 | scripts/check-waystone.mjs:want・src/services/craft-stage/apply-waystone.ts:(頭)・src/services/craft-stage/apply-waystone.ts:WAYSTONE_REWARDS・src/services/craft-stage/apply-waystone.ts:waystoneRewardsOf・src/views/craft-stage/StageHistory.vue:rewardDiff ほか 1 |
| E-18i | 印 | scripts/check-waystone.mjs:want・src/services/craft-stage/aim-odds.ts:omenSets・src/services/craft-stage/apply-currency.ts:way・src/services/craft-stage/apply-waystone.ts:(頭)・src/services/craft-stage/apply-waystone.ts:grantsReward ほか 11 |
| E-18j | 印 | scripts/_waystone-check-entry.ts:(頭)・scripts/build-waystone-bases.mjs:(頭)・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-waystone.mjs:(頭)・scripts/check-waystone.mjs:v ほか 6 |
| E-19 | 印 | src/services/mods/corruption.ts:corruptionRowsFor |
| E-20 | 印 | src/services/craft-stage/spec/types.ts:CurrencySpec |
| E-20a | 印 | src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/key.ts:SET_PREFIX・src/services/craft-stage/spec/action-class.ts:(頭)・src/services/craft-stage/spec/basis.ts:(頭)・src/services/craft-stage/spec/run-spec.ts:k ほか 5 |
| E-21 | 印 | src/services/craft-stage/apply-mark.ts:markBlock・src/services/craft-stage/spec/judge.ts:limitBlock |
| E-22 | 印 | src/services/craft-stage/spec/basis.ts:removalOf・src/services/craft-stage/spec/parts.ts:Remove |
| E-22a | 印 | src/services/craft-stage/spec/basis.ts:removalOf・src/services/craft-stage/spec/essence-specs.ts:resolveEssence・src/services/craft-stage/stage-draw.ts:rem・src/services/simulator/tree/tree-goal-flux.ts:ids・src/state/for-share/craft-stage-help-mods.ts:essence100Lines ほか 1 |
| E-23 | 印 | src/services/craft-stage/stage-core.ts:skip |
| E-24 | 印 | scripts/analysis/absent-amulet-ev.mjs:capOf・scripts/analysis/pariah-mask-ev.mjs:capOf・scripts/analysis/runic-fork-ev.mjs:capOf・scripts/analysis/sacred-focus-ev.mjs:capOf・scripts/analysis/split-amulet-ev.mjs:capOf ほか 1 |
| E-25 | 印 | src/services/craft-stage/held-odds.ts:sides・src/services/craft-stage/spec/basis.ts:(頭)・src/services/craft-stage/spec/basis.ts:Removal・src/services/craft-stage/spec/basis.ts:removalOf・src/services/craft-stage/spec/basis.ts:BoneSlot ほか 9 |
| E-26 | 印 | src/services/craft-stage/apply-currency.ts:SANCTIFIED_REASON・src/services/craft-stage/spec/judge.ts:stateBlock・src/services/craft-stage/spec/judge.ts:sanctifiedReason |
| E-26a | 印 | src/services/craft-stage/spec/judge.ts:stateBlock |
| E-26b | 印 | src/services/craft-stage/spec/judge.ts:itemStateBlock・src/services/craft-stage/spec/judge.ts:lockedStateBlock |
| E-27 | 印 | src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/omen-layer.ts:OMEN_EXCLUSIVE・src/services/craft-stage/spec/omen-layer.ts:omensOfKind・src/services/craft-stage/spec/types.ts:OmenSpec・src/services/simulator/tree/tree-hands.ts:CATALYSING ほか 3 |
| E-27a | 印 | src/services/craft-stage/spec/omen-layer.ts:(頭) |
| E-28 | 印 | scripts/ai-tree/_entry.ts:(頭)・src/services/craft-stage/apply-currency.ts:applyInner・src/services/craft-stage/apply-waystone.ts:(頭) |
| E-29 | 印 | scripts/ai-tree/_entry.ts:(頭)・src/services/craft-stage/apply-currency.ts:applyInner |
| E-29a | 印 | src/services/craft-stage/apply-currency.ts:qualityFieldMax |
| E-29b | 印 | src/services/craft-stage/run-plan.ts:StartSpec・src/services/craft-stage/run-plan.ts:startSpecOf・src/services/craft-stage/run-plan.ts:item・src/services/craft-stage/start-place.ts:(頭) |
| E-30 | 印 | scripts/analysis/chaos-same-mod-back.mjs:(頭)・src/services/craft-stage/spec/orb-specs.ts:ORBS |
| E-30a | 印 | src/services/craft-stage/held-odds.ts:it2・src/services/craft-stage/spec/basis.ts:(頭)・src/services/craft-stage/spec/basis.ts:emotionFitsOf・src/services/craft-stage/spec/basis.ts:BoneSlot・src/services/craft-stage/spec/odds.ts:addCands ほか 6 |
| E-31 | 印 | src/services/craft-stage/omens.ts:replacesWhenFull・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/orb-specs.ts:ORB_OMEN_SPECS・src/services/craft-stage/spec/types.ts:Limit ほか 1 |
| E-32 | 印 | scripts/analysis/absent-amulet-ev.mjs:(頭)・scripts/analysis/breach-ring-ev.mjs:(頭)・src/services/craft-stage/spec/basis.ts:catalysingBoost・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/omen-layer.ts:omenWeightOnly ほか 6 |
| E-33 | 印 | src/components/for-share/item/StageItemCard.vue:<template>・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/orb-specs.ts:ORB_OMEN_SPECS・src/services/simulator/tree/tree-frame.ts:rs・src/services/simulator/tree/tree-whittle.ts:(頭) ほか 3 |
| E-34 | 印 | src/services/craft-stage/spec/orb-specs.ts:ORBS |
| E-35 | 印 | server/live/src/ninja/character.ts:RareItem・src/services/craft-stage/apply-vaal.ts:sanctifiedValue・src/services/craft-stage/apply-vaal.ts:applySanctify・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/orb-specs.ts:ORB_OMEN_SPECS ほか 6 |
| E-36 | 印 | src/services/craft-stage/spec/desecrate-specs.ts:ANNUL_SPEC |
| E-37 | 印 | src/services/craft-stage/spec/orb-specs.ts:ORBS |
| E-38 | 印 | src/services/craft-stage/spec/orb-specs.ts:ORBS |
| E-39 | 印 | src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/craft-stage/spec/orb-specs.ts:ORB_OMEN_SPECS・src/services/craft-stage/spec/parts.ts:reroll・src/services/craft-stage/stage-core.ts:rerollableMods |
| E-40 | 印 | scripts/analysis/absent-amulet-ev.mjs:FRAC_KEEP・src/services/craft-stage/apply-currency.ts:forceReason・src/services/craft-stage/apply-force.ts:(頭)・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/orb-specs.ts:ORBS ほか 11 |
| E-41 | 印 | scripts/check-spec-guards.mjs:(頭)・src/services/craft-stage/spec/types.ts:Limit・src/services/craft-stage/stage-core.ts:unfracturable・src/services/craft-stage/stage-core.ts:fractureCandidates・src/services/craft-stage/tier-rank.ts:isDesecratedSource ほか 4 |
| E-42 | 印 | scripts/analysis/absent-amulet-ev.mjs:FRAC_KEEP・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/orb-specs.ts:ORBS・src/services/craft-stage/spec/types.ts:Limit・src/services/simulator/sim-odds.ts:PATH_CAP ほか 2 |
| E-43 | 印 | scripts/build-base-art-from-client.mjs:rmSync・scripts/build-blood-mods-100.mjs:(頭)・scripts/build-client-100-hover.mjs:NOT_IN_GAME・scripts/build-marks-db-100.mjs:(頭)・src/components/for-share/mod-list/stage-mod-list-look.ts:bloodWeightNote ほか 23 |
| E-43a | 印 | src/services/craft-stage/apply-mark.ts:(頭)・src/services/craft-stage/apply-mark.ts:MarkRow・src/services/craft-stage/apply-mark.ts:MarkRules・src/services/craft-stage/apply-mark.ts:markRules・src/services/craft-stage/mark-help.ts:(頭) ほか 5 |
| E-50 | 印 | src/services/craft-stage/apply-essence.ts:infiniteChoices・src/services/craft-stage/apply-essence.ts:essenceTierVerdict・src/services/craft-stage/spec/judge.ts:free・src/state/for-share/craft-stage-help-mods.ts:sp |
| E-51 | 印 | scripts/analysis/runic-fork-ev.mjs:(頭)・scripts/analysis/sacred-focus-ev.mjs:(頭)・src/services/craft-stage/apply-essence.ts:essenceMods・src/services/craft-stage/spec/basis.ts:Removal・src/services/craft-stage/spec/basis.ts:removalOf ほか 8 |
| E-52 | 印 | src/services/craft-stage/spec/essence-specs.ts:ABYSS_ESSENCE_SPEC・src/services/craft-stage/spec/parts.ts:addEssence・src/services/craft-stage/spec/types.ts:Action・src/services/craft-stage/stage-core.ts:hasAbyssMark・src/services/simulator/sim-engine/outcomes.ts:rollStep ほか 1 |
| E-53 | 印 | src/services/craft-stage/spec/desecrate-specs.ts:BONE_POOLS |
| E-55 | 印 | src/services/craft-stage/spec/essence-specs.ts:ESSENCE_SPEC |
| E-56 | 印 | src/services/craft-stage/apply-essence.ts:EssenceTierVerdict・src/services/craft-stage/apply-essence.ts:essenceTierVerdict・src/services/simulator/tree/tree-ess-clash-arrive.ts:(頭)・src/services/simulator/tree/tree-ess-clash-carry.ts:(頭)・src/services/simulator/tree/tree-ess-clash.ts:(頭) ほか 7 |
| E-57 | 印 | src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/fixed-lines.ts:(頭)・src/services/simulator/paste/item-text-hybrid.ts:(頭) |
| E-60 | 印 | src/services/craft-stage/apply-currency.ts:forceReason・src/services/craft-stage/apply-force.ts:applyForce・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/simulator/tree/tree-hit-way.ts:(頭)・src/services/simulator/tree/tree-judge-keys.ts:needsDesecrated ほか 3 |
| E-60c | 印 | src/services/simulator/sim-engine/start-fracture.ts:flagOf・src/web/release-flags.ts:RELEASED |
| E-61 | 印 | src/services/craft-stage/held-odds.ts:sp・src/services/craft-stage/omens.ts:omenNoteOf・src/services/craft-stage/spec/basis.ts:BoneSlot・src/services/craft-stage/spec/parts-unrevealed.ts:unrevealedPlan・src/services/craft-stage/spec/parts-unrevealed.ts:addUnrevealed ほか 1 |
| E-62 | 印 | src/services/craft-stage/apply-force.ts:otherworldlyOnly・src/services/craft-stage/spec/desecrate-specs.ts:REVEAL_SPEC・src/services/craft-stage/spec/parts-unrevealed.ts:drawOffers・src/services/craft-stage/tier-rank.ts:isAnyLevelMod・src/services/craft-stage/tier-rank.ts:isDesecratedSource ほか 3 |
| E-63 | 印 | scripts/build-htc-price-keys-from-client.mjs:BONES・scripts/check-all.mjs:POE2DB_TRIGGERS・scripts/check-waystone.mjs:(頭)・scripts/check-waystone.mjs:tier・src/services/craft-stage/apply-force.ts:anyLevel ほか 12 |
| E-64 | 印 | src/services/craft-stage/spec/desecrate-specs.ts:BONE_SPECS・src/vendor/poe2htc/engine/probability.ts:desecrationBoneFor |
| E-65 | 印 | scripts/_mark-floor-probe.test.ts:(頭)・src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/spec/basis.ts:BoneSlot・src/services/craft-stage/spec/desecrate-specs.ts:MARK_FLOOR_RATIO・src/services/craft-stage/spec/desecrate-specs.ts:markFloorOf ほか 7 |
| E-66 | 印 | src/services/craft-stage/spec/desecrate-specs.ts:FACTION_TARGET・src/services/craft-stage/spec/omen-layer.ts:FACTION_TAG |
| E-67 | 印 | src/services/craft-stage/apply-currency.ts:omensFor・src/services/craft-stage/omens.ts:spec・src/services/craft-stage/spec/omen-layer.ts:omensOfKind・src/services/craft-stage/spec/run-spec.ts:used・src/services/craft-stage/spec/types.ts:OmenSpec ほか 2 |
| E-68 | 印 | src/services/craft-stage/spec/basis.ts:removalOf・src/services/craft-stage/spec/desecrate-specs.ts:faction・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY・src/services/simulator/tree/tree-keep.ts:isLightAnnul・tests/omen-layer.test.ts:(頭) |
| E-69 | 印 | src/services/craft-stage/aim-odds.ts:same・src/services/craft-stage/apply-desecrate.ts:offeredMods・src/services/craft-stage/spec/desecrate-specs.ts:REVEAL_SPEC・src/services/craft-stage/spec/desecrate-specs.ts:faction・src/services/craft-stage/spec/omen-keys.ts:OMEN_KEY |
| E-69a | 印 | src/services/craft-stage/spec/desecrate-specs.ts:PUTREFY |
| E-70 | 印 | scripts/analysis/pariah-mask-ev.mjs:scraps・scripts/analysis/sacred-focus-ev.mjs:scraps・src/services/craft-stage/apply-act.ts:QUALITY_STEP_ITEM_ROLLS |
| E-70a | 印 | src/services/craft-stage/apply-extra.ts:cap・src/services/craft-stage/spec/essence-specs.ts:resolveEssence・src/services/craft-stage/spec/essence-specs.ts:fractured・src/services/htc/quality.ts:ABSOLUTE_MAX_QUALITY・src/state/for-share/craft-stage-help-mods.ts:essence100Lines ほか 4 |
| E-71 | 印 | src/services/craft-stage/apply-essence.ts:isQualityCapMod・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/other-specs.ts:CATALYST_SPECS・src/services/craft-stage/stage-core.ts:catalystQualityApplies・src/services/tutorial/quiz-tutorials.ts:rule ほか 2 |
| E-71a | 印 | src/services/craft-stage/spec/parts.ts:CATALYST_ROLLS |
| E-72 | 印 | src/services/htc/quality.ts:displayedValue・src/services/tutorial/topic-courses-adv.ts:SPELL_RAW・src/services/tutorial/topic-courses-guide.ts:RAW・tests/engine-rules.test.ts:(頭) |
| E-73 | 印 | src/services/craft-stage/element-convert.ts:hasResOf・src/services/craft-stage/element-convert.ts:convertByTable・src/services/craft-stage/spec/basis.ts:emotionFitsOf・src/services/craft-stage/spec/judge.ts:limitBlock・src/services/craft-stage/spec/other-specs.ts:EMOTION_SPEC ほか 21 |
| E-73a | 印 | src/services/craft-stage/element-convert.ts:convertByTable・src/services/craft-stage/spec/other-specs.ts:FLUX_SPECS・src/services/simulator/paste/item-text-solve.ts:(頭)・src/services/simulator/paste/item-text-solve.ts:STACK_RES・src/services/simulator/paste/item-text-solve.ts:keys ほか 6 |
| E-74 | 印 | src/services/craft-stage/apply-extra.ts:INFUSER_CORRUPT_P |
| E-75 | 印 | scripts/analysis/socket-as-gear-probe.mjs:(頭)・scripts/analysis/socket-as-gear-probe.mjs:byName・scripts/analysis/socket-as-gear-probe.mjs:ok・src/components/for-share/mod-list/rune-on.ts:(頭)・src/services/craft-stage/stage-runes-data.ts:(頭) ほか 3 |
| E-76 | 印 | scripts/_base-full-items.mjs:(頭)・src/services/craft-stage/spec/other-specs.ts:ARTIFICER_SPEC・src/services/craft-stage/stage-runes.ts:socketCapOf |
| E-76a | 印 | src/services/simulator/sim-engine/goal-runes.ts:(頭)・src/services/simulator/sim-engine/start-fracture.ts:free・src/views/daily/daily-show-item.ts:(頭) |
| E-77 | 印 | src/services/craft-stage/augment-rules.ts:IN100・src/services/craft-stage/spec/other-specs.ts:RUNE_SPEC・src/services/craft-stage/stage-runes-data.ts:(頭)・src/services/htc/soul-mods-100.ts:(頭)・tests/bases-100.test.ts:(頭) ほか 3 |
| E-77a | 印 | src/services/craft-stage/augment-bound-100.ts:BOUND_IN_100_EN・src/services/craft-stage/augment-rules.ts:boundIn100・src/services/currency/currency-hover.ts:boundIn100Text・src/services/simulator/tree/tree-rune-held.ts:runeSkip・tests/augment-rules.test.ts:A ほか 1 |
| E-78 | 印 | scripts/build-client-100-bases.mjs:(頭)・scripts/build-client-100-bases.mjs:runemasteredNew・scripts/build-client-100-bases.mjs:runeRows・scripts/build-runeforged.mjs:(頭)・src/components/for-share/item/RuneforgedRows.vue:<template> ほか 6 |
| E-79 | 印 | src/services/craft-stage/apply-extra.ts:dropForesight |
| E-80 | 印 | src/services/craft-stage/aim-odds.ts:AimTarget・src/services/craft-stage/aim-odds.ts:skipA・src/services/craft-stage/any-ele.ts:(頭)・src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/held-odds.ts:heldOdds ほか 3 |
| E-81 | 口 | — |
| E-82 | 印 | scripts/ai-tree/lib/runner.mjs:personSeeds・src/services/htc/rng.ts:mulberry32 |
| E-83 | 印 | src/services/craft-stage/aim-odds.ts:aimChain |
| E-84 | 印 | src/services/craft-stage/stage-tuning.ts:(頭) |
| E-99 | 印 | src/services/simulator/sim-engine.ts:(頭)・src/services/simulator/sim-engine/reforge-outcomes.ts:MarkKey・src/services/simulator/sim-engine/reveal-outcomes.ts:(頭)・src/services/simulator/tree/tree-frame.ts:(頭) |
| E-85 | 印 | src/services/mods/mod-rules.ts:fillShares |
| E-86 | 印 | src/services/craft-stage/held-odds.ts:heldOdds |
| E-87 | 印 | src/services/craft-stage/held-odds.ts:heldAnyOf |
| E-88 | 口 | — |
| E-88a | 印 | src/components/for-share/mod-list/use-held-shares.ts:UNSEEN_SHARE・src/services/craft-stage/held-odds.ts:HeldOdds・src/services/craft-stage/held-odds.ts:withUnseen・tests/held-odds-all/sweep.ts:check |
| E-90 | 印 | scripts/check-ja-terms.mjs:OMEN_NAMES・scripts/check-ja-terms.mjs:pk・src/services/craft-stage/run-plan.ts:stepJa・src/services/htc/essence-key-table.ts:ESSENCE_KEYS・src/services/htc/game-names.ts:jaOfPriceKey |
| E-91 | 口 | scripts/check-ja-terms.mjs:OMEN_NAMES |
| E-92 | 印 | src/services/craft-stage/stage-core.ts:makeStageMod・src/services/simulator/sim-engine/goal-row-blocks.ts:(頭) |
| E-93 | 印 | src/services/htc/game-names.ts:jaOfPriceKey |
| E-100 | 印 | scripts/check-engine-entry.mjs:(頭)・scripts/check-spec-tidy.mjs:(頭)・scripts/check-spec-tidy.mjs:add |
| E-102 | 口 | — |
| E-103 | 口 | — |
| E-104 | 印 | src/services/simulator/start-cost.ts:fourTotal・src/views/simulator/tree/tree-names.ts:sureFracText |
| E-105 | 口 | — |
| E-106 | 印 | src/state/tutorial/craft-lesson.ts:CATALYSING |
| E-107 | 口 | — |
| E-109 | 口 | — |
| E-110 | 口 | — |
| E-111 | 口 | — |
| E-112 | 印 | src/views/simulator/tree/use-goal-shown.ts:it2・src/views/simulator/tree/use-goal-shown.ts:b |
| E-113 | 口 | src/services/craft-stage/engine.ts:(頭)・src/services/craft-stage/mod-swap.ts:(頭)・src/services/simulator/tree/tree-whittle.ts:sameMod・src/views/simulator/tree/tree-whittle-shown.ts:Pair・src/web/release-flags.ts:RELEASED |
| E-95 | 印 | scripts/check-ja-terms.mjs:PENDING・src/services/craft-stage/mod-list.ts:GROUP_JA・src/views/simulator/tree/tree-attach.ts:(頭) |
| E-96 | 印 | src/services/htc/quality.ts:rawValue・src/services/simulator/paste/item-text.ts:spread |
| E-96b | 印 | src/components/for-share/item/base-values.ts:shownModText |
| E-97 | 印 | src/services/craft-stage/stage-core.ts:skip |
| E-98 | 印 | scripts/_base-shelves-entry.ts:(頭)・scripts/build-htc-bases-from-client.mjs:main・scripts/check-base-shelves.mjs:(頭)・src/services/items/base-catalog.ts:k・src/services/items/base-catalog.ts:baseCatalog |
| E-98a | 印 | src/services/craft-stage/spec/omen-words.ts:omenHelp・src/services/craft-stage/spec/use-words.ts:useConditions |

## 紙だけの行 (種類が 印 でコードに印が無い)

無し

## 見張りの無い行 (口・テストや見張りの台本に行の名前の無い印) 92

E-02・E-03・E-03b・E-04・E-05・E-10a・E-11・E-11d・E-11f・E-11g・E-11h・E-11i・E-12・E-14・E-15a・E-17・E-18・E-18d・E-19・E-20・E-21・E-22・E-22a・E-23・E-24・E-26・E-26a・E-26b・E-27a・E-28・E-29・E-29a・E-29b・E-30・E-33・E-34・E-35・E-36・E-37・E-38・E-39・E-42・E-43a・E-50・E-52・E-53・E-55・E-56・E-57・E-60c・E-61・E-64・E-66・E-69・E-69a・E-70・E-71・E-71a・E-74・E-75・E-76・E-76a・E-78・E-79・E-80・E-81・E-82・E-83・E-84・E-99・E-85・E-86・E-87・E-88・E-91・E-92・E-93・E-102・E-103・E-104・E-105・E-106・E-107・E-109・E-110・E-111・E-112・E-113・E-96・E-96b・E-97・E-98a

## コードだけ (紙に無い行の名前)

- 無し
