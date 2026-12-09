<!--
  ModListWin.vue — カレンシーの帯 + MOD の表の窓 (U-12e、スイッチ simModList。オーナー 11-12「ここにMOD一覧って感じでエミュのモッド一覧とカレンシー表示して欲しい」)。
  シミュの帯の「MOD 一覧」とデイリーの挑戦の帯の「MOD 一覧」が同じ窓を開く (渡すのは品と、帯に出さない物だけ)。確率を確かめるだけの窓で、木にもアイテムにも何もしない。
  上 = 打てるカレンシーの低い横長の帯。札はいつもの棚のアイコン (ShelfButton の小さい形 = 四角い絵 + 段の印、名前と説明は乗せた時のカード、値段は出さない。オーナー 11-12「いつものカレンシーアイコンがイイな」)。
  札は「持つ」でなくオン / オフ: 押すとオン (光る枠)・もう一度でオフ・別の札で替わる (オンは 1 つ)。オンの物の名前は帯の下の行に出す。
  オンの間 = その手で付く MOD・ティアだけと付く確率 (エミュの持った時と同じ useHeldShares = エンジンの heldOdds、付かない物は hideDim で出さない)、オフ = 全部と出やすさ。
  オンの物に掛けられるお告げは、同じ帯の続きに小さい札で (オン / オフ)。下 = エミュの MOD 一覧と同じ表 (プレフィックス / サフィックスが横 2 列)。
  (オーナー 11-12「そのモッド上に横に長い感じでカレンシー打てる奴並べるみたいな感じ」「持つとかじゃなくてオンオフで頼むわ」)
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import ModalShell from "../../ui/ModalShell.vue";
import ModTable, { type ModFold } from "./ModTable.vue";
import ShelfButton from "../shelf/ShelfButton.vue";
import { heldOmensOf } from "../shelf/held-omens";
import { useHeldShares } from "./use-held-shares";
import { ORBS, bonesFor, iconOfKey, nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { provideShelf } from "../../../state/for-share/shelf-context";
import { boneOutOfBand, inBand } from "../../../state/for-share/shelf-band-table";
import { craftStage as s } from "../../../state/craft-stage";
import { omenBlock, toggleOmen as toggleHeld, useReason, type ListRow, type StageItem } from "../../../services/craft-stage/engine";
import { baseNameOf, tr } from "../../../i18n/lang";
import { runeChipsOf, runeRoomOf, runeStackOf } from "./rune-on";
import { flag } from "../../../web/release-flags";
import ModGoalBox from "./ModGoalBox.vue";
import { goalHits, rowGoalText, type GoalHit, type ModGoal } from "./mod-goal";
import { modListFor } from "../../../services/craft-stage/engine";

/**
 * blank = 何も付いていない素の品 (開いた時はいつもこれ。オーナー 11-12「アイテムカードに何もついてない状態で見たいな話し」)。
 * boxItem = 押している箱の品 (渡した時だけ上に切り替え「素の品 / 箱の品」を出す。箱の品ではエミュと同じく、付いている MOD と同じ系統は付かないので消える)。
 * hidden = 帯に出さない物 (シミュの木の棚と同じ物を渡す)
 * startBox = 開いた時に箱の品から始める (箱の側のボタンから開く時、layout J5。渡さなければ今までどおり素の品から)
 */
const props = defineProps<{ open: boolean; blank: StageItem | null; boxItem?: StageItem | null; startBox?: boolean; hidden?: (key: string, item: StageItem | null) => boolean; /** 箱の品の時の「付いている」の見方 (渡さなければ表の既定 = 品に同じ id、layout J5) */ boxOnOf?: (r: ListRow) => boolean; /** 素の品の時の「付いている」の見方 (渡さなければ表の既定。シミュの完成形の窓 = 見本に入れた MOD、start E17) */ blankOnOf?: (r: ListRow) => boolean; /** 畳む行と、開かせないか (表へそのまま。デイリーの「いずれかの元素耐性」、U-12i2) */ folds?: readonly ModFold[]; foldShut?: boolean; /** 今の完成形の狙い (デイリーのお題・シミュの完成形の設定)。渡すと一番上に「完成形の MOD」の枠と行の印 (U-12s、スイッチ modGoalBox)。無い・空なら出さない */ goal?: readonly ModGoal[] }>();
const emit = defineEmits<{ close: [] }>();
const onBox = ref(false);
const base = computed(() => (onBox.value && props.boxItem ? props.boxItem : props.blank));
/**
 * 特殊 MOD (ルーン) のオン / オフ (U-12n。0.1.845 で本番入り、スイッチ runeMix の古い道は 12-04 に消した)。オンのルーン (runeMulti の下ではソケットの数まで) を見る品に差した形にし (エンジンの applyRune)、その MOD を一般の表に混ぜて本当の % で出す。
 * カレンシーの札のオンはそのまま (ルーンを足した時に候補へ入るのを見られる)。見る品が替わる・開き直すとオフ
 */
const runeOn = ref<string[]>([]);
const runeChips = computed(() => (props.open ?runeChipsOf(s.data.value, base.value) : []));
/** U-12n (オーナー 12-04「ア ソケットの数だけ選べるでおｋ」): ON はその品のソケットの数まで、押した順に差す */
const runeRoom = computed(() => runeRoomOf(base.value));
const item = computed(() => {
  if (!runeOn.value.length) return base.value;
  return runeStackOf(s.data.value, base.value, runeOn.value) ?? base.value;
});
function toggleRune(ja: string): void {
  const c = runeChips.value.find((x) => x.ja === ja);
  if (!c || c.why) return;
  if (runeOn.value.includes(c.id)) runeOn.value = runeOn.value.filter((x) => x !== c.id);
  else if (runeOn.value.length < runeRoom.value) runeOn.value = [...runeOn.value, c.id];
}
/** ソケットが埋まっていて足せない時の訳 (U-12n) */
const fullWhy = (): string => tr(`ソケットは ${runeRoom.value} つまで (ほかのルーンを OFF にしてから)`, `Only ${runeRoom.value} socket${runeRoom.value === 1 ? "" : "s"} (turn another rune OFF first)`);
/** 表の目次のルーンの札に付ける ON / OFF (11-29 オーナー「今MODがあるここにもうONOFFつけたらいいのでは」)。差せるルーンだけ */
const runeSwitch = (ja: string): { on: boolean; why: string | null; icon: string | null } | null => { const c = runeChips.value.find((x) => x.ja === ja); if (!c) return null; const on = runeOn.value.includes(c.id); return { on, why: c.why ?? (!on && runeOn.value.length >= runeRoom.value ? fullWhy() : null), icon: (c.key && iconOfKey(c.key, base.value)) || null }; };
/** オンの札 (null = オフ = 全部の MOD と出やすさ) と、掛けたお告げ */
const on = ref<string | null>(null);
const omens = ref<string[]>([]);
function off(): void { on.value = null; omens.value = []; }
function toggle(k: string): void { if (on.value === k) off(); else if (canUse(k)) { on.value = k; omens.value = keepOmen ? omensFor(k) : []; } }
/**
 * お告げの覚え (U-12e4、スイッチ modWinOmenKeep。オーナー 12-06 夜「同じ高貴ならお告げはリセットせずに…また高貴とかに選んだら高貴の時にお告げを選んでたらそれおぼえておいて表示して欲しい」):
 * 掛けたお告げを覚え (wish)、札を替えた時はその札に掛けられる物だけ掛け直す = 同じ高貴の段なら残る・カオスなど掛けられない札では外れて見えるだけ・高貴に戻すとまた出る。
 * お告げを押して外した物は覚えからも消す。オフ (off)・品の替わりでは覚えは消さない。掛けられるか・押せないかはエンジン (omensAllowedFor・omenBlock) の答えのまま
 */
const keepOmen = flag("modWinOmenKeep");
const wish = ref<string[]>([]);
function omensFor(k: string): string[] {
  const ok = heldOmensOf(k).filter((o) => !props.hidden?.(o, item.value));
  return wish.value.reduce<string[]>((out, o) => (ok.includes(o) && !omenBlock(s.data.value, item.value, k, out, o) ? toggleHeld(out, o) : out), []);
}
/** 今の品に打てるか (エンジンの useReason、棚の「使用可能」と同じ判定)。打てない札は薄くして押せない (場所は残す) */
const canUse = (k: string): boolean => { const d = s.data.value, it = item.value; return !!d && !!it && useReason(d, it, k, []) === null; };
// 開くたびに素の品 (startBox なら箱の品)・オフから。品が替わった時もオフ (前の品でオンにした物を持ち越さない)
watch(() => props.open, (v) => { onBox.value = v && !!props.startBox; off(); runeOn.value = []; });
// 品の中身で見る (U-12e): 幅を変えると親が同じ品を作り直して渡すので、物の入れ替わりで見るとオンが消えていた (12-04、後でやるの表 11 ⑨)
watch(() => (base.value ? JSON.stringify(base.value) : ""), () => { off(); runeOn.value = []; });

/**
 * 帯に並べる種類 = MOD をランダムで付ける挙動の物だけ: 変成・増強・王者・高貴・カオス (それぞれの格) と冒涜 (骨)。
 * エッセンスは確定で付くだけなので出さない、錬金 (木の棚から外した)・神・フラクチャー・消去・品質なども出さない
 * (オーナー 11-12「MODランダムで付ける系の挙動の奴のみでいいんじゃねっておもうんだよな」「王者もいれておｋ」)。
 * 棚の種類 (ORBS の kind) の名前で決める: エンジンに「ランダムで付ける手」だけを返す口が無い (木の effectOf は錬金・神も付ける側に入る)
 * 答えの正は表 state/for-share/shelf-band-table.ts の BAND_RULES・BAND_BONE_OUT (段 3、12-04)
 */
/** 帯の札 (いつも同じ場所に同じ並び: オーブ → 骨)。今の品に打てない物も場所は残し、薄くして押せない (canUse) */
const chips = computed((): string[] => {
  const it = item.value;
  if (!s.data.value || !it) return [];
  // 噛み切られた骨 (アイテムレベル 64 以下だけの物) は帯に出さない (11-12 オーナー、88 の問い「帯から外す / 薄いまま置く」に「ア」= 外す。表の BAND_BONE_OUT)
  return [...ORBS.filter((g) => inBand(g.kind)).flatMap((g) => g.keys), ...bonesFor(it).filter((k) => !boneOutOfBand(k))].filter((k) => !props.hidden?.(k, it));
});
/** オンの物に掛けられるお告げ (エミュ・木の手の窓と同じ入口。帯に出さない物は除く)。掛けられない物を押せなくするのは札の側 (エンジンの omenBlock) */
const omenChips = computed(() => (on.value ? heldOmensOf(on.value).filter((o) => !props.hidden?.(o, item.value)) : []));
function toggleOmen(o: string): void {
  const next = toggleHeld(omens.value, o);
  if (keepOmen) { const w = wish.value.filter((x) => !omens.value.includes(x) || next.includes(x)); wish.value = next.includes(o) && !w.includes(o) ? toggleHeld(w, o) : w; }
  omens.value = next;
}
// 札はいつもの棚のアイコン (ShelfButton)。棚の文脈 = この窓の品・オンの物・掛けたお告げ (エミュの今の品とは別)。止めた札 (Y-116) も灰色にしない (見るだけの窓、nomaint。ブラック 264 の決め 2)
provideShelf({
  data: s.data, item, omens, held: on,
  usable: (k) => { const d = s.data.value, it = item.value; return d && it ? useReason(d, it, k, omens.value) : null; },
  toggleOmen,
  omenBlock: (held, om, o) => omenBlock(s.data.value, item.value, held, om, o),
});

const sh = useHeldShares(() => {
  const d = s.data.value, it = item.value, k = on.value;
  return props.open && d && it && k ? { data: d, item: it, key: k, omens: omens.value, name: nameOfKey(k, it) } : null;
}, () => s.data.value);

/**
 * 完成形の MOD (U-12s、スイッチ modGoalBox。要望 e97f5b18 猫ごたつさん 12-09「完成品に載っているMODについて…強調表示や別枠で表示されていると、探す手間がより省ける」):
 * 狙いを表と同じ行 (エンジンの modListFor) に当て、一番上の枠に並べ、表の行・畳む行の頭に色の帯と段の札。枠の行を押すと表のその行へ飛ぶ
 */
const goalOn = flag("modGoalBox");
const table = ref<InstanceType<typeof ModTable> | null>(null);
const goalRows = computed(() => (goalOn && props.open && props.goal?.length && s.data.value && item.value ? modListFor(s.data.value, item.value) : []));
const hits = computed((): GoalHit[] => (goalRows.value.length ? goalHits(props.goal ?? [], goalRows.value, props.folds) : []));
const goalOfRow = (id: string): string | null => rowGoalText(hits.value, id);
const goalFold = (key: string): boolean => hits.value.some((h) => h.fold?.key === key);
/**
 * 枠の行を押す = 表のその行へ飛んで光らせる (オーナー 12-09「そのMODクリックでその場所を表示してあげたら親切かもね」)。
 * 節 (冒涜専用・エッセンスなど) へは表の jumpTo が送り、目次の札も光る・スマホで閉じた節は開く・検索は消す。
 * 帯の札がオンで付かない行が隠れている (hideDim) 時は、オフにして全部の行に戻してから飛ぶ。畳む行 (いずれかの元素耐性) はその行へ送って光らせる
 */
async function jumpGoal(h: GoalHit): Promise<void> {
  if (!h.row) return;
  if (!h.fold && table.value?.jumpTo(h.row.id, null)) return;
  if (on.value) { off(); await nextTick(); }
  const hit = table.value?.jumpTo(h.row.id, null) ?? false; // 畳む行も、仲間の行で節を開く (スマホの閉じた節)
  if (!h.fold || !hit) return;
  await nextTick();
  requestAnimationFrame(() => {
    const el = document.querySelector(`[data-mod-win] [data-fold-key="${CSS.escape(h.fold!.key)}"]`);
    if (!(el instanceof HTMLElement)) return;
    el.scrollIntoView({ block: "center" });
    el.classList.remove("mod-goal-flash"); void el.offsetWidth; el.classList.add("mod-goal-flash");
    setTimeout(() => el.classList.remove("mod-goal-flash"), 1400);
  });
}
</script>

<template>
  <ModalShell :open="open" :title="tr('MOD 一覧', 'Mod list')" width="w-[75%] h-[75%] vo:h-auto" body-class="min-h-0 flex-1 p-0" full-on-phone @close="emit('close')">
    <template #header>
      <span v-if="item" class="g-sec-sub min-w-0" data-mod-win-item>{{ baseNameOf(item) }}</span>
      <!-- 見る品の切り替え (箱を押している時だけ)。押していなければ素の品だけなので出さない -->
      <span v-if="boxItem" role="tablist" class="flex shrink-0 items-center gap-1" data-mod-win-which>
        <button type="button" role="tab" :aria-selected="!onBox" class="g-tab !min-h-[28px] !px-3 !text-[12px]" :class="!onBox ? 'on' : ''" @click="onBox = false">{{ tr("素の品", "Blank item") }}</button>
        <button type="button" role="tab" :aria-selected="onBox" class="g-tab !min-h-[28px] !px-3 !text-[12px]" :class="onBox ? 'on' : ''" @click="onBox = true">{{ tr("押している箱の品", "Selected box's item") }}</button>
      </span>
      <span v-else class="g-sec-sub shrink-0 opacity-70">{{ tr("何も付いていない状態", "nothing attached") }}</span>
    </template>
    <div v-if="item" data-mod-win class="flex h-full min-h-0 flex-col vo:overflow-y-auto" @contextmenu="on && ($event.preventDefault(), off())">
      <!-- 上: 打てるカレンシーの帯 (2 行まで、多い時は帯の中だけ送る)。押す = オン / もう一度でオフ -->
      <div data-mod-win-shelf role="toolbar" :aria-label="tr('カレンシー (押すとその手で付く MOD だけ)', 'Currency (press to show only what it can roll)')" class="flex max-h-[106px] shrink-0 flex-wrap items-center gap-x-0.5 gap-y-1 overflow-y-auto border-b border-white/10 px-3 py-1.5 vo:max-h-none">
        <ShelfButton v-for="k in chips" :key="k" :k="k" bare nomaint :aria-pressed="on === k" :class="canUse(k) ? '' : 'cursor-not-allowed'" @pick="toggle" />
        <span v-if="!chips.length" class="text-[12px] opacity-50">{{ tr("この品に打てるカレンシーが無い", "No currency can be used on this item") }}</span>
      </div>
      <!-- オンの間だけ、帯のすぐ下の 1 行: オンの物の名前 (札に名前が無いので) と、掛けられるお告げのいつものアイコン (オン / オフ)。掛けると進めない・意味が無い物は押せない (理由は乗せた時のカード) -->
      <div v-if="on" class="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 bg-violet-500/[0.04] px-3 py-1">
        <span data-mod-win-held class="shrink-0 text-[12px] text-[var(--exile-color-text-title)]">{{ nameOfKey(on, item) }}</span>
        <template v-if="omenChips.length">
          <span class="shrink-0 text-[11px] text-violet-200/80">{{ tr("お告げ", "Omens") }}</span>
          <span data-held-omens class="flex flex-wrap items-center gap-x-0.5 gap-y-1">
            <ShelfButton v-for="o in omenChips" :key="o" :k="o" omen bare nomaint :data-omen="o" :aria-pressed="omens.includes(o)" @pick="toggleOmen" />
          </span>
        </template>
      </div>
      <!-- 下: エミュの MOD 一覧と同じ表 (同じ % ・同じ判定。窓の幅いっぱいなのでプレフィックス / サフィックスが横 2 列) -->
      <div data-mod-win-table class="min-h-0 flex-1 px-3 pb-3 pcv:overflow-y-auto">
        <ModGoalBox v-if="hits.length" :hits="hits" :rows="goalRows" :item="item" :share="sh.shareOf" :tone="sh.heldCands.value ? 'sky' : 'amber'" @jump="jumpGoal" />
        <ModTable
          ref="table" overlay :data="s.data.value" :item="item"
          :share="sh.shareOf" :tier-share="sh.tierShareOf" :row-dim="sh.rowDim" :tier-dim="sh.tierDim" :hide-dim="!!sh.heldCands.value"
          :row-title="sh.rowTitle" :tier-title="sh.tierTitle" :share-title="sh.shareTitle"
          :share-head="sh.shareHead.value" :tone="sh.heldCands.value ? 'sky' : 'amber'" :section-late="sh.sectionLate"
          :on-of="onBox && boxItem ? boxOnOf : blankOnOf" :folds="folds" :fold-shut="foldShut" rune-mix
          :rune-switch="runeSwitch" :rune-toggle="toggleRune"
        >
          <!-- 完成形の MOD の行の印 (U-12s): 頭の色の帯と、名前の後ろの段の札 -->
          <template v-if="hits.length" #row-lead="{ row }"><span v-if="goalOfRow(row.id)" class="mod-goal-bar" data-mod-goal-row aria-hidden="true" /></template>
          <template v-if="hits.length" #row-tag="{ row }"><span v-if="goalOfRow(row.id)" class="mod-goal-chip" :title="tr('完成形の MOD', 'Target mod')">{{ tr("完成形", "Target") }} {{ goalOfRow(row.id) }}</span></template>
          <template v-if="hits.length" #fold-lead="{ fold }"><span v-if="goalFold(fold.key)" class="mod-goal-bar" data-mod-goal-row aria-hidden="true" /></template>
        </ModTable>
      </div>
    </div>
  </ModalShell>
</template>
