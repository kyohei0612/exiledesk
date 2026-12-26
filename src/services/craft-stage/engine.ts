/**
 * engine.ts — エンジンの核の入口 (2026-10-20 オーナー「エンジンの核」。案は docs/org/emulator/notes/engine-entry.md)。
 *
 * どの画面 (エミュ・シミュ・チュートリアル・解析君) も、MOD の置き場・重み・段・文、カレンシーとお告げの効果、確率、品質・聖別の式をここから取る (自前の表・式・重みの足し算を作らない)。
 * 画面はエンジンの関数を何でも直接呼んでよい (オーナー 10-25 夜)。ここはよく使う名前の束 (中身は元のファイル)。どこからも使われない名前は 10-26 に外した。
 * シミュだけ・エミュだけの物は 2026-10-26 にエンジンから出した (オーナー「全部それシミュに渡して削除してくれ」): src/services/simulator/sim-engine.ts・sim-engine/、
 * src/services/emulator/emu-engine.ts・emu-engine/。エンジン (craft-stage) はそれらを読まない (見張り check-engine-entry の C)。型は export type、関数は名前ごとに並べ、
 * `export *` の束ねを作らない (ワーカーのバンドルに要らない物を引き込まないため)。
 */

// 形 (型)
export type { StageItem, StageMod, StageSide, StageApply } from "./types";
export type { PlayedStep, StartSpec } from "./run-plan";
export type { PlacedMod } from "./start-place";
export type { CraftStagePlan } from "./contract";
export type { PatchData, Mod } from "../../vendor/poe2htc/engine/types";
export type { Force } from "./stage-core";
export type { PobBlock } from "./stage-pob";

// アイテムを作る・打つ
export { freshItem, startFrom, startSpecOf, playPlan, splitOmens } from "./run-plan";
export { placedOf } from "./start-place";
// omensAllowedFor = その手に付けられるお告げ (骨には後の発現の反響も)
// useReason = その手が今打てない理由 (打てるなら null。乱数で決まる物は打てる扱い。クラフト台とシミュの棚の同じ判定)
export { applyCurrency, kindOf, omensFor, omensAllowedFor, qualityCapOf, useReason } from "./apply-currency";
export { revealOffers, unrevealedOf, unrevealedCount } from "./apply-desecrate";
// revealPool = 今の未発現の枠の発現に出うる MOD と段 (シミュの発現の MOD の窓の灰色、S-38)
export { revealPool } from "./spec/parts-unrevealed";
// そのお告げを今掛けられるか (掛けると打てない・意味が無いお告げの理由。棚のお告げの欄の灰色、棚は共通の部品なので核)
export { omenBlock } from "./omen-block";

// アイテムの今を読む
export { allMods, listOf, room, limitOf, effectiveCls, hasQuality, maxQualityOf, catalystOf, SIDES, sideOfMod, unfracturable } from "./stage-core";
// その種類のカタリストをこの品に打つ時の今の % と入る上限 (何 % まで入るか)
export { catalystRoom } from "./stage-core";
// カタリストの品質が効く品か・品質があるか・神で値が変わる MOD・両側の空きの数
export { catalystQualityApplies, hasCatalystQuality, rerollableMods, openSlots } from "./stage-core";
// 削減のお告げの的 (MOD レベルの一番低い物、未発現は 1)
export { whittleTargets, whittleLevel } from "./apply-currency";
export { isQualityCapMod, essenceKeyForTier, craftedLimitOf, astridsFor, ASTRID_EN } from "./apply-essence";
// MOD を段から作る (数値の決め方は rng)・アイテムに MOD を足した形 (withMod)・MOD を 1 つ外した形 (without)・そのカタリストがその MOD を伸ばすか
export { makeStageMod, withMod, without, catalystBoosts } from "./stage-core";
// 2 行の MOD (エッセンス・合金) の値の無い固定の行 (「+1 to Level of all Spell Skills」) を 1 点の段の幅に足した写しと、写しから元へ戻す口 (E-57。シミュの貼り付けの解き方の池)
export { fixedLinesOf, withFixedLines, realOfFixed, type FixedLine } from "./fixed-lines";
// ソケットの上限・白の時からあるソケットの数 (規格外。エミュの新品とツリーのスタートが同じ数で始める)
export { socketCapOf, baseSocketsOf, withBaseSockets } from "./stage-runes";
export { dpsText } from "./stage-pob";
export { DEF } from "./defence";

