<!--
  TreeGoalCard.vue — ツリーの枠の左上の「0 完成形の設定」を完成形のアイテム枠で出す形 (前の札 TreeGoalNode の次の形、スイッチ goalCard。TreeGoalNode は 11-02 に消した)。
  10-25 オーナー「ここ完成の時のアイテム枠の表示がいいな そしたら見ながら作れる」: 中身は完成形のアイテム枠 (箱に乗せた時と同じ StageItemCard、
  use-tree の goalItem)。「ベースの所にベースボタン、その下に MOD ボタン」: ベースは名前の帯の右、MOD は MOD の上の区切り線の右に重ねる (枠の外にボタンの列は作らない)。
  見出しの行で畳める (畳んだかは見る人の手元だけ)
-->
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import Icon from "../../../components/ui/Icon.vue";
import StageItemCard from "../../../components/for-share/item/StageItemCard.vue";
import { useGoalShown } from "./use-goal-shown";
import { jaTypeName } from "../../../i18n/item-names-ja";
import { tr } from "../../../i18n/lang";
import { useTree } from "./use-tree";
import { rarityName } from "./tree-names";
import GrantedSkillPick from "../../../components/for-share/trade/GrantedSkillPick.vue";
import { useTreeSearch } from "./use-tree-search";
const ts = useTreeSearch();
import { openEmuWithGoals } from "../../../state/for-share/sim-links";
import { eleDailyOn } from "../../../services/simulator/tree/tree-ele-any";
import TreeTierBulk from "./TreeTierBulk.vue";
import TreeOrbAsk from "./TreeOrbAsk.vue";
import TreeGoalAnyNote from "./TreeGoalAnyNote.vue";
import { flag } from "../../../web/release-flags";
const tierOpen = ref(false);
/** 段を下げた MOD (オーブをどうしますかの注意書きの対象、× で閉じる) */
const orbAsk = ref<string[]>([]);

const t = useTree();
const shown = useGoalShown();
const RGB = "242,210,122";
/** カードは内側を広く作って縮めて出す (MOD の文が 1 行で入る幅。10-25 オーナー「アイテム欄やばいよ」: 幅 260 で 2〜4 文字ずつ折り返していた) */
// 右の列 248px に入るよう全体を縮める (今と同じ折り返しの見え方、10-26 夜オーナー「右側もうちょっと細い方が良いな、3 分の 1 削ってほしい」。前は 0.84 で 372px)
// 列ごと 1.2 倍 (298px、字・MOD の行・ベース / MOD の札も。10-28 夜オーナー「もうちょっと大きく表示したいなみづらい1.2倍くらいかな」「全体横幅もおおきくなるんは承知のうえ」)
const GOAL_SIDE_W = 298;
const CARD_W = 420, ZOOM = (GOAL_SIDE_W - 14) / 420;
/** 枠の中の小さなボタン (g-btn の sm でも幅 70px ほどあり、MOD の文に重なった) */
const PILL = "rounded-md border border-[#c9a45c]/60 bg-gradient-to-b from-[#3a2c14] to-[#1a1309] px-2 text-[13px] font-bold leading-[22px] text-[#f2d27a] shadow-[0_1px_3px_rgba(0,0,0,0.8)] hover:border-[#f2d27a] hover:text-white";
const FOLD_KEY = "exiledesk.tree.goalFolded";
const rarity = computed(() => rarityName(t.goalRarity.value));
const n = computed(() => t.goals.value.length);
/** エミュへ渡す狙い: デイリーの「いずれか」のお題の木は「いずれか」の狙いを渡さない (エミュに「いずれか」は無い、S-10h3 ④。オーナー 11-21「エミュは実装なしでおｋ」) */
const emuGoals = () => (eleDailyOn(t.doc.value) ? t.goals.value.filter((g) => !g.anyEle) : t.goals.value);
/** 「エミュで試す」を出すか = エミュへ渡す MOD が 1 つ以上 (「いずれかの元素耐性」は渡さない = S-211d なので、それだけの完成形では出さない、S-211 12-02) */
const emuOk = computed(() => emuGoals().some((g) => !g.anyEle));
const marks = computed(() => t.goals.value.filter((a) => a.fractured).map((a) => a.modId));
/** 段の「以上」は 2 段目より下の狙いがある時だけ (左の P / S の列が太くなる) */
const atLeast = computed(() => t.goals.value.some((a) => a.tier > 1));
const folded = ref(((): boolean => { try { return localStorage.getItem(FOLD_KEY) === "1"; } catch { return false; } })());
function toggleFold(): void { folded.value = !folded.value; try { localStorage.setItem(FOLD_KEY, folded.value ? "1" : "0"); } catch { /* 手元に残らないだけ */ } }

