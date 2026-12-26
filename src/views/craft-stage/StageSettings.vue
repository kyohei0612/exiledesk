<!--
  StageSettings.vue — クラフトステージの設定と操作の欄 (ベース・アイテムレベル・シミュレーターの始め方・白に戻す・1 手戻す・手順の書き出し・取引所)。
  CraftStage.vue から分けた (2026-10-16、500 行の決まり)
-->
<script setup lang="ts">
import { TIER } from "../../state/for-share/tier-word";
import { itemLevelKey } from "../../services/emulator/emu-engine";
import { allMods, inGroup, isWaystone, waystoneBaseOfTier, waystoneTierOf, ITEM_LEVEL_SET, SANCTIFIED_REASON } from "../../services/craft-stage/engine";
import { ARMED_CLASS, useArmed } from "../../utils/use-armed";
import { tr } from "../../i18n/lang";
import { inLesson } from "../tutorial/course-entry";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { computed, ref, watch } from "vue";
import { useStageBase } from "./use-stage-base";
import StageBasePicker from "./StageBasePicker.vue";
import { dailyPage, PAGES_ON, basePage } from "../../state/web-page";
import { openDailyPost } from "../../state/emulator/to-daily";
import { openSimWithItem } from "../../state/for-share/sim-links";
import { craftStage } from "../../state/craft-stage";
import pkg from "../../../package.json";
import HelpTip from "../../components/ui/HelpTip.vue";
import { tradeSkill } from "../../state/emulator/trade-skill";
import type { ModGroup } from "../../services/craft-stage/trade-search";
import { flag } from "../../web/release-flags";
import { stageModText } from "../../components/for-share/item/base-values";
import HomeAppTradeNote from "../../components/for-share/trade/HomeAppTradeNote.vue";

defineProps<{ phone: boolean }>();
const s = craftStage;
const inApp = isTauriRuntime();
/** シミュへ持っていく入口 (M-06)。品があればどの幅・端末でも出す (スマホの端末もシミュでベース・完成の MOD を組める、view F3) */
const TO_SIM_ON = computed(() => s.mode.value === "hand" && !!s.item.value);
/** 「デイリーに投稿 →」(D-10・M-06b、スイッチ emuToDaily)。スマホの幅でも出す。投稿の中のエミュ (D-12) では帯の「この品で投稿へ」と 2 重になるので出さない */
const TO_DAILY_ON = computed(() => s.mode.value === "hand" && !!s.item.value && dailyPage.value?.q !== "post-emu");
const hasMods = computed(() => !!s.item.value && allMods(s.item.value).length > 0);
const { handNoBase, pickSimBase } = useStageBase();
/** 道具の帯のボタン (ゲームの 3 枚ボタン、src/styles/game-ui.css) */
const btn = "g-btn sm";
/**
 * アイテムレベル: よく使う 3 つはボタン、70〜86 は 1 ずつプルダウン (2026-10-18 オーナー「トレードで 78 やら 76 やら 79 やらいろいろある」「45・75・82 だけ出して、70 から 86 は 1 ずつ」)
 */
const ILVLS = [45, 75, 82];
const ILVL_LIST = Array.from({ length: 17 }, (_, i) => 70 + i);
/** 手で打つ画面の聖別済みは、アイテムレベルを灰色で変えられない (2026-10-22 オーナー。エンジンも止める) */
const ilvlLocked = computed(() => s.mode.value === "hand" && !!s.item.value?.sanctified);
/** 今のアイテムレベル (エミュレーターは打った手で変わるのでアイテムの値) */
const curIlvl = computed(() => (s.mode.value === "hand" ? s.item.value?.itemLevel : null) ?? s.itemLevel.value);
/**
 * 変えた時: 打つ前 (手も始めの MOD も無い) とシミュレーターは今まで通り白から。エミュレーターで打ち始めた後は 1 手にして、
 * そのレベルで付かない段の MOD だけ消す (2026-10-18 オーナー「全部やり直しになるのもおかしい」。apply-currency の ilvl:)。続けて変えた分は 1 手にまとめる
 */
