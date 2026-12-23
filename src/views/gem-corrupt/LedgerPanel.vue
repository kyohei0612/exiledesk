<!--
  LedgerPanel.vue — 収支 (実績入力)。計算の本体は gem-corrupt/ledger.ts
  2026-09-19 に GemCorrupt.vue から切り出した。中身は変えていない。
  決まり: A-35 (帳簿)
-->
<script setup lang="ts">
import BaseCard from "../../components/decor/BaseCard.vue";
import MoneyInput from "../../components/vaal-scales/MoneyInput.vue";
import CountInput from "../../components/CountInput.vue";
import AttemptsSelect from "../../components/AttemptsSelect.vue";
import CurrencyPicker from "../../components/vaal-scales/CurrencyPicker.vue";
import { fmtQty, type GemLedgerApi } from "./ledger";
import { cost, evClass, fmtBuy, fmtStamp, income, TYPE_HERE_CLASS, TYPE_HERE_TEXT_CLASS } from "./ui";
import { currencyJa } from "../../state/display-currency";
import type { useGemCorrupt } from "./useGemCorrupt";
import type { RunAmountApi } from "./run-amount";

const props = defineProps<{ g: ReturnType<typeof useGemCorrupt>; api: GemLedgerApi; run: RunAmountApi }>();
const g = props.g;
const {
  ledger, ledgerRows, ledgerSales, ledgerTotals,
  setAttemptsValue, setRoute, setQtyValue, setSoldValue, setUnit, setEach,
  resetLedger, clearCounts, clearEach, refreshLedgerPrices,
} = props.api;

/**
 * 素材の費用は素材表と同じく「買う通貨」の単位で出す (2026-10-04 オーナー「素材代そのまま収支の経費でも表示して、合計だけ何神とかカオスとか」)。
 * 単価を手で入れた行と、相場の方が安い / 固定した単価が今の取引所の値と違う行は、これまで通り表示通貨で出す
 */