/** ボタンの高さ: ベース = 名前の帯のすぐ下の種類の行、MOD = MOD の上の区切り線 (最後の .st-sep) */
const wrap = ref<HTMLElement | null>(null);
const baseTop = ref<number | null>(null);
const modTop = ref<number | null>(null);
function place(): void {
  const w = wrap.value, card = w?.querySelector<HTMLElement>("[data-stage-card]");
  // 隠れていて大きさ 0 の間は測らない (0 で測ると札が見出しの帯の上に乗った、10-26 モンキー 8 の 3。見えたら下の ResizeObserver で測り直す)
  if (!card || !card.getBoundingClientRect().height) return;
  // (U-53d3 ②、スイッチ rowsOnce) 札の並びの高さは区切り線の空きで変わらないので、書く前に読む (前は書いた後に読み、そのたびに頁を並べ直した)
  const once = flag("rowsOnce"), bh0 = once ? modBtn.value?.offsetHeight ?? 0 : 0;
  // 縮めたカードの中の行も見た目の位置で測る (getBoundingClientRect)
  const mid = (e: Element | null | undefined): number | null => {
    if (!w || !e) return null;
    // 見た目の px を枠の中の px へ (ページの拡大率 = 狭い画面で全体を縮める zoom の分を割り戻す)
    const r = e.getBoundingClientRect(), wr = w.getBoundingClientRect(), k = w.offsetWidth ? wr.width / w.offsetWidth : 1;
    return (r.top - wr.top + r.height / 2) / k + w.scrollTop;
  };
  baseTop.value = mid(card?.querySelector(".st-head")?.nextElementSibling?.firstElementChild);
  const seps = card?.querySelectorAll(".st-sep");
  const sep = seps?.length ? seps[seps.length - 1]! : null;
  // 1 行目の MOD の右に重ねると長い文の終わりを隠した (11-05 猿 monkey-670 ①)。札は区切り線の右に置き、区切り線の上下を札の高さだけ空ける
  // (行の右を空けると文が v-fit-text で縮んで読めない)。区切り線は縮めたカードの中なので px は ZOOM で割り戻す
  if (spaced && spaced !== sep) spaced.style.marginTop = spaced.style.marginBottom = "";
  spaced = sep as HTMLElement | null;
  const bh = once ? bh0 : modBtn.value?.offsetHeight ?? 0; // 札の並び (ティア調整・MOD) の高さ
  if (spaced && bh) spaced.style.marginTop = spaced.style.marginBottom = `${Math.ceil(((bh + 4) / ZOOM - 8) / 2)}px`;
  modTop.value = mid(sep);
  balanceRows(card);
}
/** 段の札を枠ぎりぎりに寄せた時 (S-78h)、MOD の行の右の空きの幅をその行の左の札と同じにして、MOD の文をカードの真ん中にそろえる
 *  (11-18 オーナー「MOD名の真ん中ちょっとずれてる？」。札の幅は行ごとに違う = P1 と「S3 以上」で文が左右に揺れていた) */