function setIlvl(lv: number): void {
  if (lv === curIlvl.value) return;
  if (s.mode.value !== "hand" || (!s.log.value.length && !s.startMods.value.length)) { s.itemLevel.value = lv; s.reset(); return; }
  const last = s.log.value[s.log.value.length - 1];
  if (last && last.out.currency.startsWith(ITEM_LEVEL_SET)) s.undo();
  if (lv !== curIlvl.value) s.use(itemLevelKey(lv));
}
/** アイテムレベルの欄を出さないベース: ジュエル (M-05) と石板 (M-16c、エンジンはアイテムレベルを見ない = E-18e) */
const jewelBase = computed(() => !!s.item.value && (inGroup(s.item.value.cls.category, "jewel") || inGroup(s.item.value.cls.category, "tablet") || isWaystone(s.item.value)));
/** 欄に出すベース (M-16c・M-16d): 石板は古代のインフューザー、ウェイストーンはヴァールで別の種類 / ティアになるので今の品のベース。ほかは選んだベース */
const shownBase = computed(() => (s.item.value && (inGroup(s.item.value.cls.category, "tablet") || isWaystone(s.item.value)) ? s.item.value.base : s.base.value));
/** M-16d ウェイストーンはアイテムレベルの欄の代わりにティア 1〜16 (選ぶとそのティアのウェイストーンを白から = ベースを変えるのと同じ。中身はエンジンの waystoneTierOf・waystoneBaseOfTier) */
const wsTier = computed(() => (s.item.value ? waystoneTierOf(s.item.value) : null));
const WS_TIERS = Array.from({ length: 16 }, (_, i) => i + 1);
function setWsTier(t: number): void { const en = waystoneBaseOfTier(t); if (en && t !== wsTier.value) pickSimBase(en); }
/** JSON をコピー (POE2Tube に渡す / CLI の --prices に使う)。「コピーしました」を 2.5 秒出す知らせは 11-07 に消した (オーナー「こういうのいらん」) */
async function copy(label: string, v: unknown): Promise<void> {
  try {
    await navigator.clipboard.writeText(JSON.stringify(v, null, 2));
  } catch (e) {
    console.warn(`${label}: copy failed`, e);
  }
}
/** 検索に使う MOD (未発現は除く)。並びは stageModGroups と入らなかった MOD の番号 (M-05) で同じ */
const liveMods = (it: NonNullable<typeof s.item.value>) => [...it.prefixes, ...it.suffixes].filter((m) => !m.unrevealed);
/** 手で打つ画面の今のアイテムの MOD 群 (未発現は除く。固定・冒涜も同じ条件で、種類は問わない) */
const stageModGroups = computed<ModGroup[]>(() => {
  const it = s.item.value;
  if (!it) return [];
  return liveMods(it).map((m) => ({ picks: [{ modId: m.modId, minTierIndex: m.tierIndex }] }));
});
/**
 * ベース・アイテムレベル・ソケットも合わせるか (取引所の左の欄。既定はオフ、前の選択を覚える)。
 * 2026-10-14 要望 0ce15a82「条件指定がうまくいっていない、価格を調べるのが難しい」→ オーナー「取引所の横にチェックボックス付けとくか」
 */
const TRADE_BASE_KEY = "exiledesk.stage.tradeWithBase";
const tradeWithBase = ref((() => { try { return localStorage.getItem(TRADE_BASE_KEY) === "1"; } catch { return false; } })());
watch(tradeWithBase, (v) => { try { localStorage.setItem(TRADE_BASE_KEY, v ? "1" : "0"); } catch { /* 覚えられなくても動く */ } });
async function searchStageMods(): Promise<void> {
  const d = s.data.value, it = s.item.value;
  // MOD は各 MOD の段の下限まで、普通 / フラクチャー / 冒涜のどれでも (2026-10-08 オーナー「ティアだけは下限でおｋ」)。
  // ベース・アイテムレベル・ソケットはチェックを入れた時だけ (2026-10-08「ベースからベースレベルからなにから」→ 10-14 選べるように)
  if (!d || !it || !stageModGroups.value.length) return;
  // 後から読む (2026-10-19 スマホ強化: 最初に読む JS を縮める。その画面・カードを出す時に初めて読む)
  const { searchModGroups } = await import("../../services/craft-stage/trade-search");
  // 今の品のレアリティで探す (M-05。前はユニーク以外で、マジックの品でもレアが出た)
  const rarity = (it.rarity === "normal" || it.rarity === "magic" || it.rarity === "rare") ? it.rarity : undefined;
  // ベースの種類と取引所のカテゴリーはいつも入れる (スイッチ tradeBaseType、M-05。チェックはアイテムレベル・ソケットの分)
  const kind = BASE_TYPE ? { kind: { baseType: it.base, cls: it.cls } } : {};
  const r = await searchModGroups(d, { groups: stageModGroups.value, minValues: true, grantedSkill: tradeSkill.value, skipEmpty: true, ...kind, ...(rarity ? { rarity } : {}), ...(tradeWithBase.value ? { exact: { baseType: it.base, ...(jewelBase.value ? {} : { ilvlMin: it.itemLevel }), socketsMin: it.sockets ?? 0 } } : {}) });
  const live = liveMods(it);
  const lost = r.dropped.map((i) => live[i]).filter((m) => !!m).map((m) => stageModText(m, it));
  tradeDropped.value = lost.length ? { texts: lost, none: !r.opened } : null;
}
/**
 * 取引所の条件に当たらず検索に入らなかった MOD (ブラッドの MOD など) をボタンの横に出す。全部が入らない時は空の検索を開かない
 * (M-05。オーナー 12-16「今のMOD取引所検索が機能してない」: ブラッドの MOD 1 つだけの短剣で空の検索が開いた。v1.0.12 で本番、スイッチ tradeDropNote は 12-18 に道を片付けた、G-56)。品が変わったら消す
 */
