<!--
  GemCorrupt.vue — ジェムコラプトの賭け (2026-09-12、「ヴァールの天秤」の 1 つ)
  決まり: A-30 (ジェムの一覧は gems-client.json だけ)・A-31 (道は 5 つ) (docs/spec/app.md)
  ジェムを選ぶ → 売値 3 つ (レベル 21 / 品質 23% / 完成品) を trade2 で取る or 手入力 →
  自作 / 自作で賭けない / 21 を買って賭け / 23% を買って賭け / 完成品を買う の 5 つの道を「1 回あたりの期待収支」で比べる (完成品 1 個の実質コストも併記)。
    views/gem-corrupt/model.ts         期待値モデル (純粋関数)
    views/gem-corrupt/useGemCorrupt.ts 状態 / 相場 / trade2
    views/gem-corrupt/ledger.ts        収支 (実績入力、ジェムごとの帳簿)
    i18n/gems-client.json              ジェム一覧 (GGG クライアント由来)
-->
<script setup lang="ts">
import GemName from "../components/decor/GemName.vue";
import { computed, nextTick, onMounted, ref, shallowRef, watch, type ComputedRef } from "vue";
import { runsOf, type RouteId } from "./gem-corrupt/model";
import { ATTEMPT_OPTIONS } from "./gem-corrupt/ui";
import BaseCard from "../components/decor/BaseCard.vue";
import { GEMS, useGemCorrupt } from "./gem-corrupt/useGemCorrupt";
import { useGemSale } from "./gem-corrupt/use-gem-sale";
import { useGemExchange } from "./gem-corrupt/use-gem-exchange";
import { recordHistory } from "../services/history";
import { pendingGemCorrupt } from "../state/app-nav";
import CurrencyPicker from "../components/vaal-scales/CurrencyPicker.vue";
import ScreenHeader from "../components/ScreenHeader.vue";
import { useGemLedger } from "./gem-corrupt/ledger";
import { useRunAmount } from "./gem-corrupt/run-amount";
import SalePanel from "./gem-corrupt/SalePanel.vue";
import MaterialsPanel from "./gem-corrupt/MaterialsPanel.vue";
import AssumptionsPanel from "./gem-corrupt/AssumptionsPanel.vue";
import RoutesPanel from "./gem-corrupt/RoutesPanel.vue";
import LedgerPanel from "./gem-corrupt/LedgerPanel.vue";
import WatchToggleButton from "../components/WatchToggleButton.vue";
import { useEditAbove } from "./gem-corrupt/edit-above";

// アプリは売値を取引所から自動・素材は取引所のペアのレートも比べる (案 F、Web は use-gem-sale-manual)
const g = useGemCorrupt({ sale: useGemSale, exchange: useGemExchange, record: recordHistory });
// 売値と捌き速度 (時計・巡回の読み直しを含む) は SalePanel.vue が自分で面倒を見る
onMounted(() => {
  void g.loadMarket();
});

const listOpen = ref(false);
/**
 * 自動ジェム監視の表の「計算 ↗」から来た時 (state/app-nav.ts の openGemCorrupt):
 * そのジェムを選ぶ → 選んだ時の自動取得 (trade2 で売値 3 件) が走って計算が始まる。
 * 上へ戻すのはヴァールの天秤の中の枠 (VaalScales.vue の data-vaal-scroller)。main はスクロールしない。
 */
const rootEl = ref<HTMLElement | null>(null);
watch(
  pendingGemCorrupt,
  (nameEn) => {
    if (!nameEn) return;
    pendingGemCorrupt.value = null;
    const gem = GEMS.find((x) => x.en === nameEn);
    if (!gem) return;
    listOpen.value = false;
    if (g.selected.value?.en !== gem.en) g.select(gem);
    void nextTick(() => rootEl.value?.closest<HTMLElement>("[data-vaal-scroller]")?.scrollTo({ top: 0 }));
  },
  { immediate: true },
);

function onQueryInput(): void {
  listOpen.value = true;
  hi.value = 0;
  if (g.selected.value && g.query.value !== g.selected.value.ja) g.selected.value = null;
}

