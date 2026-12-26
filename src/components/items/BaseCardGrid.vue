<!--
  BaseCardGrid.vue — ベースのカードの並び (ゲーム内の絵・必要レベル・素の数値・固有の効果)。BaseCatalog.vue から切り出し (2026-10-10)。
  PC は押した部位のタイルの行のすぐ下に、スマホと名前で探す時は一覧の下に出す
-->
<script setup lang="ts">
import { inGroup } from "../../services/mods/item-classes";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { isPhoneWidth, isTouchOnly } from "../../utils/use-phone";
import { classLabel, type CatalogRow } from "../../services/items/base-catalog";
import { nameOf, tr } from "../../i18n/lang";
import { hoverStack } from "../../state/hover-stack";
import { afterPointerMoves } from "../../utils/pointer-moved";
import { toCss } from "../../utils/zoom";
import { baseArt } from "../../components/art/base-art";
import { gemArt } from "../../components/art/skill-art";
import Disclosure from "../ui/Disclosure.vue";

const props = defineProps<{ list: CatalogRow[]; selected?: string | null; note?: (en: string) => string; showCls?: boolean; /** 最初は 2 行だけ出して「もっと見る」で全部 (名前で探す時は全部) */ fold?: boolean; /** 人気の札を付けるベース (popular-bases.json) */ hot?: ReadonlySet<string>; /** 選べないベース (文 = 理由。灰色・title・スマホはカードの下に 1 行・押しても pick しない、U-16) */ lock?: (en: string) => string | null }>();
/** expand / collapse: 「もっと見る」で広げた・「たたむ」で畳んだ時 (親が伸びた一覧の下まで送る / 元の位置に戻す。2026-10-14) */
const emit = defineEmits<{ pick: [en: string]; expand: []; collapse: [] }>();
/** ベースの絵 (スキルジェムはジェムの絵) */
const artOf = (en: string): string | null => baseArt(en) ?? gemArt(en);

/**
 * 乗せて少し待つとベースのカード (ジェムのカードと同じ仕組み = hover-stack + GameItemCard。待ち時間・ピン留め・重なりもそちらに合わせて変わる)。
 * 指の端末 (hover の無い画面) では出さない。押したら消す
 */
const touchOnly = isTouchOnly();
/** マウスが動くのを待っている時の取り消し (画面が動いて下に来ただけでは開かない、utils/pointer-moved) */
let stopWait = (): void => undefined;
function enter(e: MouseEvent, b: CatalogRow): void {
  if (touchOnly || props.lock?.(b.en)) return;
  const el = e.currentTarget as HTMLElement;
  const open = (): void => {
    const r = el.getBoundingClientRect();
    // 右へ少し離して出す (隣のベースの左側が見えて、そのまま右へ乗り換えられるように。2026-10-10 オーナー「カード右側、ちょっと離れててもおｋ」)
    hoverStack.openRootDelayed({ kind: "base", en: b.en }, toCss(r.right), toCss(r.top), { left: toCss(r.left), right: toCss(r.right), top: toCss(r.top), bottom: toCss(r.bottom) });
  };
  stopWait();
  stopWait = afterPointerMoves(e, open);
}
function leave(): void { stopWait(); hoverStack.leave(); }
onBeforeUnmount(leave);

/**
 * 最初は 2 行だけ (2026-10-10 オーナー「使うの基本上 2 行だから 3 行以降はもっと見るで、デフォはたたむ、開いてもスクロールはいらない」)。
 * 1 行の数は並びの幅から (カードの最小 260px + 隙間 8px、スマホは 2 列)
 */
const grid = ref<HTMLElement | null>(null);
const cols = ref(4);
/** スマホは全部出した状態から (2026-10-26 オーナー「基本スマホは省略したらダメ」、PC は 2 行まで) */
const FOLD_PHONE = isPhoneWidth();
const more = ref(FOLD_PHONE);
let ro: ResizeObserver | null = null;
const measure = (): void => { const w = grid.value?.clientWidth ?? 0; if (w) cols.value = isPhoneWidth() ? 2 : Math.max(1, Math.floor((w + 8) / (260 + 8))); };
onMounted(() => { measure(); if (grid.value) { ro = new ResizeObserver(measure); ro.observe(grid.value); } });
onBeforeUnmount(() => ro?.disconnect());
// 種類が変わったら畳む。今のベースが 3 行目より下なら開いておく (選んだ物が見えないと困る)
watch(() => props.list, () => { more.value = FOLD_PHONE || props.list.findIndex((b) => b.en === props.selected) >= cols.value * 2; }, { immediate: true });
const limit = computed(() => (props.fold && !more.value ? cols.value * 2 : Infinity));
const shown = computed(() => props.list.slice(0, limit.value));
const rest = computed(() => Math.max(0, props.list.length - shown.value.length));
</script>