const tradeDropped = ref<{ texts: string[]; none: boolean } | null>(null);
/** 取引所の検索にベースの種類とアイテムカテゴリーをいつも入れる (M-05、スイッチ tradeBaseType。オーナー 12-17「ベースまで足す」) */
const BASE_TYPE = flag("tradeBaseType");
watch(() => s.item.value, () => { tradeDropped.value = null; });
/** M-16 白に戻す (2 回押し。ジュエルは MOD なしのマジックへ = M-16b、中身は state の reset。2026-10-10 動きの揃え 7: utils/use-armed.ts) */
const resetArm = useArmed();
function armReset(): void {
  if (resetArm.arm()) s.reset();
}
</script>

<template>
  <!-- 設定と操作 -->
  <!-- data-craft-top: クラフトの位置 (「クラフトへ」とベースを選んだ後はここの外枠の少し上。2026-10-10 オーナー「ベースの上枠の外枠から少し上空けた位置が心地いい」) -->
  <section v-if="!s.replay.value && s.mode.value !== 'tutorial' && !inLesson" data-stage-settings data-craft-top data-rec-part="settings" class="g-panel mb-4 scroll-mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2 py-1 text-[12px]">
    <!-- ベース (押すと種類 → ベースのカードが開く。StageBasePicker.vue) -->
    <StageBasePicker :base="shownBase":data="s.data.value" :unpicked="s.mode.value === 'hand' && handNoBase" :page="PAGES_ON" @pick="pickSimBase" @open-page="s.hold(null); basePage = true" />
    <span v-if="!(s.mode.value === 'hand' && handNoBase) && !jewelBase" class="flex items-center gap-1" :class="ilvlLocked && 'cursor-not-allowed opacity-50 [&_*]:pointer-events-none'" :title="ilvlLocked ? SANCTIFIED_REASON() : undefined">
      <span class="mr-1 whitespace-nowrap text-[12px] text-[var(--exile-color-text-secondary)]">{{ phone ? "iLv" : tr("アイテムレベル", "Item Level") }}</span>
      <button :data-ui="`stage-settings-ilvl=${lv}`" v-for="lv in ILVLS" :key="lv" type="button" class="g-tab !min-h-[30px] !px-3 tabular-nums max-md:!min-h-10" :class="curIlvl === lv ? 'on' : ''" :disabled="ilvlLocked" @click="setIlvl(lv)">{{ lv }}</button>
      <select data-ilvl-select :disabled="ilvlLocked" class="h-[30px] cursor-pointer rounded border bg-black/60 px-1.5 tabular-nums max-md:h-10" :class="ILVLS.includes(curIlvl) ? 'border-white/15 text-white/60' : 'border-amber-300/70 text-amber-100'" :value="ILVLS.includes(curIlvl) ? '' : curIlvl" :aria-label="tr('アイテムレベル (70〜86)', 'Item level (70–86)')" @change="setIlvl(Number(($event.target as HTMLSelectElement).value))">
        <option value="" disabled>{{ tr("70〜86", "70–86") }}</option>
        <option v-if="!ILVLS.includes(curIlvl) && !ILVL_LIST.includes(curIlvl)" :value="curIlvl">{{ curIlvl }}</option>
        <option v-for="lv in ILVL_LIST" :key="lv" :value="lv">{{ lv }}</option>
      </select>
    </span>
    <label v-if="s.mode.value === 'hand' && !handNoBase && wsTier != null" data-waystone-tier class="flex items-center gap-1" :title="tr('ティアを変えると、そのティアのウェイストーンを白から (ベースを変えるのと同じ)', 'Changing the tier starts that tier\'s waystone from Normal (same as changing the base)')">
      <span class="mr-1 whitespace-nowrap text-[12px] text-[var(--exile-color-text-secondary)]">{{ tr("ティア", "Tier") }}</span>
      <select data-ui="stage-settings-ws-tier" class="h-[30px] cursor-pointer rounded border border-white/15 bg-black/60 px-1.5 tabular-nums max-md:h-10" :value="wsTier" @change="setWsTier(Number(($event.target as HTMLSelectElement).value))">
        <option v-for="t in WS_TIERS" :key="t" :value="t">{{ t }}</option>
      </select>
    </label>
    <template v-if="s.mode.value === 'hand' && !handNoBase">
    <!-- 白に戻すは 1 手戻すでは戻せないので 2 回押し (2026-10-08 完成判定: 9 手分が確認無しで消えた) -->
    <button type="button" data-rec="reset" :class="resetArm.is() ? ARMED_CLASS : btn" :disabled="!s.log.value.length && !s.startMods.value.length && !s.startPlaced.value" @click="armReset">{{ resetArm.is() ? tr("もう一度押すと白に戻す", "Click again to reset") : tr("白に戻す", "Reset") }}</button>
    <button type="button" data-rec="undo" :class="btn" :disabled="!s.log.value.length && !s.startMods.value.length" :title="tr('R / Ctrl+Z (まだ打っていない時は始めの MOD を 1 つ外す)', 'R / Ctrl+Z (before any use, removes one starting mod)')" @click="s.undo()">{{ tr("1 手戻す", "Undo") }}</button>
    <!-- 今のベースとアイテムレベルで白紙のクラフトの道 (ツリー) へ (開発版だけ、10-22 オーナー「全部のベースで使える」案 1) -->
    <!-- 持っているアイテムをそのままシミュへ (MOD を全部その段以上の完成の狙いに、フラクチャー済みは ✦ の印のまま。2026-10-26 夜オーナー「忍者コピーに似てる」、印は 10-27、スイッチ emuToSim) -->
    <button v-if="TO_SIM_ON && s.item.value" type="button" data-sim-from-stage :class="btn" :title="tr(`このアイテム (ベース・アイテムレベル・付いている MOD 全部) をシミュレーターへ。MOD はその${TIER}以上の完成の狙いに入る`, 'Send this item (base, item level and all its mods) to the simulator. Its mods become final targets at that tier or better')" @click="void openSimWithItem(s.item.value)">{{ tr("シミュレーターへ →", "To the simulator →") }}</button>
    <!-- 今の品をデイリーのクラフトボックスの投稿へ (確かめの画面へ直行。MOD が 1 つ以上で押せる。D-10・M-06b、スイッチ emuToDaily) -->
    <button v-if="TO_DAILY_ON" type="button" data-daily-from-stage :class="btn" :disabled="!hasMods" :title="hasMods ? tr('このアイテムをデイリーのクラフトボックスに投稿する (確かめの画面へ)', 'Post this item to the Daily craft box (opens the confirm screen)') : tr('MOD を付けると押せる', 'Add mods first')" @click="openDailyPost()">{{ tr("デイリーに投稿 →", "Post to Daily →") }}</button>
    <button data-ui="stage-settings-video" v-if="inApp" type="button" :class="btn" class="max-md:hidden" :disabled="!s.log.value.length" :title="tr('打った手を 16:9 の撮影用画面で 1 手ずつ再生 (Space 再生 / ← → 1 手 / Esc 閉じる)', 'Replay each step on a 16:9 recording screen (Space play / ← → step / Esc close)')" @click="s.hold(null); s.video.value = { from: 0, autoplay: false, controls: true }">{{ tr("動画モード", "Video mode") }}</button>
    <span class="ml-auto flex flex-wrap items-center gap-1.5">
      <button data-ui="stage-settings-plan-json" v-if="inApp" type="button" :class="btn" class="max-md:hidden" :disabled="!s.log.value.length" :title="tr('今までの手を手順 JSON に (同じ seed なので craft-stage-run.mjs に流すと同じ結果)', 'Steps so far as plan JSON (same seed, so craft-stage-run.mjs gives the same result)')" @click="copy(tr('手順 JSON', 'plan JSON'), s.plan())">{{ tr("手順 JSON", "Plan JSON") }}</button>
      <button data-ui="stage-settings-result-json" v-if="inApp" type="button" :class="btn" class="max-md:hidden" :disabled="!s.log.value.length" :title="tr('POE2Tube に渡す結果 JSON (今の相場の値段で)', 'Result JSON for POE2Tube (at current market prices)')" @click="copy(tr('結果 JSON', 'result JSON'), s.result(pkg.version))">{{ tr("結果 JSON", "Result JSON") }}</button>
      <button data-ui="stage-settings-price-json" v-if="inApp" type="button" :class="btn" class="max-md:hidden" :title="tr('craft-stage-run.mjs の --prices に渡す相場 (高貴建て)', 'Market prices for craft-stage-run.mjs --prices (in Exalted)')" @click="copy(tr('相場 JSON', 'price JSON'), s.prices())">{{ tr("相場 JSON", "Price JSON") }}</button>
      <!-- 今のアイテムの MOD 群を取引所 (JP) で (シミュレーションと同じ trade-search.ts。2026-10-07 オーナー「ステージでも同じエンジンで実装しておｋ」) -->
      <label class="flex cursor-pointer items-center gap-1 text-[12px] text-[var(--exile-color-text-secondary)]" :title="BASE_TYPE ? tr('取引所の検索にアイテムレベル・ソケットも入れる (外してもベースとアイテムカテゴリーは入る)', 'Also match item level and sockets on trade (base and item category are always included)') : tr('取引所の検索にベース・アイテムレベル・ソケットも入れる (外すと MOD だけで探す)', 'Also match base, item level and sockets on trade (off = mods only)')"><input data-ui="stage-settings-trade-base" v-model="tradeWithBase" type="checkbox" />{{ BASE_TYPE ? tr("レベル・ソケット含め", "Include level & sockets") : tr("ベース検索含め", "Include base") }}</label>
      <button type="button" data-rec-part="trade-search" :class="btn" :disabled="!stageModGroups.length" :title="tradeWithBase ? tr(`今のアイテムに付いている MOD の組み合わせで取引所 (JP) を開く (ベース・アイテムレベル・ソケット・${TIER}の下限まで)`, 'Open the trade site with this item’s mods (base, item level, sockets and minimum tiers included)') : tr(`今のアイテムに付いている MOD の組み合わせで取引所 (JP) を開く (${TIER}の下限まで、ベースは問わない)`, 'Open the trade site with this item’s mods (minimum tiers, any base)')" @click="searchStageMods">{{ tr("今の MOD を取引所で検索 ↗", "Search these mods on trade ↗") }}</button>
      <span v-if="tradeDropped" data-trade-dropped class="max-w-[24rem] text-[11px] leading-snug text-amber-200/85">{{ tradeDropped.none ? tr("取引所に条件の無い MOD だけなので開きませんでした: ", "Not opened: none of these mods can be searched on trade: ") : tr("検索に入らなかった MOD (取引所に条件が無い): ", "Left out of the search (no trade filter): ") }}{{ tradeDropped.texts.join(tr("、", ", ")) }}</span>
      <!-- 検索の仕組みのヒント (2026-10-14 要望 0ce15a82 の返事と同じ中身。オーナー「? でヒント出しておくか取引所の横とかに」) -->
      <HelpTip :text="tr('同じ MOD なら普通・冒涜・フラクチャーどの付き方でも引っかかります。全部の MOD が揃った物はほぼ無いので、取引所で MOD の行のチェックを外して似た物を探すと相場が見やすいです', 'Each mod matches whether it is normal, desecrated or fractured. Items with every mod rarely exist, so untick some mod lines on the trade site to find similar items and see prices')" />
    </span>
    <HomeAppTradeNote />
    </template>
  </section>
</template>