/** 候補リストのキーボード操作 (オーナー要望 2026-09-13): ↑↓ で選び、Enter で確定、Esc で閉じる */
const hi = ref(0);
const listEl = ref<HTMLUListElement | null>(null);
function scrollHiIntoView(): void {
  void nextTick(() => {
    const li = listEl.value?.children[hi.value] as HTMLElement | undefined;
    li?.scrollIntoView({ block: "nearest" });
  });
}
function onQueryKeydown(e: KeyboardEvent): void {
  const n = g.matches.value.length;
  const visible = listOpen.value && !g.selected.value && n > 0;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!visible) {
      listOpen.value = true;
      return;
    }
    const d = e.key === "ArrowDown" ? 1 : -1;
    hi.value = (hi.value + d + n) % n;
    scrollHiIntoView();
  } else if (e.key === "Enter") {
    if (!visible) return;
    e.preventDefault();
    const m = g.matches.value[Math.min(hi.value, n - 1)];
    if (m) g.select(m);
  } else if (e.key === "Escape") {
    listOpen.value = false;
  }
}

// 収支 (実績入力) は views/gem-corrupt/ledger.ts へ (画面は LedgerPanel.vue)
/**
 * 「N 回やった場合」の N (useGemCorrupt が持つ。素材を買う通貨の在庫の判断にも使う)。
 * ジェムごとに収支へ保存されるので、開き直すとそのジェムで入れた回数に戻る。
 */
const attempts = g.attempts;
/** 比べる量 (回数 / 予算) と、それで決める最も得。経路の比較と収支 (帳簿の道の既定) が同じ物を見る (12-22 オーナー「アプリも合わせてくれ」) */
const run = useRunAmount(g, attempts);
/**
 * 収支 (帳簿) の回数。回数で比べる時は回数の欄のまま、予算で比べる時は帳簿の道が予算で回せる一番多い回数 (runsOf = n 回の費用 ≤ 予算)。
 * Web (use-vaal-web.ts の ledgerAttempts) と同じ (A-35 12-23、オーナー「そろえる」)。前は予算で比べても回数の欄の値のままで、答えの回数とずれた。
 * 書く時 (帳簿がジェムの保存した回数を戻す・収支の回数欄) は回数の方へ、プルダウンにある数 (5〜100) だけ (予算で回せる回数 32 などを回数へ戻さない)
 */
const lateRouteId = shallowRef<ComputedRef<RouteId> | null>(null); // 帳簿の道は帳簿の後で決まるので、ここから読む
const ledgerAttempts = computed<number>({
  get: () => {
    if (!run.byBudget.value) return attempts.value;
    const r = g.routes.value.find((x) => x.id === lateRouteId.value?.value);
    return r?.ok ? (runsOf(r, run.amount.value) ?? 0) : 0;
  },
  set: (n) => {
    if (!run.byBudget.value && ATTEMPT_OPTIONS.includes(n)) attempts.value = n;
  },
});
const ledgerApi = useGemLedger(g, ledgerAttempts, run.bestId);
lateRouteId.value = ledgerApi.ledgerRouteId;
/** 収支の「上で直す」→ 上の売値・素材の欄へ (値段は上 1 か所、A-35 12-23。Web の editAbove と同じ形) */
const edit = useEditAbove();
// 予算か比べ方を変えたら、収支の使った数・売れた数の手入力を消して期待値に戻す (上が変わったら下は既定へ、A-35 12-23。Web の use-vaal-web と同じ)
watch([run.budgetTyped, run.compareMode], () => ledgerApi.clearTyped(), { deep: true });

</script>