// 置き場・重み・段
export { loadHtcPatch, htcBaseInfo } from "../htc/patch";
// 創生の樹の MOD・出る部位とベース (E-18a)
export { isGenesisTreeMod, genesisCategory, genesisBaseOk } from "../htc/genesis-pools";
export { candidates } from "./stage-core";
export { modTierWeight, CRAFTED_SOURCES, familiesOf } from "../../vendor/poe2htc/engine/pool";
export { CURRENCY_FLOOR } from "../../vendor/poe2htc/engine/types";
// 段の下限 (カオスを含む。CURRENCY_FLOOR にカオスは無い)
export type { Strength as OrbStrength } from "./spec/orb-specs";
export { orbFloor } from "./spec/orb-specs";
export { familyBlocked, occupiedKeysOf } from "../mods/mod-rules";
// MOD の一覧の行 (段に数の tier)
export type { ListRow, ListTier, ModGroup } from "./mod-list";
export { isEssenceGroup } from "./mod-list";
export { modListFor } from "./mod-list";
// 行の引き (行の id か段の modId)・白の品に自然に付く割合・同じ MOD の id か・データにあるか・「その段以上」の値の幅の文 (12-11 デイリー・エミュの頼み)
export { rowOfModId, sideShareOf, modKnown, aimRangeText } from "./mod-list";
// 行のうちその MOD の段・行の段 → MOD と段の番号・行の MOD の id の組・行にその MOD があるか・一番上の段・アイテムレベルで付く一番上の段・MOD ごとの段・品の MOD の今の段・エッセンスで付く段と一般 MOD のティアの当たり (12-11 シミュ・デザインの頼み)
export { tiersOfMod, tierIdOf } from "./mod-list";
export { rowModIds, rowHasModId, rowTopTier, rowTierAtIlvl, rowTiersByMod, stageTierOf, essenceTierOf, essenceTierSpan, type EssenceTierSpan } from "./mod-list-rows";
export { previewUse } from "./use-preview";
export { tierDisplayRanges } from "../mods/stat-scale";
export { inGroup } from "../mods/item-classes";
export { classLabel } from "../items/base-catalog";

// 1 手の確率 (addHitOdds = 1 回で狙いが付く割合、fractureHit = フラクチャーの当たり)
export type { OddsTarget } from "./spec/odds";
export { addOddsBySpec, addHitOdds, hitShare, fractureHit } from "./spec/odds";
export type { RouteKind, Grade as RouteGrade, Grade } from "./route-race";
// スパムの道の打ち手 (増強・カオス・高貴の 1 人分。シミュの spam-counts とエミュのスパムシミュが同じ打ち方)
export { routeRun, routeKey, GRADE_KEY, ROUTE_DEFS, ROUTE_FROM_STEP, ROUTE_ORDER, routeStepKey, type RouteDef, type RouteStepDef, type RouteStepId } from "./route-race";
// スパムの道を使えない理由 (日英) と、今のアイテムから始められるか (レア・コラプトでない・MOD あり)
export { routeOff, routeFromBlock, routeOffKey, routeFromBlockKey, routeOffText, type RouteOffKey } from "./route-race";
// 解析君の頼み (K4): 系統の塞ぎ・古の骨の段の下限・発現の手 (候補の数は REVEAL_SPEC.actions の reveal.offers)
export { occupiedFamiliesOf } from "../../vendor/poe2htc/engine/pool";
export { ANCIENT_BONE_FLOOR } from "../../vendor/poe2htc/engine/probability";
export { REVEAL_SPEC } from "./spec/desecrate-specs";
// 紋章から打つ骨の段の下限 (E-65 = 消された元の MOD のレベル × 0.4 の四捨五入 + 1。説明の文もここから引く)
export { markFloorOf } from "./spec/desecrate-specs";
// 指名で付ける手の鍵 (force:<modId>|<段>|<印>。印 n = 普通・f = フラクチャー・e = エッセンス・d = 冒涜)
export type { ForceFlag } from "./apply-force";
export { forceKey, startForceOf } from "./apply-force";
// 指名の手が付けられない理由と、それが付け方のせいか (始めの状態の窓も同じ鍵で聞く、M-19)
export { forceReason } from "./apply-currency";
// 持った瞬間の % (クラフト台の MOD 一覧と同じ) と狙う
export type { HeldOdds } from "./held-odds";
export { heldOdds, heldAnyOf, aimTierKey } from "./held-odds";
export type { AimTarget, AimCombo, AimOdd, AimHitOpts } from "./aim-odds";
// aimHits = その MOD が狙い (段の番号以上) に当たるか (sameText = 同じ系統で文も同じ別の modId も当たり)
export { aimCombos, aimChain, aimDone, hits as aimHits, sameAimTarget } from "./aim-odds";
// aimHeldIn = 品の MOD に狙いが付いているか (「いずれかの元素耐性」n 番は当たる元素耐性が n 個、S-10h ②)
export { aimHeldIn } from "./aim-odds";
// 「いずれかの元素耐性」に数える系統・MOD か・同じ部位の火・冷気・雷の modId (E-80)。MOD の一覧で数えない設定は modListFor の withoutAnyEle
export { ANY_ELE_FAMILIES, anyEleMod, anyEleIds } from "./any-ele";
export type { ModListOpts } from "./mod-list";
// 1 手の費用 (カレンシー + お告げ、発現は 0) と aimChain の回し方の種類 (画面の「どう回したか」の文を分ける)
export type { AimChainMode } from "./aim-odds";
export { stepCost, aimChainMode } from "./aim-odds";
// 段の換算 (段の番号 ↔ 段の名前の T・狙いが全部付く一番低いアイテムレベル・段の札の文字)
export { tierIndexOf, tierRankOf, minIlvlFor, tierRankLabel, cardTierName, craftedKindOf, isCraftedSource, isDesecratedSource, isAnyLevelMod, isEmotionMod, isAlloyName, type OtherworldlyCls } from "./tier-rank";
export { DESECRATION_EXCLUSIVE_COUNT } from "../../vendor/poe2htc/engine/probability";

