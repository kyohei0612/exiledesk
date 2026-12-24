<!--
  RouteMore.vue — ヴァールの天秤 (Web) の ③ の「他の結果も見る」の中 (U-49g、12-22 練り直し デザイン部長)
  答えの下の「▸ 他の結果も見る」の行で開く段 (B-3、オーナー 12-22「これで」。元は「A 作業台」)。物差しは「選んだ回数 (か予算) でやった時の収支の期待値」1 つ
  (オーナー 12-22「全体的に収支期待値でやらんとIFストーリーはいらんからな100神時とか」。1 回の費用・100 あたり・1 回の損益は出さない。12-22「1回の費用とか意味わからんからN回の費用で完成ｎ個のが分かりやすい」)。
  選んだ道の数 (収支の期待値・n 回の費用・完成品の見込みの個数・赤字の率・完成品 1 個以上) と結果の内訳の表 (n 回のうち何回・収支の期待値への分、足すと大きな数字)、
  ほかの道の小さな札 (完成品を買う道 = 0 の基準は出さない)、比べ方の意味。はじめ閉じる (v.moreOpen)
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { tr } from "../../i18n/lang";
import { evClass, pct, tidyMoney } from "../../views/gem-corrupt/ui";
import { kindOf, type RouteView, type VaalWeb } from "./use-vaal-web";
import { outcomeCounts } from "../../views/gem-corrupt/model";
import { inUnit, unitFor } from "./one-unit";
import { cantText, costLabel, finishedText, isBase, overBudget, perLabel, runLabel, shortReason, triesEn, unlistedOf, unpriced } from "./route-text";

const props = defineProps<{ v: VaalWeb }>();
const open = ref<Record<string, boolean>>({});
const shown = computed(() => !!props.v.g.selected.value && props.v.resultsOpen.value);
const c = computed(() => props.v.chosen.value);
const others = computed(() => props.v.others.value.filter((x) => !isBase(x)));
/** 札 1 枚の中の額は 1 つの通貨で (③ UX の 6) */
const cardUnit = (x: RouteView) => unitFor([x.r.expectedCost, x.run?.cost, x.run?.profit]);
/** 回数 n (予算の時は予算で回せる回数) */
const runs = (x: RouteView): number => x.run?.attempts ?? 0;
/**
 * 結果の内訳の 1 行 = n 回のうちその結果になる回数 (整数、ジェム部長の outcomeCounts。売る物は切り捨て、残りは売らない結果へ、和は n) と、
 * 収支の期待値への分 (回数 × その結果の損益)。足すと大きな数字 (runProfit)。オーナー 12-23「個数に小数点入らないって話やなデフォルトで」
 */
const outRows = (x: RouteView) => {
  const k = outcomeCounts(x.r, runs(x));
  return x.r.outcomes.map((o, i) => ({ o, times: k[i] ?? 0, share: (k[i] ?? 0) * o.profit }));
};
const outUnit = (x: RouteView) => unitFor([...outRows(x).map((r) => r.share), x.run?.profit]);
/** 回数は整数 (千の区切り) */
const timesText = (t: number): string => {
  const s = tidyMoney(String(t));
  return tr(`${s} 回`, `${s}`);
};
const bigText = (x: RouteView): string => (x.run ? inUnit(x.run.profit, cardUnit(x), true) : x.short ? overBudget(props.v) : "—");
/** 言語を替えても追う (定数にしていたので、英語に替えても赤字の率の (?) が日本語のままだった。12-22 UX の総当たり) */
const LOSS_HELP = computed(() => tr("赤字の率 = この回数を 1 万回試して赤字で終わった割合。出来た物は全部 入れた値段で売れた前提", "Share of 10,000 simulated runs that ended in a loss, assuming everything made sells at the prices you typed"));
</script>