<template>
  <section ref="rootEl" class="@container block px-5 py-2 text-[var(--exile-color-text-primary)]">
    <!-- 画面名は上の帯 (ヴァールの天秤 > ジェムコラプトの賭け) に出しているので title は渡さない (2026-10-03) -->
    <ScreenHeader :error="g.marketError.value ? `相場の取得失敗 (poe.ninja): ${g.marketError.value}` : null">
      レベル 21 · 品質 23% のジェムを手に入れる 4 つの経路 (自作 / レベル 21 を買って賭ける / 品質 23% を買って賭ける / 完成品を買う) を「1 回あたりの期待収支」で比べます。
      <template #source>
        素材価格: カレンシー相場の値{{ g.league.value ? ` (${g.league.value.Value})` : "" }} · {{ g.marketLabel.value }} / 売値: trade2 最安 (取得ボタン) か手入力 / ジェム一覧と素材の説明: ゲームクライアント
      </template>
      <template #controls><CurrencyPicker /></template>
    </ScreenHeader>

    <!-- ジェム選択 (候補リストがカードからはみ出すので overflow を解放し、最前面に出す) -->
    <BaseCard class="mb-4 !overflow-visible relative z-30">
      <div class="p-4 pl-5 flex flex-wrap gap-4 items-start">
        <div class="relative w-80">
          <label class="block text-[10px] tracking-wider text-[var(--exile-color-text-tertiary)] mb-1">ジェム (日本語 / 英語で検索)</label>
          <input
            v-model="g.query.value"
            type="text"
            spellcheck="false"
            placeholder="例: アーク / Cast on Critical"
            class="w-full text-[13px] px-2 py-1.5 rounded bg-[var(--exile-color-bg-surface)] border border-[var(--exile-color-border-subtle)] focus:outline-none focus:border-[var(--exile-color-accent-focus)]"
            @input="onQueryInput"
            @focus="listOpen = true"
            @blur="listOpen = false"
            @keydown="onQueryKeydown"
          />
          <ul
            v-if="listOpen && !g.selected.value && g.matches.value.length > 0"
            ref="listEl"
            class="absolute z-50 mt-1 w-full max-h-72 overflow-y-auto rounded border border-[var(--exile-color-border-brass)] bg-[var(--exile-color-bg-elevated)] shadow-lg"
          >
            <li
              v-for="(m, i) in g.matches.value"
              :key="m.en"
              class="px-2 py-1 text-[13px] cursor-pointer flex items-baseline gap-2"
              :class="i === hi ? 'bg-[var(--exile-color-bg-surface)] text-[var(--exile-color-accent-focus)]' : 'hover:bg-[var(--exile-color-bg-surface)]'"
              @mouseenter="hi = i"
              @mousedown.prevent="g.select(m)"
            >
              <span>{{ m.ja }}</span>
              <span class="text-[11px] text-[var(--exile-color-text-tertiary)] truncate">{{ m.en }}</span>
              <span v-if="m.spirit" class="ml-auto text-[10px] px-1 rounded bg-[#6AA0B8]/25 text-[#9CC9DA]">スピリット</span>
              <span v-else-if="m.kind === 'meta'" class="ml-auto text-[10px] px-1 rounded bg-[#9B7BCC]/25 text-[#C7A7E5]">メタ</span>
            </li>
          </ul>
        </div>
        <div v-if="g.selected.value" class="text-[13px] leading-relaxed">
          <!-- 名前の横に監視へ入れる / 外すボタン (自動ジェム監視へ足す口はここだけ、A-41。オーナー 2026-09-26) -->
          <div class="flex items-center gap-2">
            <span class="font-display tracking-[0.06em] text-[var(--exile-color-accent-focus)] text-base"><GemName :en="g.selected.value.en" :label="g.selected.value.ja" /></span>
            <WatchToggleButton :gem-en="g.selected.value.en" :name-ja="g.selected.value.ja" class="text-[11px] py-0.5" />
          </div>
          <div class="text-[11px] text-[var(--exile-color-text-secondary)]">
            {{ g.selected.value.en }} · {{ g.selected.value.spirit ? "スピリットジェム (原石はスピリット用)" : "スキルジェム" }}
            <span v-if="g.selected.value.kind === 'meta'"> · メタジェム</span>
            <span v-if="g.selected.value.minLevel > 0"> · 必要レベル {{ g.selected.value.minLevel }}</span>
          </div>
        </div>
        <p v-else class="text-[12px] text-[var(--exile-color-text-tertiary)] self-center">ジェムを選ぶと売値の検索と収支が出ます。</p>
      </div>
    </BaseCard>

    <div class="grid grid-cols-1 @6xl:grid-cols-2 gap-4 mb-4">
      <SalePanel :g="g" :edit="edit" />

      <MaterialsPanel v-model:attempts="attempts" :g="g" :edit="edit" />
    </div>

    <RoutesPanel v-model:attempts="attempts" :g="g" :run="run" />

    <LedgerPanel :g="g" :api="ledgerApi" :run="run" :edit="edit" />

    <!-- 前提 -->
    <AssumptionsPanel :g="g" />

    <footer class="text-[11px] text-[var(--exile-color-text-tertiary)] flex items-center gap-4 flex-wrap">
      <span>ジェム一覧 / 素材の名前と説明: ゲームクライアント (SkillGems, BaseItemTypes, GemTags, CurrencyItems)</span>
      <span>素材価格: カレンシー相場の値 (poe.ninja 由来)</span>
      <span>売値: trade2 (取得ボタンは検索 3 回、鑑定は API 不使用)</span>
    </footer>
  </section>
</template>