// 名簿
export { OMEN_FOR } from "./omens";
// 土台とお告げの層・鍵の読み・手の種類 (2026-11-07 ジン jin-base、jin-base の 1〜5 = E-20a。シミュの木・画面はこれを呼ぶ)
export { parseKey, revealKey, essenceKey, type ParsedKey, type EssenceTier } from "./key";
export { actionClass, actionClassOf, actionClassOfKey, type ActionClass, type ActionName } from "./spec/action-class";
export { FACTION_TAG, OMEN_EXCLUSIVE, omenFor, omenRivals, omenSideOf, omensOfKind, toggleOmen } from "./spec/omen-layer";
export { OMEN_KEY, isOmenKey } from "./spec/omen-keys";
export { addCandidatesOf, addSidesOf, boneSlotOf, removalOf, removeSideOf, type BoneSlot, type Removal } from "./spec/basis";
export { RUNES, runeOf, isRune, runeEffectFor, bondedFor } from "./stage-runes";
export { withRunes, runeIdByName } from "../../vendor/poe2htc/engine/runes";
export { ESSENCE_KEYS } from "../htc/essence-key-table";
// データの表をそのまま (棚の並び・名前。中身は元の JSON、10-25 データの窓口揃え。目録 docs/org/emulator/data-catalog.md)
export { default as PRICE_KEYS } from "../htc/price-keys.json";
export { default as ESSENCE_TABLE } from "../../vendor/poe2htc/data/essences.json";
export { essenceLevelOf } from "../../vendor/poe2htc/optimizer/cost";
export { CATALYSTS } from "../htc/quality";
export { isEmotion } from "./apply-emotion";
export { isShard } from "./apply-act";
export { isGem } from "./stage-bases";
// ルーンフォージ版とルーンワード (E-78、11-08 深夜): 版の一覧 (同じ名前の版が幾つもあれば全部、画面の既定は 1 つ目) とその品のワード (品質・MOD 込み)、ワードと残る防御を伸ばした版 1 つ分 (runeforgedStatsOf、11-09)
export type { Runeforged } from "./stage-runeforged";
export { runeforgedOf } from "./stage-runeforged";
export { runicWardOf, runeforgedStatsOf } from "./stage-props";

// MOD の値の上乗せ (品質・側の効果・聖別) の一覧 (J8、MOD の数字は素の値で出す。画面はこれを呼ぶだけ)
export { modBoostsOf } from "./boosts";