<template>
  <section v-if="shown && c" class="vw-card vw-step vw-moresec" data-vaal-more>
    <button type="button" class="vw-foldrow" :aria-expanded="v.moreOpen.value" data-ui="vaal-route-more" @click="v.moreOpen.value = !v.moreOpen.value">
      <span class="vw-foldrow-k">{{ v.moreOpen.value ? "▾" : "▸" }} {{ tr("他の結果も見る", "See other results") }}</span><i>{{ tr("ほかの道 · 結果の内訳 · 赤字の率", "Other routes · outcome breakdown · loss chance") }}</i>
    </button>
    <template v-if="v.moreOpen.value">
    <p class="vw-dim vw-more-cap">{{ c.r.label }} · {{ runLabel(v, c) }}</p>
    <div v-if="c.r.ok" class="vw-more-top">
      <div v-if="c.run" class="vw-kv">
        <div><small>{{ tr("収支の期待値", "Expected profit") }}</small><b :class="evClass(isBase(c) ? null : c.run.profit)">{{ inUnit(c.run.profit, cardUnit(c), true) }}</b></div>
        <div><small>{{ costLabel(c, v) }}</small><b>{{ inUnit(c.run.cost, cardUnit(c)) }}</b></div>
        <div><small>{{ tr("完成品の見込み", "Finished gems") }}</small><b>{{ finishedText(c) }}</b></div>
        <div><small>{{ tr("赤字の率", "Loss chance") }} <span class="vw-help" tabindex="0" role="note" :title="LOSS_HELP" :aria-label="LOSS_HELP">?</span></small><b>{{ isBase(c) || unpriced(c) ? "—" : pct(c.run.pLoss) }}</b></div>
        <div><small>{{ tr("完成品 1 個以上", "1+ finished") }}</small><b>{{ pct(c.run.pAnyFinished) }}</b></div>
      </div>
      <!-- 幅 390 の英語で表が 5px はみ出していた (12-22 UX の総当たり)。表の中だけ横に送る -->
      <div v-if="c.run" class="overflow-x-auto"><table class="vw-out">
        <thead><tr><th>{{ tr("結果", "Outcome") }}</th><th /><th class="vw-num">{{ tr(`${runs(c)} 回のうち`, `Of ${runs(c)} ${triesEn(runs(c))}`) }}</th><th class="vw-num">{{ tr("収支の期待値の分", "Share of profit") }}</th></tr></thead>
        <tbody>
          <tr v-for="(row, i) in outRows(c)" :key="i">
            <td>{{ row.o.label }}</td>
            <td><span class="vw-pbar"><i :class="'k-' + kindOf(row.o)" :style="{ width: Math.max(row.o.p * 100, 3) + '%' }" /></span></td>
            <td class="vw-num">{{ timesText(row.times) }}</td>
            <td class="vw-num" :class="evClass(row.share)">{{ inUnit(row.share, outUnit(c), true) }}</td>
          </tr>
          <tr><td>{{ tr("合計 (収支の期待値)", "Total (expected profit)") }}</td><td /><td class="vw-num">{{ timesText(runs(c)) }}</td><td class="vw-num" :class="evClass(c.run.profit)"><b>{{ inUnit(c.run.profit, outUnit(c), true) }}</b></td></tr>
        </tbody>
      </table></div>
    </div>

    <h4 v-if="others.length" class="vw-sub vw-sub-gap">{{ tr("ほかの道", "Other routes") }}</h4>
    <div class="vw-four">
      <section v-for="x in others" :key="x.r.id" class="vw-card" :data-vaal-route="x.r.id">
        <h3 class="vw-rn-s">{{ x.r.label }}<span v-if="x.best" class="vw-tag">{{ tr("最も得", "Best") }}</span></h3>
        <template v-if="x.r.ok">
          <div class="vw-p" :class="evClass(x.run ? x.run.profit : null)">{{ bigText(x) }}<span class="vw-dim vw-p-per"> {{ perLabel(v, x) }}</span></div>
          <dl class="vw-dl">
            <template v-if="x.run"><dt>{{ costLabel(x, v) }}</dt><dd>{{ inUnit(x.run.cost, cardUnit(x)) }}</dd>
            <dt>{{ tr("完成品の見込み", "Finished gems") }}</dt><dd>{{ finishedText(x) }}</dd>
            <dt>{{ tr("赤字の率", "Loss chance") }}</dt><dd>{{ unpriced(x) ? "—" : pct(x.run.pLoss) }}</dd></template>
          </dl>
          <p v-if="unlistedOf(x)" class="vw-dim vw-unlisted">{{ unlistedOf(x) }}</p><!-- 値段の分からない物が 1 個以上出来る道は赤字の率を出さない (A-34) -->
          <p v-if="x.short" class="vw-dim">{{ shortReason(v, x, inUnit(x.r.expectedCost, unitFor([x.r.expectedCost]))) }}</p>
          <!-- 回数が無い (予算不足) 札は結果の分かれの帯を出さない (数の無い棒に見えた、12-22 3 回目の確かめ) -->
          <div v-if="x.run" class="vw-strip"><i v-for="(o, i) in x.r.outcomes" :key="i" :class="'k-' + kindOf(o)" :style="{ width: o.p * 100 + '%' }" /></div>
        </template>
        <p v-else class="vw-dim">{{ cantText(x.r) }}</p>
        <div class="vw-tiny">
          <button v-if="x.r.ok && x.run" type="button" class="vw-lnk" data-ui="vaal-route-details" @click="open[x.r.id] = !open[x.r.id]">{{ tr("内訳", "Details") }} {{ open[x.r.id] ? "▴" : "▾" }}</button>
          <button type="button" class="vw-lnk" data-ui="vaal-route-choose" @click="v.chooseRoute(x.r.id)">{{ tr("この道にする", "Choose") }}</button>
        </div>
        <!-- 小さな札 (幅 200px) に 3 列の表が入りきらず 4〜10px はみ出していた (幅 500 前後、12-22 UX の総当たり)。札の中で横に送る -->
        <div v-if="open[x.r.id] && x.run" class="overflow-x-auto"><table class="vw-out vw-out-s">
          <thead><tr><th>{{ tr("結果", "Outcome") }}</th><th class="vw-num">{{ tr(`${runs(x)} 回のうち`, `Of ${runs(x)} ${triesEn(runs(x))}`) }}</th><th class="vw-num">{{ tr("収支の期待値の分", "Share of profit") }}</th></tr></thead>
          <tbody><tr v-for="(row, i) in outRows(x)" :key="i"><td>{{ row.o.label }}</td><td class="vw-num">{{ timesText(row.times) }}</td><td class="vw-num" :class="evClass(row.share)">{{ inUnit(row.share, outUnit(x), true) }}</td></tr></tbody>
        </table></div>
      </section>
    </div>
    <details class="vw-fold vw-fold-s">
      <summary data-ui="vaal-route-howto" class="vw-lnk">{{ tr("計算のしかたと大きな数字の意味", "How the numbers are worked out") }}</summary>
      <p class="vw-dim">{{ tr("大きな数字 = その道を、予算で計算なら予算で回せる最大の回数 (道ごとに 1 回の費用が違うので回数も道ごと、切り捨て)、回数で計算なら選んだ回数だけやった時の収支の期待値。売れた額から、買値・素材・結晶・原石 (売る物の分) を全部引いた後の数。個数・回数はみな小数点を切り捨てた整数で数える: 結果の内訳は、その回数のうち各結果になる回数 (売る物は切り捨て、残りは外れ・破壊へ) と収支への分で、足すと大きな数字。n 回の費用・完成品の数も同じ回数で数える。「一番得な道」と並びは、その回数での収支の期待値が大きい順 (1 回も回せない道は予算不足で外す)。完成品を買う道が 0 の基準 (札は出さない。完成品の値段はほかの道の収支に入っている)。赤字の率は、その回数を 1 万回試して赤字に終わった割合 (出来た物は全部その値段で売れた前提)。", "Big number = expected profit for the route when you run it as many times as the budget allows (each route costs differently per try, so the count differs; rounded down), or the number of tries you picked. It is after every cost (purchase, materials, crystal, uncut gem for what you sell). All counts are whole numbers, rounded down: the breakdown shows how many of those tries end in each outcome (gems you sell rounded down, the rest go to misses and destroyed) and its share of the profit; they add up to the big number. The cost and finished gems use the same counts. \"Best\" and the order use that expected profit (routes the budget can't run once are left out). Buying the finished gem is the 0 baseline (its card is hidden). Loss chance comes from 10,000 simulated runs.") }}</p>
    </details>
    </template>
  </section>
</template>
