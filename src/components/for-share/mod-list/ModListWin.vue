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
import { computed, ref, watch } from "vue";
import ModalShell from "../../ui/ModalShell.vue";
import ModTable, { type ModFold } from "./ModTable.vue";
import ShelfButton from "../shelf/ShelfButton.vue";
import { heldOmensOf } from "../shelf/held-omens";
import { useHeldShares } from "./use-held-shares";
import { ORBS, bonesFor, iconOfKey, nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { provideShelf } from "../../../state/for-share/shelf-context";
import { craftStage as s } from "../../../state/craft-stage";
import { omenBlock, toggleOmen as toggleHeld, useReason, type ListRow, type StageItem } from "../../../services/craft-stage/engine";
import { baseNameOf, tr } from "../../../i18n/lang";
import { runeChipsOf } from "./rune-on";
import { flag } from "../../../web/release-flags";

/**
 * blank = 何も付いていない素の品 (開いた時はいつもこれ。オーナー 11-12「アイテムカードに何もついてない状態で見たいな話し」)。
 * boxItem = 押している箱の品 (渡した時だけ上に切り替え「素の品 / 箱の品」を出す。箱の品ではエミュと同じく、付いている MOD と同じ系統は付かないので消える)。
 * hidden = 帯に出さない物 (シミュの木の棚と同じ物を渡す)
 * startBox = 開いた時に箱の品から始める (箱の側のボタンから開く時、S-145h。渡さなければ今までどおり素の品から)
 */
const props = defineProps<{ open: boolean; blank: StageItem | null; boxItem?: StageItem | null; startBox?: boolean; hidden?: (key: string, item: StageItem | null) => boolean; /** 箱の品の時の「付いている」の見方 (渡さなければ表の既定 = 品に同じ id、S-145h) */ boxOnOf?: (r: ListRow) => boolean; /** 畳む行と、開かせないか (表へそのまま。デイリーの「いずれかの元素耐性」、U-12i2) */ folds?: readonly ModFold[]; foldShut?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const onBox = ref(false);
const base = computed(() => (onBox.value && props.boxItem ? props.boxItem : props.blank));
/**
 * 特殊 MOD (ルーン) のオン / オフ (U-12n、スイッチ runeMix)。オンのルーン 1 つを見る品に差した形にし (エンジンの applyRune)、その MOD を一般の表に混ぜて本当の % で出す。
 * カレンシーの札のオンはそのまま (ルーンを足した時に候補へ入るのを見られる)。見る品が替わる・開き直すとオフ
 */
const runeMix = flag("runeMix");
const runeOn = ref<string | null>(null);
const runeChips = computed(() => (runeMix && props.open ? runeChipsOf(s.data.value, base.value) : []));
const item = computed(() => (runeOn.value ? runeChips.value.find((c) => c.id === runeOn.value)?.item ?? base.value : base.value));
function toggleRune(id: string): void { runeOn.value = runeOn.value === id ? null : id; }
/** オンの札 (null = オフ = 全部の MOD と出やすさ) と、掛けたお告げ */
const on = ref<string | null>(null);
const omens = ref<string[]>([]);
function off(): void { on.value = null; omens.value = []; }
function toggle(k: string): void { if (on.value === k) off(); else if (canUse(k)) { on.value = k; omens.value = []; } }
/** 今の品に打てるか (エンジンの useReason、棚の「使用可能」と同じ判定)。打てない札は薄くして押せない (場所は残す) */
const canUse = (k: string): boolean => { const d = s.data.value, it = item.value; return !!d && !!it && useReason(d, it, k, []) === null; };
// 開くたびに素の品 (startBox なら箱の品)・オフから。品が替わった時もオフ (前の品でオンにした物を持ち越さない)
watch(() => props.open, (v) => { onBox.value = v && !!props.startBox; off(); runeOn.value = null; });
watch(base, () => { off(); runeOn.value = null; });

/**
 * 帯に並べる種類 = MOD をランダムで付ける挙動の物だけ: 変成・増強・王者・高貴・カオス (それぞれの格) と冒涜 (骨)。
 * エッセンスは確定で付くだけなので出さない、錬金 (木の棚から外した)・神・フラクチャー・消去・品質なども出さない
 * (オーナー 11-12「MODランダムで付ける系の挙動の奴のみでいいんじゃねっておもうんだよな」「王者もいれておｋ」)。
 * 棚の種類 (ORBS の kind) の名前で決める: エンジンに「ランダムで付ける手」だけを返す口が無い (木の effectOf は錬金・神も付ける側に入る)
 */
const BAND = new Set(["transmute", "augment", "regal", "exalt", "chaos"]);
/** 帯の札 (いつも同じ場所に同じ並び: オーブ → 骨)。今の品に打てない物も場所は残し、薄くして押せない (canUse) */
const chips = computed((): string[] => {
  const it = item.value;
  if (!s.data.value || !it) return [];
  // 噛み切られた骨 (アイテムレベル 64 以下だけの物) は帯に出さない (11-12 オーナー、88 の問い「帯から外す / 薄いまま置く」に「ア」= 外す)
  return [...ORBS.filter((g) => BAND.has(g.kind)).flatMap((g) => g.keys), ...bonesFor(it).filter((k) => k !== "desecrate_gnawed")].filter((k) => !props.hidden?.(k, it));
});
/** オンの物に掛けられるお告げ (エミュ・木の手の窓と同じ入口。帯に出さない物は除く)。掛けられない物を押せなくするのは札の側 (エンジンの omenBlock) */
const omenChips = computed(() => (on.value ? heldOmensOf(on.value).filter((o) => !props.hidden?.(o, item.value)) : []));
function toggleOmen(o: string): void { omens.value = toggleHeld(omens.value, o); }
// 札はいつもの棚のアイコン (ShelfButton)。棚の文脈 = この窓の品・オンの物・掛けたお告げ (エミュの今の品とは別)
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
        <ShelfButton v-for="k in chips" :key="k" :k="k" bare :aria-pressed="on === k" :class="canUse(k) ? '' : 'cursor-not-allowed'" @pick="toggle" />
        <span v-if="!chips.length" class="text-[12px] opacity-50">{{ tr("この品に打てるカレンシーが無い", "No currency can be used on this item") }}</span>
      </div>
      <!-- オンの間だけ、帯のすぐ下の 1 行: オンの物の名前 (札に名前が無いので) と、掛けられるお告げのいつものアイコン (オン / オフ)。掛けると進めない・意味が無い物は押せない (理由は乗せた時のカード) -->
      <div v-if="on" class="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 bg-violet-500/[0.04] px-3 py-1">
        <span data-mod-win-held class="shrink-0 text-[12px] text-[var(--exile-color-text-title)]">{{ nameOfKey(on, item) }}</span>
        <template v-if="omenChips.length">
          <span class="shrink-0 text-[11px] text-violet-200/80">{{ tr("お告げ", "Omens") }}</span>
          <span data-held-omens class="flex flex-wrap items-center gap-x-0.5 gap-y-1">
            <ShelfButton v-for="o in omenChips" :key="o" :k="o" omen bare :data-omen="o" :aria-pressed="omens.includes(o)" @pick="toggleOmen" />
          </span>
        </template>
      </div>
      <!-- 下: エミュの MOD 一覧と同じ表 (同じ % ・同じ判定。窓の幅いっぱいなのでプレフィックス / サフィックスが横 2 列) -->
      <div data-mod-win-table class="min-h-0 flex-1 px-3 pb-3 pcv:overflow-y-auto">
        <ModTable
          overlay :data="s.data.value" :item="item"
          :share="sh.shareOf" :tier-share="sh.tierShareOf" :row-dim="sh.rowDim" :tier-dim="sh.tierDim" :hide-dim="!!sh.heldCands.value"
          :row-title="sh.rowTitle" :tier-title="sh.tierTitle" :share-title="sh.shareTitle"
          :share-head="sh.shareHead.value" :tone="sh.heldCands.value ? 'sky' : 'amber'" :section-late="sh.sectionLate"
          :on-of="onBox && boxItem ? boxOnOf : undefined" :folds="folds" :fold-shut="foldShut" :rune-mix="runeMix"
        >
          <!-- 特殊 MOD (ルーン) のオン / オフ (U-12n): 目次の帯の続き。押すとそのルーンを差した形 = 一般の表に混ざる・もう一度でオフ・別の札で替わる -->
          <template v-if="runeChips.length" #toc-extra>
            <span data-mod-win-runes class="flex flex-wrap items-center gap-1 border-l border-white/15 pl-2">
              <span class="text-[11px] text-violet-200/80">{{ tr("特殊 MOD", "Rune mods") }}</span>
              <!-- オーナー 11-28「ルーン押したらONみたいに出るといいやろな」: ルーンの絵 + 名前 + ON / OFF の印。オンは光る枠と紫の ON -->
              <button v-for="c in runeChips" :key="c.id" type="button" :data-rune-on="c.id" :aria-pressed="runeOn === c.id" :disabled="!!c.why" class="g-tab !min-h-[28px] !gap-1.5 !pl-1.5 !pr-2 !text-[12px]" :class="[runeOn === c.id ? 'on' : '', c.why ? 'cursor-not-allowed opacity-40' : '']" :title="c.why ?? tr(`押すと${c.label}を差した形で、特殊 MOD を一般の表に混ぜて見る (もう一度で OFF)`, `Press to view as if ${c.label} were socketed: its mods join the General list (press again for OFF)`)" @click="toggleRune(c.id)">
                <img v-if="iconOfKey(c.key, item)" :src="iconOfKey(c.key, item)" alt="" class="size-5 shrink-0 object-contain" />
                {{ c.label }}
                <span class="rounded-sm px-1 text-[10px] font-bold leading-[14px]" :class="runeOn === c.id ? 'bg-violet-500/70 text-white' : 'bg-black/40 text-[var(--exile-color-text-tertiary)]'">{{ runeOn === c.id ? "ON" : "OFF" }}</span>
              </button>
            </span>
          </template>
        </ModTable>
      </div>
    </div>
  </ModalShell>
</template>