<template>
  <div>
  <div ref="grid" class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-2 pr-1 max-md:grid-cols-2 max-md:gap-1.5">
    <button
      v-for="b in shown"
      :key="b.en"
      :data-rec="`base:${b.en}`"
      :aria-disabled="lock?.(b.en) ? true : undefined"
      :title="lock?.(b.en) ?? undefined"
      type="button"
      class="g-plain g-item flex items-center gap-2 bg-clip-padding px-1 py-0.5 text-left transition max-md:flex-col max-md:gap-1 max-md:text-center"
      :class="lock?.(b.en) ? 'cursor-not-allowed bg-black/50 opacity-50 grayscale' : b.en === selected ? 'bg-[rgba(163,52,42,0.35)]' : 'bg-black/50 hover:bg-white/[0.06]'"
      @click="leave(); if (!lock?.(b.en)) emit('pick', b.en)"
      @mouseenter="enter($event, b)"
      @mouseleave="leave"
    >
      <img v-if="artOf(b.en)" :src="artOf(b.en)!" alt="" loading="lazy" class="h-12 w-12 shrink-0 object-contain md:h-16 md:w-16" draggable="false" />
      <span v-else class="h-12 w-12 shrink-0 md:h-16 md:w-16" />
      <span class="min-w-0 flex-1 max-md:w-full">
        <!-- 名前・能力値・暗黙・注は PC は 1 行 (入らなければ … で切り、全部は title)、スマホは折り返して全文 (2026-10-26 オーナー)。狭い窓で「アミュレ / ット」と折れて下が切れていた (2026-10-23 モンキー 15) -->
        <span class="flex items-baseline gap-2 max-md:flex-col max-md:items-center max-md:gap-0" :class="'min-w-0'">
          <b class="text-[13px] md:text-[15px]" :class="[b.en === selected ? 'text-amber-100' : '', 'min-w-0 truncate max-md:max-w-full max-md:overflow-visible max-md:whitespace-normal']" :title="nameOf(b)">{{ nameOf(b) }}</b>
          <span v-if="hot?.has(b.en)" class="shrink-0 rounded bg-amber-500/25 px-1 text-[9.5px] font-bold leading-[14px] text-amber-200 md:text-[10.5px]">{{ tr("人気", "Popular") }}</span>
          <!-- ジュエルはレベルを出さない (付く物がアイテムレベルで変わらない。2026-10-12 オーナー「ジュエルはベースからも」)。石板・ウェイストーンも同じ (M-16c・M-16d、ウェイストーンは名前にティアがある) -->
          <span v-if="b.lvl && !inGroup(b.cls, 'jewel') && !inGroup(b.cls, 'tablet') && !inGroup(b.cls, 'waystone')" class="ml-auto shrink-0 text-[10px] opacity-50 max-md:ml-0 md:text-[12px]">Lv {{ b.lvl }}</span>
        </span>
        <span v-if="showCls" class="block text-[10px] opacity-50">{{ classLabel(b.cls) }}</span>
        <span v-if="b.stats" class="block truncate max-md:overflow-visible max-md:whitespace-normal text-[11px] text-rarity-magic md:text-[13px]">{{ b.stats }}</span>
        <span v-if="b.implicit" class="block truncate max-md:overflow-visible max-md:whitespace-normal text-[11px] text-rarity-magic md:text-[13px]">{{ b.implicit }}</span>
        <span v-if="note?.(b.en)" class="block truncate max-md:overflow-visible max-md:whitespace-normal text-[10.5px] text-sky-300">{{ note(b.en) }}</span>
        <span v-if="touchOnly && lock?.(b.en)" data-base-lock class="block text-[10.5px] text-white">{{ lock(b.en) }}</span>
      </span>
    </button>
    <p v-if="!list.length" class="col-span-full py-4 text-center opacity-50">{{ tr("見つかりません", "No matches") }}</p>
  </div>
  <!-- 3 行目から下 -->
  <Disclosure v-if="fold && (rest > 0 || more) && list.length > cols * 2" :open="more" @update:open="(v: boolean) => { more = v; if (v) emit('expand'); else emit('collapse'); }" :rest="rest" bar />
  <!-- 「もっと見る」が無い時も、その分は下を空ける (ぎりぎりで切らない、2026-10-12 オーナーの決まり) -->
  <div v-else class="g-list-end" aria-hidden="true" />
  </div>
</template>