// 使う人が決める設定 (触媒の高貴の品質 1% ごとの倍率・聖別の倍率。null = 既定。打つ処理と確率の表が同じ値を読む)
export type { StageTuning } from "./stage-tuning";
export { stageTuning, setStageTuning, tunedCatalysingMultiplier, CATALYSING_PER_PCT, CATALYSING_OVER_RATIO, defaultWeightOf } from "./stage-tuning";
// 触媒の高貴の既定の倍率 (品質 % → 倍率、式は htc/catalysing-multiplier.ts の 1 本)
export { catalysingMultiplier, CATALYSING_FULL_PCT } from "../htc/catalysing-multiplier";
// 重みしか変えないお告げか・付きうる範囲を変えるお告げだけ
export { omenWeightOnly, reachOmens } from "./spec/omen-layer";
// 説明の文 (日英): お告げの効き方と棚の一言 (spec/omen-words.ts)・カレンシーを打てる条件 (spec/use-words.ts、CurrencySpec の target・limits から)
export { omenHelp, omenTag } from "./spec/omen-words";
export type { Words2 } from "./spec/use-words";
export { useConditions, limitWords, groupWords, essencePartsOf } from "./spec/use-words";
// 重みを推定で埋めた MOD の印 (MOD 一覧の重みの札。一覧は共通の部品なので核)
export { OVERRIDDEN } from "../htc/weight-overrides";
// 聖別の数値の下限・上限 (棚のお告げの下の設定・聖別の帯)
export { SANCTIFY_MIN, SANCTIFY_MAX, sanctifiedValue } from "./apply-vaal";
// 品質の上限と表示値 (データ無しで呼べる。教材の例の数もここから、11-07 チュートリアル係の頼み)
export { BASE_MAX_QUALITY, RAISED_MAX_QUALITY, displayedValue } from "../htc/quality";
export { maxQualityForBase } from "../htc/catalysing-setup";
// 文
export { fillModText } from "../htc/mod-text";
export { tagLabel } from "../mods/tag-ja";

// 乱数 (どの部も同じ乱数)
export { mulberry32, randomSeed } from "../htc/rng";

// エミュの画面が読んでいた物 (2026-10-23 エンジンの仕分け、付け替えの対応表 docs/org/emulator/notes/2026-10-23-emu-import-map.md)
export { RUNE_BY_ID } from "../../vendor/poe2htc/engine/runes";
export { inAny } from "../mods/item-classes";
export { baseCatalog } from "../items/base-catalog";
export { jaOfOmen, boneKindOf, enOfBoneKey } from "../htc/game-names";
export { parseRuneKey, runeNameOf, RUNE_PREFIX } from "./stage-runes";
export { hasExtraCatalyst, stageRuneIds } from "./stage-core";
export { reqOfItem } from "./stage-bases";
export { planSpec } from "./spec/run-spec";
export { aimLabel, groupLabelOf } from "./mod-list";
export type { DamageKind, Defender, Outcome } from "./defence";
export { isSanctifySet, sanctifyChanceAtLeast, sanctifyPreview } from "./apply-vaal";
export { IMPLICIT_SET, isCatalystSet, isQualitySet, QUALITY_CAP, qualityFieldMax, SANCTIFIED_REASON, ITEM_LEVEL_SET } from "./apply-currency";

// シミュ・チュートリアル・解析が読んでいた物 (2026-10-23 エンジンの仕分け、付け替えの対応表 docs/org/emulator/notes/2026-10-23-sim-import-map.md)
export { qualityLabelOf } from "../htc/quality";
export { boostedMod } from "./stage-core";
export { shownTags, TAG_STYLE } from "./mod-list";
export { SHARDS_PER_ORB } from "./apply-act";
// 2 つの品の MOD の入れ替わりを読んで元へ戻す (E-113、木の削減の箱の見本の戻し = シミュの box G20、12-04)
export type { ModSwap } from "./mod-swap";
export { sameStageMod, modSwapsOf, undoModSwaps } from "./mod-swap";
// 同じ MOD の id か・modId の組の引き・of にあって from に無い MOD (同じ modId の見方、12-11 デイリー・シミュの頼み)
export { sameModId, modIdSet, modsMissing } from "./mod-swap";
// 打たずに品の形を作る (印・MOD の並び・ソケット・品質。完成形の品を組む・見せる所、12-11 シミュの頼み)・ヴァールの注入の鍵か (12-11 デザインの頼み)
export { markMods, markModsIn, mapMods, withoutMods, withModsAdded, withModList, withSockets, withQuality, type ModMark } from "./item-shape";
export { isVaalInfuser } from "./apply-extra";
// ウェイストーン (2026-12-26 ジン、E-18g〜E-18j。エミュの画面の頼み = 手渡しの紙 waystone-jin-handoff.md)
export { isWaystone, waystoneRewardsOf, waystoneRewardOf, waystoneTierOf, waystoneBaseOfTier, WAYSTONE_REWARDS, WAYSTONE_REWARD_WORDS, WAYSTONE_VAAL_OUTCOMES, type WaystoneReward, type WaystoneVaalOutcome } from "./apply-waystone";
export { waystoneOnlyOmen } from "./spec/omen-layer";
export { isWaystoneCls, WAYSTONE_CATALOG_ROW, catalogRows } from "../items/base-catalog";
