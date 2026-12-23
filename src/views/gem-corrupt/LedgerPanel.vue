<!--
  LedgerPanel.vue — 収支 (実績入力)。計算の本体は gem-corrupt/ledger.ts
  2026-09-19 に GemCorrupt.vue から切り出した。中身は変えていない。
  決まり: A-35 (帳簿)
  12-23 (オーナー「アプリもウェブに合わせて同じ仕組みで」、Web 1.0.42 にそろえた): 値段 (素材の単価・ジェムの値段・売値) は上 (① 売値・② 素材) の 1 か所だけ。
  収支の単価・売値は上の値を映す字 + 行ごとの「上で直す」(押すと上のその欄が開いて移り印が付く、edit-above.ts)。「その他」だけ収支の中で直す。
  前の「回数を入れた時に単価を固定 (09-16)」「今の相場に更新」「収支の中の単価・売値の上書き」はやめた。
  答えが出ない時 (予算不足・不足) は収支も合計を出さず答えと同じ字で止める
  数え方は Web と同じ web/vaal/ledger-exact.ts (オーナー 12-23「アプリもウェブに合わせて同じ仕組みで」): 単価・売値は切り上げ・切り下げず答えと同じ値、
  売れた数も 回数 × 1 回の期待の数 を切り捨てた整数で始めるので、数を直さなければ 収支 = 経路の比較の答え (n 回の収支)。
  前は単価を切り上げ・売値を切り下げ、売れた数は 0 から手で打っていた (09-20 の「経費は多く、収入は厳しく」・12-21)
-->
<script setup lang="ts">
import BaseCard from "../../components/decor/BaseCard.vue";
import MoneyInput from "../../components/vaal-scales/MoneyInput.vue";
import CountInput from "../../components/CountInput.vue";
import AttemptsSelect from "../../components/AttemptsSelect.vue";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import { fmtQty, type GemLedgerApi } from "./ledger";
import { evClass, fmtBuy, money, TYPE_HERE_CLASS, TYPE_HERE_TEXT_CLASS } from "./ui";
import { currencyJa } from "../../state/display-currency";
import type { useGemCorrupt } from "./useGemCorrupt";
import type { RunAmountApi } from "./run-amount";
import type { EditAboveApi } from "./edit-above";
import { computed } from "vue";
import { SALE_KEYS } from "./row-query";
import { saleKeyOf, type RowKey, type SoldKey } from "./ledger-book";
import { useExactLedger } from "../../web/vaal/ledger-exact";

const props = defineProps<{ g: ReturnType<typeof useGemCorrupt>; api: GemLedgerApi; run: RunAmountApi; edit: EditAboveApi }>();
const g = props.g;
const {
  ledger, ledgerRouteId,
  setAttemptsValue, setRoute, setQtyValue, setSoldValue, setEach,
  clearEach,
} = props.api;
/** 表と合計は答えと同じ数え方 (Web の LedgerCard と同じ部品、A-35 12-23) */
const E = useExactLedger(g, props.api);
const ledgerRows = E.rows;
const ledgerSales = E.sales;
const ledgerTotals = computed(() => ({
  ...E.totals.value,
  missingCost: E.rows.value.some((r) => r.qty > 0 && r.cost == null),
  missingSale: E.sales.value.some((r) => r.qty > 0 && r.revenue == null),
}));
/** 数を打つ (「全部 0 に」の後の入れる印を外す、U-31) */
function setUsed(key: RowKey, v: number | null): void {
  E.touch(key);
  setQtyValue(key, v);
}
function setSold(key: SoldKey, v: number | null): void {
  E.touch(key);
  setSoldValue(key, v);
}
const goEditAbove = props.edit.goEditAbove;

/**
 * 答えが出ない時は収支も合計を出さず、答え (③ 経路の比較の行) と同じ字で止める (A-35 12-23、Web の LedgerCard と同じ線)。
 * 予算で 1 回分に届かない = 予算不足、素材・値段が欠けて道が計算できない = 不足: 何が
 */
const stop = computed<string | null>(() => {
  const r = g.routes.value.find((x) => x.id === ledgerRouteId.value);
  if (!r) return null;
  if (!r.ok) return `不足: ${r.missing.join("、")}`;
  if (props.run.short(r)) return "予算不足 (この予算では 1 回分に届かない)";
  return null;
});
/** 上で手で直した値段か (素材 = materialOverrides が each に入る、買うジェム = ① 売値の handSale)。琥珀の字にする */
function handAbove(r: { key: RowKey; each: number | null }): boolean {
  const sk = saleKeyOf(r.key);
  return sk ? g.handSale?.value[sk] != null : r.each != null;
}
/** 「売値を相場に戻す」: 上 (① 売値) で手で直した 3 つの売値と、収支の「その他」の売値を消す */
function clearSale(): void {
  for (const k of SALE_KEYS) g.setHandSale?.(k, null);
  clearEach();
}

