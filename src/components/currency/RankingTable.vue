<!--
  RankingTable.vue — 1 アイテム = 1 行、値段 + 過去 7 日
  値段はこの画面だけの表示通貨で 1 種類 (最安値 = 神 → カオス → 高貴)。横の「取引の推奨」は一番よく取引される通貨 (poe.ninja、A-13)。言葉は日英 (Web の英語の画面)、スマホは # と 7 日の線を出さない (A-19)。
  オーナー指示 2026-09-26:「0.003 神とか 3 種類並ぶと気持ち悪いし目移りする。カレンシーは 1 種類に統一」
  CurrencyRanking.vue から切り出し (2026-09-07)。行ホバーは親へ emit (効果カード表示用)。
  ★ お気に入り (A-17c): 名前の左の ☆ / ★ で覚える口 (views/currency/currency-fav.ts) を呼ぶ。★ の物だけの表は左の分類の「★ お気に入り」で同じ部品を使う
  決まり: A-13 (表)・A-14 (換算は行に入っているそのリーグのレートの値段で。相場ストアのレートは使わない)・A-15 (名前はカードと同じ)
-->
<script setup lang="ts">
import { computed } from "vue";
import type { ItemTrend, RankedItem } from "../../api/poe2scout";
import { fmt } from "../../views/currency/format";
import { rankingName } from "../../views/currency/currency-ranking-cache";
import { tr } from "../../i18n/lang";
import { currencyJa, rankingCurrency } from "../../state/display-currency";
import Sparkline from "./Sparkline.vue";
import { isFav, toggleFav } from "../../views/currency/currency-fav";

const props = defineProps<{
  rows: RankedItem[];
  divineIcon: string;
  chaosIcon: string;
  exaltedIcon: string;
  /** 行の 7 日の線 (poe.ninja の線、A-17) */
  rowTrend: (p: RankedItem) => ItemTrend | undefined;
  /** 開いている行 (押すと右の欄に値段の推移、A-17b) */
  openId?: string | null;
}>();
const emit = defineEmits<{ hover: [p: RankedItem, ev: MouseEvent]; move: [ev: MouseEvent]; leave: []; select: [p: RankedItem]; /** ★ が 30 品を超えて足せなかった (A-17c) */ favFull: [] }>();
/** ☆ / ★ を押す (行を押した時の推移の欄は開かない、A-17c) */
function onStar(p: RankedItem) {
  if (toggleFav(p.apiId) === "full") emit("favFull");
}

/** 通貨の名前 (今の言葉で。英語は界隈の略し方 div / c / ex = display-currency と同じ、A-19) */
const JA = { get divine() { return currencyJa("divine"); }, get chaos() { return currencyJa("chaos"); }, get exalted() { return currencyJa("exalted"); } };
type Cur = "divine" | "chaos" | "exalted";
/**
 * 表示通貨での値段。行の 神・カオス・高貴 の値段はランキングのリーグのレートで作ってあるので、それをそのまま選ぶ (A-14)。
 * 最安値は 神 → 1 未満ならカオス → それも 1 未満なら高貴 (display-currency の段と同じ)
 */
function unitOf(p: RankedItem): { value: number; cur: Cur } {
  const byCur: Record<Cur, number> = { divine: p.divinePrice, chaos: p.chaosPrice, exalted: p.exaltedPrice };
  const ch = rankingCurrency.choice.value;
  if (ch !== "cheapest") return { value: byCur[ch], cur: ch };
  for (const c of ["divine", "chaos"] as const) if (Math.abs(byCur[c]) >= 1) return { value: byCur[c], cur: c };
  return { value: byCur.exalted, cur: "exalted" };
}
/**
 * 行ごとの値段 (2026-09-26 オーナー:「前提は適正のルールで表示。一番安く取引できるのを横に 1 つ置いとこか、取引時の推奨カレンシー」)。
 *   main: 相場の値段を表示通貨で (最安値なら 神 → 1 未満はカオス → 1 カオス未満は高貴)
 *   rec:  一番よく取引される通貨 (poe.ninja の maxVolumeCurrency、A-13)。「51.4/個 カオス」の形。
 *         値段の列と同じ通貨でも出す (オーナー 12-21「ア」)。神・カオス・高貴以外の時だけ null (「—」)
 */