function balanceRows(card: HTMLElement): void {
  // (U-53d3 ②、スイッチ rowsOnce) 行ごとに読んで書くと次の行の読みで頁を並べ直すので、全部の行の札の幅を先に読んでから書く (行の札の幅はほかの行の右の空きで変わらない)
  const once = flag("rowsOnce"), later: Array<[HTMLElement, string]> = [];
  for (const p of card.querySelectorAll<HTMLElement>(".space-y-1.px-4 p.flex")) {
    const kids = [...p.children].filter((e): e is HTMLElement => e.tagName === "SPAN");
    const lab = kids[0], txt = kids.find((e) => e.classList.contains("flex-1")), right = kids[kids.length - 1];
    if (!lab || !txt || !right || right === txt || right === lab) continue;
    const w = `${lab.offsetWidth}px`;
    if (once) later.push([right, w]);
    else if (right.style.width !== w) right.style.width = right.style.minWidth = w;
  }
  for (const [right, w] of later) if (right.style.width !== w) right.style.width = right.style.minWidth = w;
}
const modBtn = ref<HTMLElement | null>(null);
let spaced: HTMLElement | null = null;
onMounted(place);
watch([() => t.goalItem.value, folded, modBtn], () => void nextTick(place));
// カードの大きさが変わったら (字の読み込み・見えるようになった時) 測り直す
const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => place());
watch(wrap, (el, old) => { if (old) ro?.unobserve(old); if (el) ro?.observe(el); }, { immediate: true });
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <GrantedSkillPick v-model="ts.skill.value" class="mb-1.5 px-0.5" :base="t.doc.value.base" />
  <div data-tree-goal class="pointer-events-auto max-w-[calc(100vw-2rem)] select-none rounded-xl border-[1.5px] bg-gradient-to-b from-[#221b10]/95 to-[#120e08]/95 p-1.5 text-[12px] shadow-[0_6px_20px_rgba(0,0,0,0.6)]"
    :style="{ borderColor: `rgba(${RGB},${t.goalPage.value ? 0.95 : 0.7})`, width: `${Math.round(CARD_W * ZOOM) + 14}px` }">
    <button type="button" data-tree-goal-fold class="flex w-full items-center gap-1.5 rounded-md px-0.5 text-left hover:bg-white/[0.04] h-7" :aria-expanded="!folded" :title="folded ? tr('完成形のアイテムを出す', 'Show the final item') : tr('畳む', 'Collapse')" @click="toggleFold">
      <span class="flex size-5 shrink-0 items-center justify-center rounded-md" :style="{ background: `rgba(${RGB},0.18)`, color: `rgb(${RGB})` }"><Icon name="pin" class="size-3.5" /></span>
      <span class="shrink-0 font-bold tracking-wide text-[13px]" :style="{ color: `rgb(${RGB})` }">{{ tr("0 完成形の設定", "0 Final item") }}</span>
      <span v-if="folded" class="min-w-0 flex-1 truncate opacity-80 text-[13px]">{{ tr(jaTypeName(t.doc.value.base), t.doc.value.base) }} · {{ n ? tr(`狙い ${n} つ`, `${n} target(s)`) : tr("MOD はまだ", "No mods yet") }}</span>
      <span v-else class="ml-auto shrink-0 opacity-70 text-[13px]">{{ tr(`Lv ${t.doc.value.itemLevel}${t.doc.value.ilvlFit ? " 適正" : ""}`, `ilvl ${t.doc.value.itemLevel}${t.doc.value.ilvlFit ? " fit" : ""}`) }}</span>
      <span class="shrink-0 text-[10px] opacity-70">{{ folded ? "▸" : "▾" }}</span>
    </button>
    <div v-if="!folded" ref="wrap" class="relative mt-1 max-h-[calc(100vh-14rem)] overflow-y-auto overflow-x-hidden">
      <div :style="{ zoom: ZOOM }"><StageItemCard :row-group="shown.groups.value" v-if="t.goalItem.value" :item="shown.item.value ?? t.goalItem.value.item" :row-tags="shown.tags.value" :added="[]" :removed="[]" :holding="false" :flash-key="0" :width="CARD_W" compact tight-tier :fracture-group="marks" :tier-at-least="atLeast" /></div>
      <TreeGoalAnyNote /><!-- 「いずれか」は 2 つ目・3 つ目も狙える (S-22h ①) -->
      <!-- ベースは名前の帯のすぐ下の種類の行の右、MOD は MOD の上の区切り線の右 (上下を札の高さだけ空ける、11-05) (10-25 オーナー「ベースのとこにベースボタン、その下に MOD ボタン」)。文字に重ならない小さな札 -->
      <button v-if="baseTop != null" type="button" data-tree-goal-open="base" class="absolute right-2 z-10 -translate-y-1/2" :class="PILL" :style="{ top: `${baseTop ?? 0}px` }" :title="tr('ベース・レアリティ・アイテムレベルを選ぶ', 'Choose the base, rarity and item level') + ` (${rarity})`" @click="t.goalPage.value = 1">{{ tr("ベース", "Base") }}</button>
      <div v-if="modTop != null" ref="modBtn" class="absolute right-2 z-10 flex -translate-y-1/2 gap-1" :style="{ top: `${modTop}px` }">
        <button v-if="n" type="button" data-tree-goal-tier :class="PILL" :title="tr('狙うMODの一括ティア調整 (段の下限を下げる)', 'Adjust target mod tiers (lower the minimum tier)')" @click="tierOpen = true">{{ tr("ティア調整", "Tiers") }}</button>
        <!-- 狙いのある間は MOD を出さずティア調整 1 つ (スイッチ goalTierOnly、11-13 オーナー「ここのMODってボタンをティア調整にかえてほしいっていみだった」。選び直しは上の段の「2 完成の MOD」) -->
        <button v-if="!n" type="button" data-tree-goal-open="mods" :class="PILL" :title="tr('完成の MOD を決める (狙いにする・フラクチャーの印)', 'Set the final mods (targets and fracture marks)')" @click="t.goalPage.value = 2">{{ tr("MOD", "Mods") }}</button>
      </div>
      <!-- 自動で嵌めた扱いのルーン (完成形は規格外、10-26 オーナー「MOD選んだら自動で設定って話で、アイテム枠に表示させようか」)。スイッチ goalNoAutoRune (S-31g2) の下では出さない = 札の中のソケットの絵で見える、11-17 オーナー「OK 消していいよ完成品の下」 -->
      <!-- カードの枠に乗らない狙い (TreeGoalPage と同じ。どれかが付けば当たり) -->
    </div>
    <!-- 完成形をエミュで試す (S-211、畳んだ時も出す) -->
    <button v-if="emuOk" type="button" data-tree-goal-emu class="g-btn sm mt-1.5 w-full"
      :title="tr('完成形の品をそのままエミュレーターに載せる (枠に入らない狙いは載せずに一言。エンジンが付けられない時だけ同じベースの白で開く)', 'Open the final item as-is in the emulator (targets that don\'t fit the affix slots are left off with a note; opens a fresh base only if the engine can\'t place the mods)')"
      @click="void openEmuWithGoals(t.doc.value.base, t.doc.value.itemLevel, emuGoals())">{{ tr("エミュレーターで試す →", "Try in the emulator →") }}</button><!-- 略さない (11-25 オーナー「ちゃんとエミュレーターへって書いてあげて」) -->
    <TreeOrbAsk v-if="orbAsk.length" :mod-ids="orbAsk" @close="orbAsk = []" />
    <TreeTierBulk v-if="tierOpen" @close="tierOpen = false" @lowered="(ids) => (orbAsk = [...new Set([...orbAsk, ...ids])])" />
  </div>