/**
 * 素材の費用は素材表と同じく「買う通貨」の単位で出す (2026-10-04 オーナー「素材代そのまま収支の経費でも表示して、合計だけ何神とかカオスとか」)。
 * 単価を手で入れた行と、相場の方が安い / 固定した単価が今の取引所の値と違う行は、これまで通り表示通貨で出す
 */
function buyCost(r: { key: string; each: number | null; market: number | null; qty: number }): string | null {
  if (r.each != null) return null;
  const apiId = g.materialApiIds.value.find((m) => m.key === r.key)?.apiId;
  const buy = g.bestBuy(apiId);
  const base = r.market;
  if (!buy || base == null || buy.exalted <= 0 || Math.abs(base - buy.exalted) > buy.exalted * 0.02) return null;
  return `${fmtBuy(buy.perUnit * r.qty)} ${currencyJa(buy.currency)}`;
}
</script>

<template>
    <BaseCard class="mb-4">
      <div class="p-4 pl-5">
        <div class="flex items-baseline justify-between mb-2 gap-2 flex-wrap">
          <h2 class="text-sm font-bold text-amber-100"><span class="mr-2 rounded-full bg-amber-500/80 px-2 py-0.5 text-[11px] font-bold text-black">4</span>
            収支<span v-if="g.selected.value" class="text-[12px] text-[var(--exile-color-text-secondary)] tracking-normal"> · {{ g.selected.value.ja }}</span>
          </h2>
          <div class="flex items-center gap-3 flex-wrap text-[11px] text-[var(--exile-color-text-secondary)]">
            <!-- 画面の上と同じ表示通貨のプルダウン (同じ値につながっている。オーナー 2026-10-04「収支のとこにも同期できる同じプルダウン」) -->
            <CurrencyPicker />
            <span>使った数も売れた数も期待値 (整数に切り捨て) で入っている (このままなら収支 = 経路の比較の答え)。実際と違う数だけ上書き。値段は上で直す</span>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" title="手で打った使った数・売れた数を消して、回数から出る期待値に戻します (回数・経路・値段はそのまま)" @click="E.toExpected">数を期待値に戻す</button>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" title="上で手で直した売値と「その他」の売値を消して、取引所の最安に戻します" @click="clearSale">売値を相場に戻す</button>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" title="使った数・売れた数を全部 0 にして、実際の数を打てるようにします (「数を期待値に戻す」で戻せます)" @click="E.zeroCounts">全部 0 に</button>
          </div>
        </div>
        <p v-if="!g.selected.value" class="text-[12px] text-[var(--exile-color-text-tertiary)]">ジェムを選ぶと、そのジェムの帳簿が出ます。</p>
        <template v-else>
          <div class="mb-2 flex items-center gap-x-4 gap-y-1 flex-wrap text-[11px] text-[var(--exile-color-text-secondary)]">
            <label class="inline-flex items-center gap-2 min-w-0 max-w-full">
              経路
              <select :value="ledger.route ?? ''" class="num w-72 max-w-full min-w-0" @change="setRoute">
                <option value="">最も得に合わせる{{ run.best.value ? ` (${run.best.value.label})` : "" }}</option><!-- 最も得は経路の比較で選んだ物差し (回数 / 予算) の収支の期待値で決める (run-amount.ts、12-22) -->
                <option v-for="r in g.routes.value" :key="r.id" :value="r.id">{{ r.label }}</option>
              </select>
            </label>
            <label class="inline-flex items-center gap-2">
              回数
              <!-- 素材・経路の回数と同じプルダウン (同じ値につながっている。オーナー 2026-09-26「収支の回数も同じようなプルダウン式に、同期させる感じで」) -->
              <!-- 予算で比べる時は帳簿の道が予算で回せる一番多い回数 (Web と同じ、A-35 12-23 オーナー「そろえる」)。回数は経路の比較の予算で変わる -->
              <span v-if="run.byBudget.value" class="tabular-nums text-[var(--exile-color-text-primary)]" data-ui="vaal-app-ledger-runs" title="予算で比べている時は、この経路を予算で回せる一番多い回数 (経路の比較の予算を変えると変わる)">{{ ledger.attempts }} 回 (予算で回せる回数)</span>
              <AttemptsSelect v-else :model-value="ledger.attempts" @update:model-value="setAttemptsValue($event)" />
            </label>
            <!-- 答えが出ない時は答えと同じ字 (A-35 12-23) -->
            <span v-if="stop" class="text-amber-300" data-ui="vaal-app-ledger-stop">{{ stop }}</span>
          </div>
          <!--
            オーナー指摘 (2026-09-17): 数字を打つと表の幅が動いて画面全体がズレる。
            自動列幅だと中身の桁数で毎回配分し直されるため、table-fixed + colgroup で固定する。
          -->
          <div class="overflow-x-auto">
          <table class="w-full table-fixed min-w-[36rem] text-[12px] break-words">
            <colgroup>
              <col />
              <col class="w-[13rem]" />
              <col class="w-[11rem]" />
              <col class="w-[8rem]" />
            </colgroup>
            <thead class="text-[10px] tracking-wider text-[var(--exile-color-text-tertiary)]">
              <tr>
                <th class="text-left font-normal pb-1">素材</th>
                <th class="text-right font-normal pb-1 pl-3">単価 (上の値段)</th>
                <th class="text-right font-normal pb-1 pl-3">使った数 (空欄は 1 回の数 × 回数)</th>
                <th class="text-right font-normal pb-1 pl-3">費用</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ledgerRows" :key="r.key" class="border-t border-[var(--exile-color-border-subtle)]">
                <td class="py-1.5 pr-2">
                  <div>{{ r.label }}</div>
                  <div v-if="r.hint" class="text-[10px] text-[var(--exile-color-text-tertiary)]">{{ r.hint }}</div>
                </td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">
                  <!-- 単価は上 (② 素材・① 売値) の値を映すだけ (A-35 12-23)。上で手で直した値は琥珀の字 -->
                  <span :class="handAbove(r) ? 'text-amber-300' : ''">{{ money(r.unit) }}</span>
                  <button type="button" class="ml-1 text-[10px] underline text-[var(--exile-color-text-tertiary)] hover:text-[var(--exile-color-accent-focus)]" title="値段は上の 1 か所で直す (直すと経路の答えも収支も一緒に変わる)" :data-ui="`vaal-app-ledger-each=${r.key}:edit`" @click="goEditAbove(r.key)">上で直す</button>
                </td>
                <td class="py-1.5 pl-3 text-right">
                  <CountInput :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="E.pending.value.has(r.key) ? TYPE_HERE_CLASS : r.override != null ? 'ring-1 ring-amber-500/70 rounded' : ''" @update:model-value="setUsed(r.key, $event)" />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.override != null ? '' : 'invisible'" :disabled="!(r.override != null)" title="手で入れた数を消して期待値に戻す" @click="setUsed(r.key, null)">×</button>
                </td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ buyCost(r) ?? money(r.cost) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">費用合計</td>
                <td></td>
                <td></td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ stop ? "—" : money(ledgerTotals.cost) }}</td>
              </tr>
            </tbody>
            <thead class="text-[10px] tracking-wider text-[var(--exile-color-text-tertiary)]">
              <tr>
                <th class="text-left font-normal pt-3 pb-1">売れた物</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">1 個の売値 (上の売値。「その他」だけここで直す)</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">売れた数</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">売上</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ledgerSales" :key="r.qtyKey" class="border-t border-[var(--exile-color-border-subtle)]">
                <td class="py-1.5 pr-2">{{ r.label }}</td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">
                  <!-- 「その他」は上に欄が無いのでここで直す。ほかの 3 つは上 (① 売値) の値を映し、「上で直す」で上へ (A-35 12-23) -->
                  <template v-if="r.slot === 'other'">
                    <MoneyInput :model-value="r.each" :placeholder-exalted="r.price" width="w-24" :class="r.each != null ? 'ring-1 ring-amber-500/70 rounded' : ''" data-ui="vaal-app-ledger-other" @update:model-value="setEach(r.eachKey, $event)" />
                    <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.each != null ? '' : 'invisible'" :disabled="!(r.each != null)" title="手で入れた売値を消して既定 (前提の割合から出した平均) に戻す" @click="setEach(r.eachKey, null)">×</button>
                  </template>
                  <template v-else>
                    <span :class="g.handSale?.value[r.slot] != null ? 'text-amber-300' : ''">{{ money(r.price) }}</span>
                    <button type="button" class="ml-1 text-[10px] underline text-[var(--exile-color-text-tertiary)] hover:text-[var(--exile-color-accent-focus)]" title="値段は上の 1 か所で直す (直すと経路の答えも収支も一緒に変わる)" :data-ui="`vaal-app-ledger-price=${r.qtyKey}:edit`" @click="goEditAbove(r.eachKey)">上で直す</button>
                  </template>
                </td>
                <td class="py-1.5 pl-3 text-right">
                  <!-- 売れた数は 回数 × 1 回の期待の数 を切り捨てた整数で始める (Web と同じ、A-35 12-23)。実際の数を打つまでは入れる印 (U-31、12-23「デフォで入力ないものは目立たせる必要ある」) -->
                  <CountInput :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="r.override != null && !E.pending.value.has(r.qtyKey) ? 'ring-1 ring-amber-500/70 rounded' : TYPE_HERE_CLASS" data-ui="vaal-app-sold" @update:model-value="setSold(r.qtyKey, $event)" />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.override != null ? '' : 'invisible'" :disabled="!(r.override != null)" title="手で入れた数を消して期待値に戻す" @click="setSold(r.qtyKey, null)">×</button>
                  <span v-if="r.override == null || E.pending.value.has(r.qtyKey)" :class="TYPE_HERE_TEXT_CLASS">ここに入れる</span>
                </td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ money(r.revenue) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">売上合計</td>
                <td></td>
                <td></td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ stop ? "—" : money(ledgerTotals.revenue) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">収支</td>
                <td class="py-1.5 pl-3 text-right tabular-nums text-[11px] text-[var(--exile-color-text-tertiary)] whitespace-nowrap">
                  {{ !stop && ledgerTotals.perFinished != null ? `完成 1 個あたり ${money(ledgerTotals.perFinished)}` : "" }}
                </td>
                <!-- 「1 回あたり」は出さない (Web と同じ、オーナー 12-22「おすすめで」「アプリも合わせてくれ」) -->
                <td class="py-1.5 pl-3" />
                <td v-if="stop" class="py-1.5 pl-3 text-right text-[12px] text-amber-300" data-ui="vaal-app-ledger-profit-stop">{{ stop }}</td>
                <td v-else class="py-1.5 pl-3 text-right tabular-nums text-[14px] whitespace-nowrap" :class="evClass(ledgerTotals.profit)">{{ money(ledgerTotals.profit, true) }}</td>
              </tr>
            </tbody>
          </table>
          </div>
        <!-- 長い説明は畳んでおく (オーナー指示 2026-09-20:「長ったらしい説明は閉じてて、
             仕組みを見るって感じでタイトル付けてデフォで閉じててほしい」) -->
        <details class="mt-2">
          <summary class="text-[11px] text-[var(--exile-color-text-tertiary)] cursor-pointer select-none hover:text-[var(--exile-color-accent-focus)]">
            値段の出どころと、数の埋まり方
          </summary>
          <p class="text-[11px] leading-relaxed text-[var(--exile-color-text-tertiary)] mt-2">
            単価と売値は上 (① 売値・② 素材) の値をそのまま使います (経路の答えと同じ値)。実際に払った額・売れた額が違う時は「上で直す」で上の欄を直してください (経路の答えも収支も一緒に変わります)。「その他」だけは上に欄が無いので、ここで直します。上の値段・回数・経路・予算・前提を変えると、手で打った使った数・売れた数は消えて期待値に戻ります。単価・売値は切り上げ・切り下げず経路の比較と同じ値で数え、数は期待値を整数に切り捨てて入れるので、何も直さなければ収支は経路の比較の答えと同じです。「全部 0 に」で全部の数を 0 にして実際の数を打てます (入れる印が付きます)。
            使った数と売れた数は空欄なら「経路の 1 回の数 × 回数」で、結晶・原石・売れた数のように結果次第の物は期待値です。実際に違った数だけ入れてください。
            回数を入れた時点の「最も得」の経路で帳簿を固定します (相場が変わっても、やった分を別の経路で数え直さない)。
            「その他」は外れの生存品などで、空欄の売値は前提の割合から出した平均です。数の入力はジェムごとにこの PC に残ります。
            <span v-if="ledgerTotals.missingCost" class="text-amber-300">相場が取れていない素材があるため費用が不完全です。</span>
            <span v-if="ledgerTotals.missingSale" class="text-amber-300">売値が無い行があるため売上が不完全です。</span>
          </p>
          </details>
        </template>
      </div>
    </BaseCard>
</template>