function buyCost(r: { key: string; each: number | null; pinned: number | null; market: number | null; qty: number }): string | null {
  if (r.each != null) return null;
  const apiId = g.materialApiIds.value.find((m) => m.key === r.key)?.apiId;
  const buy = g.bestBuy(apiId);
  const base = r.pinned ?? r.market;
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
            <span>経路と回数を入れると使った数が期待値で埋まる。実際と違う数だけ上書き。売れた数は自分で入れる</span>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" title="上書きした数を消して、回数から出る期待値に戻します (回数・経路・単価はそのまま)" @click="clearCounts">数を期待値に戻す</button>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" title="手で入れた 1 個の売値を消して、上の売値 (取引所の最安) に戻します" @click="clearEach">売値を相場に戻す</button>
            <button type="button" class="underline hover:text-[var(--exile-color-accent-focus)] disabled:opacity-40" :disabled="!g.selected.value" @click="resetLedger">全部 0 に</button>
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
              <AttemptsSelect :model-value="ledger.attempts" @update:model-value="setAttemptsValue($event)" />
            </label>
            <span v-if="ledger.pricesAt">
              単価は {{ fmtStamp(ledger.pricesAt) }} 時点で固定
              <button type="button" class="ml-1 underline hover:text-[var(--exile-color-accent-focus)]" @click="refreshLedgerPrices">今の相場に更新</button>
            </span>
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
                <th class="text-right font-normal pb-1 pl-3">単価 (空欄は固定した値 / 相場)</th>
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
                  <!-- 手で入れた値は琥珀の枠 + × で目立たせる。灰色 (既定) と見分けが付かず「値段がズレてる」と見えた (2026-09-20) -->
                  <MoneyInput
                    :model-value="r.each"
                    :placeholder-exalted="r.pinned ?? r.market"
                    round="up"
                    width="w-24"
                    :class="r.each != null ? 'ring-1 ring-amber-500/70 rounded' : ''"
                    @update:model-value="setUnit(r.key, $event)"
                  />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.each != null ? '' : 'invisible'" :disabled="!(r.each != null)" title="手で入れた単価を消して既定 (固定した値 / 相場) に戻す" @click="setUnit(r.key, null)">×</button>
                </td>
                <td class="py-1.5 pl-3 text-right">
                  <CountInput :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="r.override != null ? 'ring-1 ring-amber-500/70 rounded' : ''" @update:model-value="setQtyValue(r.key, $event)" />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.override != null ? '' : 'invisible'" :disabled="!(r.override != null)" title="手で入れた数を消して期待値に戻す" @click="setQtyValue(r.key, null)">×</button>
                </td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ buyCost(r) ?? cost(r.cost) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">費用合計</td>
                <td></td>
                <td></td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ cost(ledgerTotals.cost) }}</td>
              </tr>
            </tbody>
            <thead class="text-[10px] tracking-wider text-[var(--exile-color-text-tertiary)]">
              <tr>
                <th class="text-left font-normal pt-3 pb-1">売れた物</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">1 個の売値 (空欄なら上の最安値。琥珀の枠は手入力、× で戻す)</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">売れた数</th>
                <th class="text-right font-normal pt-3 pb-1 pl-3">売上</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ledgerSales" :key="r.qtyKey" class="border-t border-[var(--exile-color-border-subtle)]">
                <td class="py-1.5 pr-2">{{ r.label }}</td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">
                  <MoneyInput :model-value="r.each" :placeholder-exalted="r.market" round="down" width="w-24" :class="r.each != null ? 'ring-1 ring-amber-500/70 rounded' : ''" @update:model-value="setEach(r.eachKey, $event)" />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.each != null ? '' : 'invisible'" :disabled="!(r.each != null)" title="手で入れた売値を消して上の売値に戻す" @click="setEach(r.eachKey, null)">×</button>
                </td>
                <td class="py-1.5 pl-3 text-right">
                  <!-- 売れた数は空 (灰色の 0) から。手で打つ (A-35、オーナー 12-21「ここ入力クリアで」)。打つまでは欄を目立たせる (12-23「デフォで入力ないものは目立たせる必要ある」) -->
                  <CountInput :model-value="r.override ?? null" :placeholder-value="null" placeholder-text="0" :class="r.override != null ? 'ring-1 ring-amber-500/70 rounded' : TYPE_HERE_CLASS" data-ui="vaal-app-sold" @update:model-value="setSoldValue(r.qtyKey, $event)" />
                  <button type="button" class="ml-1 w-3 text-[11px] text-amber-300 hover:text-rose-300" :class="r.override != null ? '' : 'invisible'" :disabled="!(r.override != null)" title="手で入れた数を消す" @click="setSoldValue(r.qtyKey, null)">×</button>
                  <span v-if="r.override == null" :class="TYPE_HERE_TEXT_CLASS">ここに入れる</span>
                </td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ income(r.revenue) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">売上合計</td>
                <td></td>
                <td></td>
                <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ income(ledgerTotals.revenue) }}</td>
              </tr>
              <tr class="border-t border-[var(--exile-color-border-brass)]">
                <td class="py-1.5 pr-2 font-bold">収支</td>
                <td class="py-1.5 pl-3 text-right tabular-nums text-[11px] text-[var(--exile-color-text-tertiary)] whitespace-nowrap">
                  {{ ledgerTotals.perFinished != null ? `完成 1 個あたり ${cost(ledgerTotals.perFinished)}` : "" }}
                </td>
                <!-- 「1 回あたり」は出さない (Web と同じ、オーナー 12-22「おすすめで」「アプリも合わせてくれ」) -->
                <td class="py-1.5 pl-3" />
                <td class="py-1.5 pl-3 text-right tabular-nums text-[14px] whitespace-nowrap" :class="evClass(ledgerTotals.profit)">{{ income(ledgerTotals.profit, true) }}</td>
              </tr>
            </tbody>
          </table>
          </div>
        <!-- 長い説明は畳んでおく (オーナー指示 2026-09-20:「長ったらしい説明は閉じてて、
             仕組みを見るって感じでタイトル付けてデフォで閉じててほしい」) -->
        <details class="mt-2">
          <summary class="text-[11px] text-[var(--exile-color-text-tertiary)] cursor-pointer select-none hover:text-[var(--exile-color-accent-focus)]">
            単価の固定と、数の埋まり方
          </summary>
          <p class="text-[11px] leading-relaxed text-[var(--exile-color-text-tertiary)] mt-2">
            単価は回数を入れた時点の値 (相場と取引所の安い方) で固定します。あとで相場が動いても、やった分の費用は変わりません。実際に払った額が違う時は単価の欄に直接入れてください (空欄に戻すと固定値に戻ります)。取引所の比較はジェムを選んだ時に自動で走り、その結果で固定単価も入れ替わります (手入力した分はそのまま)。「今の相場に更新」でも固定し直せます。
            使った数と売れた数は空欄なら「経路の 1 回の数 × 回数」で、結晶・原石・売れた数のように結果次第の物は期待値です。実際に違った数だけ入れてください。
            回数を入れた時点の「最も得」の経路で帳簿を固定します (相場が変わっても、やった分を別の経路で数え直さない)。
            買ったジェムと売れた物の値段は空欄なら上の売値 (trade2 最安)、実際の額があればそれを入れてください。「その他」は外れの生存品などで、空欄の売値は前提の割合から出した平均です。入力はジェムごとにこの PC に残ります。
            <span v-if="ledgerTotals.missingCost" class="text-amber-300">相場が取れていない素材があるため費用が不完全です。</span>
            <span v-if="ledgerTotals.missingSale" class="text-amber-300">売値が無い行があるため売上が不完全です。</span>
          </p>
          </details>
        </template>
      </div>
    </BaseCard>
</template>