const cells = computed(() => {
  const m = new Map<string, { main: { value: number; cur: Cur; label: string }; rec: { value: number; cur: Cur; label: string } | null }>();
  for (const p of props.rows) {
    const u = unitOf(p);
    // 最安値の時は高貴のペアも込み (通貨を選んでいる時はカオスと神だけ。この画面だけの表示通貨、2026-10-04)
    const bp = rankingCurrency.withExalted.value ? (p.bestPayAny ?? p.bestPay) : p.bestPay;
    m.set(p.apiId, {
      main: { value: u.value, cur: u.cur, label: JA[u.cur] },
      // 値段の列と同じ通貨でも出す (オーナー 12-21「ア」、09-26「推奨が同じなら表示はいらない」の置き換え、A-13)
      rec: bp ? { value: bp.perUnit, cur: bp.currency, label: JA[bp.currency] } : null,
    });
  }
  return m;
});
function iconOf(c: Cur): string {
  return c === "divine" ? props.divineIcon : c === "chaos" ? props.chaosIcon : props.exaltedIcon;
}
</script>

<template>
  <!-- 枠は持たない (カレンシーランキングの右の 1 つの枠の中) -->
  <!-- 表の置き場の幅 (@container) が全部の列の入る幅 (@max-[W]) より狭い時だけ、順位と 7 日の線を出さず名前を折って値段・取引の推奨に譲る (推移の欄を開いたアプリ 1440・1280 など。01-02、A-13) -->
  <div class="g-plain overflow-hidden @container">
    <table class="w-full text-base">
      <thead class="bg-[var(--exile-color-bg-surface)] text-xs uppercase tracking-wider text-[var(--exile-color-text-secondary)]">
        <tr>
          <th class="text-left px-3 py-3 whitespace-nowrap max-sm:hidden @max-[660px]:hidden">#</th>
          <th class="text-left px-3 py-3 whitespace-nowrap max-sm:px-2">{{ tr("アイテム", "Item") }}</th>
          <th class="text-right px-3 py-3 whitespace-nowrap max-sm:px-1">{{ tr("値段", "Price") }}</th>
          <th class="text-right px-3 py-3 whitespace-nowrap max-sm:px-1" :title="tr('一番よく取引される通貨 (poe.ninja)', 'The currency it is traded for most (poe.ninja)')">{{ tr("取引の推奨", "Trade in") }}</th>
          <!-- スマホは 7 日の線を出さない (幅が足りない、A-19) -->
          <th class="text-right px-3 py-3 whitespace-nowrap max-sm:hidden @max-[660px]:hidden">{{ tr("過去7日間", "Last 7 days") }}</th>
        </tr>
      </thead>
      <tbody>
        <!-- 行の区切りは 1 行おきの薄い地で (1px の線は窓に合わせた拡大で太さがばらついた。2026-10-09) -->
        <!-- 行を押すと右の欄に値段の推移 (A-17b、2026-12-21 オーナー「クリックで忍者よろしく値段の推移見ようか」) -->
        <tr
          v-for="(p, i) in rows"
          :key="p.apiId"
          class="hover:bg-[var(--exile-color-bg-elevated)] transition cursor-pointer"
          :class="[i % 2 ? 'bg-white/[0.025]' : '', openId === p.apiId ? '!bg-[var(--exile-color-bg-elevated)]' : '']"
          @click="emit('select', p)"
        >
          <td class="px-3 py-3 text-[var(--exile-color-text-secondary)] tabular-nums whitespace-nowrap max-sm:hidden @max-[660px]:hidden">{{ i + 1 }}</td>
          <td class="px-3 py-3 whitespace-nowrap max-sm:px-2 max-sm:whitespace-normal @max-[660px]:whitespace-normal">
            <div class="flex items-center gap-2 whitespace-nowrap max-sm:whitespace-normal @max-[660px]:whitespace-normal">
              <!-- ★ お気に入り (A-17c、形と言葉はヴァールの天秤の ★ にそろえる) -->
              <button
                type="button"
                class="cur-star"
                :class="{ on: isFav(p.apiId) }"
                :aria-pressed="isFav(p.apiId)"
                :title="isFav(p.apiId) ? tr('お気に入りから外す', 'Unfavorite') : tr('お気に入り', 'Favorite')"
                data-ui="market-fav"
                @click.stop="onStar(p)"
              >{{ isFav(p.apiId) ? "★" : "☆" }}</button>
              <img v-if="p.icon" :src="p.icon" :alt="p.text" class="w-6 h-6 object-contain shrink-0" loading="lazy" />
              <!-- 名前に乗せると色が変わる (下線の点線はチカチカするので外した、2026-10-09)。名前にカーソルでゲームと同じカード (ユニーク装備価格推移と同じ。オーナー 2026-09-26「列でホバーしちゃうね」) -->
              <span
                class="g-hover-name text-[var(--exile-color-text-primary)]"
                @mouseenter="(ev) => emit('hover', p, ev)"
                @mousemove="(ev) => emit('move', ev)"
                @mouseleave="emit('leave')"
                >{{ rankingName(p.text) }}</span
              >
            </div>
          </td>
          <td class="px-2 py-3 text-right max-sm:px-1">
            <div class="flex items-center justify-end gap-1 text-sm tabular-nums whitespace-nowrap">
              <span class="text-[var(--exile-color-accent-focus)]">{{ fmt(cells.get(p.apiId)!.main.value) }}</span>
              <img v-if="iconOf(cells.get(p.apiId)!.main.cur)" :src="iconOf(cells.get(p.apiId)!.main.cur)" :alt="cells.get(p.apiId)!.main.label" class="w-5 h-5 object-contain" loading="lazy" />
              <span v-else class="text-xs text-[var(--exile-color-text-secondary)]">{{ cells.get(p.apiId)!.main.label }}</span>
            </div>
          </td>
          <!-- 取引の推奨: 一番よく取引される通貨 (A-13) -->
          <td class="px-2 py-3 text-right max-sm:px-1">
            <div v-if="cells.get(p.apiId)!.rec" class="flex flex-wrap items-center justify-end gap-x-1 text-xs tabular-nums text-[var(--exile-color-text-secondary)]" :title="tr(`${cells.get(p.apiId)!.rec!.label}で一番よく取引されている (poe.ninja、1 個あたりの値段)`, `Traded for ${cells.get(p.apiId)!.rec!.label} most often (poe.ninja, price each)`)">
              <!-- いつも「数字/個」の形 (51.4/個 カオス)。オーナー 2026-09-26「/個にしようか、数字の後」。
                   「13.4/個」と「(絵) カオス」はそれぞれ途中で折らない。幅が足りない時だけ 2 つの間で 2 行にする (01-02 オーナー「おけすすめて」、先に譲るのは名前の側) -->
              <span class="whitespace-nowrap">{{ fmt(cells.get(p.apiId)!.rec!.value) }}{{ tr("/個", "/ea") }}</span>
              <span class="inline-flex items-center gap-1 whitespace-nowrap">
                <img v-if="iconOf(cells.get(p.apiId)!.rec!.cur)" :src="iconOf(cells.get(p.apiId)!.rec!.cur)" :alt="cells.get(p.apiId)!.rec!.label" class="w-4 h-4 object-contain" loading="lazy" />
                <span>{{ cells.get(p.apiId)!.rec!.label }}</span>
              </span>
            </div>
            <div v-else class="text-xs text-[var(--exile-color-text-tertiary)]" :title="tr('神・カオス・高貴以外の通貨でよく取引されている', 'Mostly traded for a currency other than div, c or ex')">—</div>
          </td>
          <td class="px-2 py-3 max-sm:hidden @max-[660px]:hidden">
            <Sparkline v-if="rowTrend(p) && rowTrend(p)!.spark.length >= 2" :trend="rowTrend(p)!" class="gap-2" />
            <div v-else class="text-right text-xs text-[var(--exile-color-text-tertiary)] pr-1">—</div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* ★ お気に入り (A-17c)。☆ は薄い字、★ は差し色 (ヴァールの天秤の .vw-star と同じ大きさ) */
.cur-star { flex-shrink: 0; width: 20px; color: var(--exile-color-text-tertiary); font-size: 18px; line-height: 1; transition: color 0.15s; }
.cur-star.on { color: var(--exile-color-accent-focus); }
.cur-star:hover { color: var(--exile-color-text-primary); }
.cur-star.on:hover { color: var(--exile-color-accent-focus); filter: brightness(1.25); }
</style>
