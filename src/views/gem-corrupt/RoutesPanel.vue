<!--
  RoutesPanel.vue — 経路の比較 (結論 1 行 + 比べる量 + 経路の表)
  2026-09-19 に GemCorrupt.vue から切り出し。
  12-22 オーナー「アプリも合わせてくれ」(Web の天秤と同じ物差し): 比べる量 (回数 / 予算) を 1 つ選び、最も得・並び・表・内訳をみなその物差しで言う。
  1 回の費用・100 あたり・1 回の期待収支は出さない (「IFストーリーはいらん」)。物差しと最も得は親の run (run-amount.ts) を見る
-->
<script setup lang="ts">
import Disclosure from "../../components/ui/Disclosure.vue";
import AttemptsSelect from "../../components/AttemptsSelect.vue";
import NumStep from "../../components/NumStep.vue";
import { currencyJa } from "../../state/display-currency";
import { computed, ref } from "vue";
import BaseCard from "../../components/decor/BaseCard.vue";
import { outcomeCounts, type BudgetRisk, type RouteResult } from "./model";
import { evClass, money, pct, TYPE_HERE_CLASS, TYPE_HERE_TEXT_CLASS } from "./ui";
import type { useGemCorrupt } from "./useGemCorrupt";
import { finishedFloorText, type RunAmountApi } from "./run-amount";
import { budgetMaxIn } from "./open-shape";

const props = defineProps<{ g: ReturnType<typeof useGemCorrupt>; run: RunAmountApi }>();
const run = props.run;
/**
 * 回数で比べる時の N。素材の札と同じ値を見る (親が持っていて、どちらから変えても揃う)。
 * 2026-09-20 オーナー「収支計算・素材計算周りの同期がエラーかも」: 読み取り専用の computed にしない
 */
const attempts = defineModel<number>("attempts", { required: true });

const expanded = ref<Record<string, boolean>>({});
const isBest = (r: RouteResult): boolean => run.best.value?.id === r.id;
const isBase = (r: RouteResult): boolean => r.id === "buyFinished";
const byBudget = computed(() => run.byBudget.value);
/** 予算をまだ一度も打っていないか空・0 (欄を目立たせる) */
const needBudget = computed(() => byBudget.value && (run.budgetUntyped.value || !(run.budgetExalted.value > 0)));
/** 道ごとの選んだ物差しの数 (並びは収支の期待値の大きい順) */
const rows = computed(() => run.sorted.value.map((r) => ({ r, risk: run.runOf(r), short: run.short(r) })));
/** 「10 回やると」「100 神 入れると 約 6 回」 */
function runText(risk: BudgetRisk | null): string {
  if (!byBudget.value) return `${attempts.value} 回やると`;
  const t = run.budgetTyped.value;
  return `${t.v ?? 0} ${currencyJa(t.c)} 入れると${risk ? ` 約 ${risk.attempts} 回` : ""}`;
}
/** 結果の内訳 = n 回のうちその結果になる見込みの回数と、収支の期待値への分 (足すと収支の期待値) */
/** 内訳の行 = 結果ごとの整数の回数 (outcomeCounts) とその分 (回数 × 1 回の損益)。足すと大きな数字 (A-31 12-23「個数に小数点入らない」) */
const outRows = (r: RouteResult, risk: BudgetRisk) => {
  const k = outcomeCounts(r, risk.attempts);
  return r.outcomes.map((o, i) => ({ o, times: k[i], share: k[i] * o.profit }));
};
/** 結論の 1 行 */
const summary = computed(() => {
  const b = run.best.value;
  if (!b) return null;
  if (isBase(b)) return { buyFinished: true as const };
  const risk = run.runOf(b);
  return risk ? { buyFinished: false as const, label: b.label, risk } : null;
});
</script>