</template>

<style>
/* 段の札 (P1・S1・P3 以上・P·S✦・暗黙) をカードの左の枠ぎりぎりに寄せ、札と MOD の文の間を空けて文の欄を横に広くする (S-78h。シミュの右の列・デイリーの挑戦の札とも)。MOD の文の寄せは今どおり真ん中。
   11-18 オーナー「完成形のスナップ左詰めってMOD文字じゃなくてP1とS1とかを文字と近すぎるから枠ぎりぎりに表示してMODの横広く見せたいって意味ね」。
   札の列 (w-6 / w-9) は札の長さまで広げる (「S3 以上」は w-9 より長く、真ん中寄せの文の下に隠れていた)。カードの名前・種類の行は変えない */
:root:root [data-tree-goal] [data-stage-card] .space-y-1.px-4 { padding-left: 3px; padding-right: 3px; }
:root:root [data-tree-goal] [data-stage-card] .space-y-1.px-4 .flex.items-center.px-2 { padding-left: 0; padding-right: 0; }
/* カードは札の枠の幅いっぱい (11-18 オーナー「完成見本カードの横幅が左はぎりぎりだけど右があいてる」: 右の列が広い 1920 でカードが幅 420 のまま左に寄り、右が空いていた)。
   右の列の幅は sideLikeDaily などで変わるので、決めた幅でなく枠に合わせる。MOD の行の右の空きは札と同じ幅 (balanceRows) */
:root:root [data-tree-goal] [data-stage-card] { width: 100% !important; }
:root:root [data-tree-goal] [data-stage-card] .text-left.font-bold.w-9,
:root:root [data-tree-goal] [data-stage-card] .text-left.font-bold.w-6,
:root:root [data-tree-goal] [data-stage-card] .text-left.leading-tight { width: auto; white-space: nowrap; }
</style>