<template>
    <BaseCard class="mb-4">
      <div class="p-4 pl-5">
        <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
          <h2 class="text-sm font-bold text-amber-100"><span class="mr-2 rounded-full bg-amber-500/80 px-2 py-0.5 text-[11px] font-bold text-black">3</span>経路の比較</h2>
          <div class="flex items-center gap-3 flex-wrap text-[12px]">
            <div class="inline-flex rounded border border-[var(--exile-color-border-subtle)] overflow-hidden">
              <button type="button" class="px-2 py-0.5" :class="!byBudget ? 'g-tab on !min-h-[28px] !px-3' : 'g-tab !min-h-[28px] !px-3'" @click="run.compareMode.value = 'attempts'">回数で比べる</button>
              <button type="button" class="px-2 py-0.5" :class="byBudget ? 'g-tab on !min-h-[28px] !px-3' : 'g-tab !min-h-[28px] !px-3'" @click="run.compareMode.value = 'budget'">予算で比べる</button>
            </div>
            <label v-if="!byBudget" class="inline-flex items-center gap-2 text-[var(--exile-color-text-secondary)]">
              回数
              <AttemptsSelect v-model="attempts" />
            </label>
            <label v-else class="inline-flex items-center gap-2 text-[var(--exile-color-text-secondary)]">
              予算
              <!-- 数を打つ欄 + 単位 (12-23 オーナー「予算は入力と単位さってできるようにかな」、Web と同じ = A-31)。単位を替えても数はそのまま。
                   打った数と単位は覚える。一度も打っていない間は欄を目立たせる (12-23「デフォで入力ないものは目立たせる必要ある」) -->
              <span :class="needBudget ? TYPE_HERE_CLASS : ''" data-ui="vaal-app-budget"><NumStep v-model="run.budgetTyped.value.v" :max="budgetMaxIn(run.budgetTyped.value.c)" width="w-24" /></span>
              <select v-model="run.budgetTyped.value.c" class="num w-20" aria-label="予算の単位">
                <option value="exalted">高貴</option>
                <option value="chaos">カオス</option>
                <option value="divine">神</option>
              </select>
            </label>
            <span v-if="needBudget" :class="TYPE_HERE_TEXT_CLASS">ここに入れる</span>
          </div>
        </div>
        <p v-if="summary" class="text-[14px] mb-3 leading-relaxed">
          <template v-if="summary.buyFinished">今の相場では、どの経路も<span class="font-display text-[var(--exile-color-accent-focus)]">完成品を買う</span>より損です。</template>
          <template v-else>
            今の相場なら <span class="font-display text-[var(--exile-color-accent-focus)]">{{ summary.label }}</span> が一番得:
            {{ runText(summary.risk) }} {{ finishedFloorText(summary.risk.finishedFloor, summary.risk.runsForOne) }} · 収支の期待値
            <span class="font-display tabular-nums text-[16px]" :class="evClass(summary.risk.profit)">{{ money(summary.risk.profit, true) }}</span>
            <span class="text-[12px] text-[var(--exile-color-text-secondary)]">(赤字になる確率 {{ pct(summary.risk.pLoss) }})</span>
          </template>
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-[12px]">
            <thead class="text-[11px] tracking-wider text-[var(--exile-color-text-tertiary)]">
              <tr>
                <th class="text-left font-normal pb-1">経路</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">回数</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">費用</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">収支の期待値</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">完成品の見込み</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">赤字の確率</th>
                <th class="text-right font-normal pb-1 pl-3 whitespace-nowrap">完成品 1 個以上</th>
                <th class="pb-1 pl-3"></th>
              </tr>
            </thead>
            <tbody>
              <template v-for="x in rows" :key="x.r.id">
                <tr class="border-t border-[var(--exile-color-border-subtle)]" :class="isBest(x.r) ? 'text-[var(--exile-color-accent-focus)]' : ''">
                  <td class="py-1.5 pr-2">
                    <span>{{ x.r.label }}</span>
                    <span v-if="isBest(x.r)" class="ml-2 text-[11px] px-1 rounded bg-[var(--exile-color-accent-focus)]/15 text-[var(--exile-color-accent-focus)]">最も得</span>
                  </td>
                  <template v-if="x.r.ok && x.risk">
                    <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ byBudget ? "約 " : "" }}{{ x.risk.attempts }} 回</td>
                    <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ money(x.risk.cost) }}</td>
                    <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap text-[14px]" :class="evClass(isBase(x.r) ? null : x.risk.profit)">{{ isBase(x.r) ? "0 (基準)" : money(x.risk.profit, true) }}</td>
                    <td class="py-1.5 pl-3 text-right tabular-nums whitespace-nowrap">{{ finishedFloorText(x.risk.finishedFloor, x.risk.runsForOne) }}</td>
                    <td class="py-1.5 pl-3 text-right tabular-nums">{{ isBase(x.r) ? "—" : pct(x.risk.pLoss) }}</td>
                    <td class="py-1.5 pl-3 text-right tabular-nums">{{ pct(x.risk.pAnyFinished) }}</td>
                    <td class="py-1.5 pl-3 text-right whitespace-nowrap">
                      <Disclosure v-model:open="expanded[x.r.id]" kind="detail" class="text-[11px]" />
                    </td>
                  </template>
                  <td v-else-if="x.r.ok" colspan="7" class="py-1.5 pl-3 text-right text-[11px] text-[var(--exile-color-text-tertiary)]">予算不足 (この予算では 1 回分に届かない)</td>
                  <td v-else colspan="7" class="py-1.5 pl-3 text-[11px] text-[var(--exile-color-text-tertiary)]">不足: {{ x.r.missing.join("、") }}</td>
                </tr>
                <tr v-if="x.r.ok && x.risk && expanded[x.r.id]">
                  <td colspan="8" class="pb-2 pl-3">
                    <div v-if="x.r.id === 'craft' || x.r.id === 'craftPlain'" class="text-[11px] text-[var(--exile-color-text-secondary)] mb-1">
                      レベル +1 のあと: {{ x.r.gambleAfterLevel ? "結晶で品質を賭ける" : "そのまま売る" }} / 品質 23% のあと: {{ x.r.gambleAfterQuality ? "結晶でレベルを賭ける" : "そのまま売る" }}
                    </div>
                    <table class="w-full text-[11px]">
                      <thead class="text-[11px] text-[var(--exile-color-text-tertiary)]">
                        <tr>
                          <th class="text-left font-normal pb-0.5">結果</th>
                          <th class="text-right font-normal pb-0.5 whitespace-nowrap">{{ byBudget ? "約 " : "" }}{{ x.risk.attempts }} 回のうち</th>
                          <th class="text-right font-normal pb-0.5 whitespace-nowrap">収支の期待値の分</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(row, i) in outRows(x.r, x.risk)" :key="i" class="border-t border-[var(--exile-color-border-subtle)]">
                          <td class="py-0.5 pr-1">{{ row.o.label }}</td>
                          <td class="py-0.5 text-right tabular-nums w-20">{{ row.times }} 回</td>
                          <td class="py-0.5 text-right tabular-nums w-28" :class="evClass(row.share)">{{ money(row.share, true) }}</td>
                        </tr>
                        <tr class="border-t border-[var(--exile-color-border-subtle)]">
                          <td class="py-0.5 pr-1">合計 (収支の期待値)</td>
                          <td class="py-0.5 text-right tabular-nums">{{ x.risk.attempts }} 回</td>
                          <td class="py-0.5 text-right tabular-nums font-bold" :class="evClass(x.risk.profit)">{{ money(x.risk.profit, true) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
        <!-- 長い説明は畳んでおく (オーナー指示 2026-09-20) -->
        <details class="mt-3">
          <summary class="text-[11px] text-[var(--exile-color-text-tertiary)] cursor-pointer select-none hover:text-[var(--exile-color-accent-focus)]">
            比べ方と数の意味
          </summary>
          <p class="text-[11px] leading-relaxed text-[var(--exile-color-text-tertiary)] mt-1">
            <span class="text-[var(--exile-color-text-secondary)]">回数で比べる</span>: どの経路も同じ回数やった時の収支の期待値で比べる。
            <span class="text-[var(--exile-color-text-secondary)]">予算で比べる</span>: その予算を入れた時の収支の期待値で比べる (回数 = 予算で回せる回数、切り捨て。費用の大きい経路は回数が減る。1 回分に届かない経路は予算不足)。
            「最も得」と並びは、選んだ方の収支の期待値が大きい順です。
          </p>
          <p class="text-[11px] leading-relaxed text-[var(--exile-color-text-tertiary)] mt-2">
            収支の期待値は、売れた額の見込みから買値・素材・結晶・原石 (売る物の分) を全部引いた後の数。完成品の見込み = 回数 × 完成の率。
            内訳は、その回数のうち各結果になる見込みの回数と、収支の期待値への分 (足すと収支の期待値)。
            赤字の確率は、その回数を 1 万回試して赤字に終わった割合です (出来た物は全部その相場で売れた前提)。完成品を買う経路が 0 の基準です。
          </p>
        </details>
      </div>
    </BaseCard>
</template>
