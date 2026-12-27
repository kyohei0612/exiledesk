<!--
  LedgerCard.vue — ヴァールの天秤 (Web) の段 ④ 収支をつける (U-49g、A-35、U1T 12-21)
  道と回数は ② の頭の「比べ方」1 か所に従う (12-22 に ① から移した。② のジェムの値段 3 つがそろうまで閉じる) (ここに選びを置かない)。単価・売値は ② の値を字で出すだけ (Web は収支の中だけの上書きが無い)。
  12-22 B-3 (オーナー「これで」): 1 本道の一番下の「▸ 収支をつける」の行で、使う時だけ開く (はじめ閉じる、v.ledgerOpen)。ジェムの値段 3 つがそろうまで出さない (「なるべく情報量減らして」)。
  使った数も売れた数も期待値が入った値 (手で直した欄だけ琥珀の枠と ×、空にした欄は 0)。12-23 オーナー「収支と下の、期待値が一緒にならないとおかしくないか デフォで期待値通りの結果を表示」:
  何も触らなければ 収支 = 答えの大きな数字 (n 回の収支。売れた数と原石は小数点で切り捨て、12-23 オーナー「なら切り捨てで小数点」)。単価・売値は切り上げ・切り下げず答えと同じ値 (数え方は ledger-exact.ts、アプリの帳簿は今のまま)。
  12-22 オーナー「デフォですうち入ってる場所は適正で表示して直すボタンで各自直せてそこだけ、その時にもプルダウンで選べる」:
  単価・売値は上の値段を映す字 + 行ごとの「上で直す」(A-35 12-23: 値段は上 1 か所、収支の中では上書きしない)。押すと上のその欄 (② のジェムの値段 / 素材の単価) が開いて移り印が付く (goEditAbove)。
  「その他」だけは上に欄が無いので、ここで直す (MoneyCell、収支の中の上書き = setEach)。
  売上・合計は計算で出る物なので適正の字だけ、行の費用は単価と同じ通貨の字 (12-25)。「数を期待値に戻す」は売れた数を消さない
  単価・売値・費用・売上は丸めない (12-23)。単価は ② の今の値 (固定した単価は使わない = 答えの道と同じ)
-->
<script setup lang="ts">
import { nameOf, tr } from "../../i18n/lang";
import CountInput from "../../components/CountInput.vue";
import MoneyCell from "./MoneyCell.vue";
import { evClass, tidyMoney } from "../../views/gem-corrupt/ui";
import { currencyJa, rateOf } from "../../state/display-currency";
import { fmtQty } from "../../views/gem-corrupt/ledger";
import type { VaalWeb } from "./use-vaal-web";
import { computed } from "vue";
import { fair, unitFor } from "./one-unit";
import { cantText, overBudget, triesEn } from "./route-text";
import { materialPayOf, payTotalText, payWords } from "../../views/gem-corrupt/material-use";
import { setUnitOf, unitOf } from "./unit-memory";
import NumStep from "../../components/NumStep.vue";
import type { OtherCostCur } from "../../views/gem-corrupt/other-cost";
import { vaalCur } from "./vaal-cur";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;
/** 表と合計は答えと同じ数え方 (売れた数も期待値・丸めない、オーナー 12-23) */
const E = props.v.exact;
/** 下の 2 つ (収支・完成品 1 個あたり) は 1 つの通貨で (③ UX の 6)。「1 回あたり」は出さない (オーナー 12-22「おすすめで」、n 回の物差し 1 つ) */
/** ③ と同じく、ジェムを選び ② のジェムの値段 3 つがそろうまで閉じる (オーナー 12-22) */
const open = computed(() => !!g.selected.value && props.v.resultsOpen.value);
/** 売上・合計は計算で出るので適正 (1 以上の一番大きい単位) の字だけ、行の費用は単価と同じ通貨。丸めない (答えと同じ値、オーナー 12-23) */
/** 0 の時は単位を付けない (0 は一番下の通貨 = 高貴に落ちて、列の中で単位がばらつくため) */
/** 1000 未満は小数 2 桁まで (1 桁だと 売上合計 − 費用合計 が下の収支と字の上で合わない、12-23 の画面で 11.6 − 9.22 ≠ 2.41) */
/** 額の適正 (1 以上の一番大きい単位、カオスか神) で書く。使った物の行の費用も合計の額の適正で、下の「払い カオス 635 個」と 2 つ (オーナー 12-27、12-25 の「単価と同じ通貨」を置き換え) */
function amt(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const cur = unitFor([v]); // 天秤では高貴を使わない (カオスか神、12-27)
  const u = { value: v / rateOf(cur), label: currencyJa(cur) };
  const n = Math.abs(u.value) >= 1000 ? Math.round(u.value) : Number(u.value.toFixed(Math.abs(u.value) >= 1 ? 2 : 3));
  return tidyMoney(`${n} ${u.label}`);
}
/**
 * 答えが出ない時は収支も合計を出さず、答えと同じ字で止める (A-35 12-23 総当たり: 答えは「不足」なのに収支は −5.81 神、予算に届かないのに 0 神と出ていた)。
 * 予算が 1 回分に届かない = 「予算不足」(空・0 は「予算を入れてください」)、素材・値段が欠けて道が計算できない = 「不足: 何が」
 */
const stop = computed<string | null>(() => {
  const c = props.v.chosen.value;
  if (!c) return null;
  if (c.short) return overBudget(props.v);
  if (!c.r.ok) return cantText(c.r);
  return null;
});
/**
 * 素材の行の 2 つ目の字「払い カオス 607 個」(使う個数を買える一番安い通貨、整数に切り上げ。上の素材の行と同じ部品と値 = material-use.ts)。
 * 使った数を手で直すとその個数で選び直す (帳簿の行の pick)。手で打った単価の行は打った単位で。オーナー 12-27「収支のとこも何個いるか見れるようにしてくれ　適正と2つ表示で」
 */
const pays = computed(() => E.rows.value.map((r) => materialPayOf(r, vaalCur(unitOf(`vaal-mat-cur=${r.key}`) ?? unitFor([r.unit])))));
const payOfRow = (i: number): string => { const x = pays.value[i]; return x ? payWords(x) : ""; };
/** 費用合計の下の 1 行 (通貨ごとの要る個数) */
const payTotal = computed(() => payTotalText(pays.value));
/** 出品なしの行 (A-34): 売値は「出品なし」、売れない物なので売れた数 0・売上 0 (12-27) */
/**
 * 売れた物の行の下の小さな字「4 個できるが、原石代 (3.33 神) の方が高いので売らない」(出来るのに売らない時だけ。12-27 オーナー → ブラック 274)。
 * 出ない時も同じ長さの字を場所だけ取って隠す (値段を打って出たり消えたりしても表が動かない、12-25「入力しても１ｍｍもずれないでほしい」)
 */
const uncutUnit = computed(() => E.rows.value.find((r) => r.key === "uncut20")?.unit ?? null);
const unsoldText = (u: { qty: number; unlisted?: boolean } | null): string => {
  const q = tidyMoney(String(u?.qty ?? 0));
  // 出品なしは「売れない」(A-34 12-27、オーナー「うらないというか売れないとして扱おうか」)、原石代の方が高いのは「売らない」(売れるが損)
  return u?.unlisted
    ? tr(`${q} 個できるが、トレードに出品が無いので売れない`, `${q} made, but none are listed on trade, so they can't be sold`)
    : tr(`${q} 個できるが、原石代 (${amt(uncutUnit.value)}) の方が高いので売らない`, `${q} made, but the uncut gem (${amt(uncutUnit.value)}) costs more, so not sold`);
};
const noPrice = (slot: string): boolean => (g.unlisted.value as Record<string, boolean | undefined>)[slot] === true;
/** 使った数の欄を空にしたら 0 (オーナー 12-22「空欄は0とする」)。期待値に戻すのは × だけ */
/** 行の注の「空欄は期待 … × 回数」は Web では成り立たない (空欄は 0) ので落とす。期待の数は「1 回の数」の列に出ている (注の文はアプリと一緒の ledger-rows.ts) */
const hintOf = (h: string | null | undefined): string => (h ?? "").replace(/。空欄は期待.*$/, "").replace(/\. Blank = expected.*$/, "");
/**
 * 1 回の数は整数だけ出す。結果次第で使う物 (原石 0.25 個・自作の結晶など) は「一部だけ」で、どれに使うかは行の下の字
 * (オーナー 12-23「個数に小数点入らないって話やなデフォルトで」。使った数は整数 = runMaterialCounts)
 */
const perTry = (n: number | null | undefined): string => (n == null ? "—" : Number.isInteger(n) ? String(n) : tr("一部だけ", "Some only"));
type QtyKey = Parameters<typeof L.setQtyValue>[0];
const setUsed = (key: QtyKey, v: number | null): void => {
  E.touch(key);
  L.setQtyValue(key, v ?? 0);
};
/** 売れた数を打つ (打ったら入れる印を外す、U-31) */
const setSold = (key: SoldKey, v: number | null): void => {
  E.touch(key);
  L.setSoldValue(key, v);
};
/** 期待値のままの欄を消した時は値が null のまま変わらず親へ届かないので、欄を抜けた時に空なら 0 にする */
function onUsedOut(key: QtyKey, ev: FocusEvent): void {
  const el = ev.target as HTMLInputElement | null;
  if (el?.tagName === "INPUT" && el.value.trim() === "") L.setQtyValue(key, 0);
}
/**
 * その他経費 (A-35 12-28、オーナー「収支にその他経費って欄作って自分で入れれるようにしたいな　デフォは０でおｋだから」)。
 * 打った数と単位のまま帳簿に覚える (空・0・マイナスは 0)。単位は帳簿の物、まだ打っていない間はページの中の選び (既定は神)。
 * 実際の収支と費用合計にだけ入る (上の答え・最も得は変えない = ledger-exact.ts の other)
 */
const OTHER_CUR_UI = "vaal-ledger-other-cur";
const otherCur = computed<OtherCostCur>(() => L.ledger.value.otherCost?.c ?? (unitOf(OTHER_CUR_UI) === "chaos" ? "chaos" : "divine"));
const setOther = (x: number | null): void => L.setOtherCost(x, otherCur.value);
function pickOtherCur(cur: OtherCostCur): void {
  setUnitOf(OTHER_CUR_UI, cur);
  const o = L.ledger.value.otherCost;
  if (o) L.setOtherCost(o.v, cur); // 欄の数はそのまま、単位だけ替える (ほかの額の欄と同じ、オーナー 12-22)
}
/** 売れた数も同じ (空 = 0、× で期待値へ) */
type SoldKey = Parameters<typeof L.setSoldValue>[0];
function onSoldOut(key: SoldKey, ev: FocusEvent): void {
  const el = ev.target as HTMLInputElement | null;
  if (el?.tagName === "INPUT" && el.value.trim() === "") L.setSoldValue(key, 0);
}
</script>

<template>
  <section v-if="open" id="vw-step-ledger" class="vw-card vw-step" data-vaal-ledger data-vaal-step="ledger">
    <button type="button" class="vw-foldrow" :aria-expanded="v.ledgerOpen.value" data-ui="vaal-ledger-toggle" @click="v.ledgerOpen.value = !v.ledgerOpen.value">
      <span class="vw-foldrow-k">{{ v.ledgerOpen.value ? "▾" : "▸" }} {{ tr("収支をつける", "Track results") }}</span><i>{{ v.ledgerOpen.value ? tr("数は期待値で入っている (このままなら収支 = 上の期待値) · 実際の数に打ち直す", "Counts start at the expected value (left as is, profit = the estimate above) · type your real counts") : tr("実際にやった数を打って、本当の収支を見る", "Log what you actually used and sold to see your real profit") }}</i>
    </button>
    <template v-if="v.ledgerOpen.value && g.selected.value">
      <div class="vw-head vw-more-cap">
        <span class="vw-dim">{{ nameOf(g.selected.value) }}<template v-if="v.chosen.value"> · {{ v.chosen.value.r.label }} · <template v-if="v.chosen.value.short">{{ v.budgetEmpty.value ? tr("予算を入れてください", "Enter a budget") : tr("予算不足 (1 回も回せない)", "Not enough budget (not even 1 try)") }}</template><template v-else>{{ tidyMoney(String(v.ledgerAttempts.value)) }} {{ tr("回", triesEn(v.ledgerAttempts.value)) }}</template></template></span>
        <button v-if="v.chosen.value" type="button" class="g-btn sm ml-auto" data-vaal-keep @click="v.keepRecord">{{ v.kept.value ? tr("履歴に残した ✓", "Saved to history ✓") : tr("この収支を履歴に残す", "Save to history") }}</button>
      </div>
      <div class="vw-tiny">
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-to-expected" @click="E.toExpected">{{ tr("数を期待値に戻す", "Counts to expected") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-sale-clear" @click="v.clearSale">{{ tr("売値を相場に戻す", "Clear typed prices") }}</button>
        <button type="button" class="vw-lnk" data-ui="vaal-ledger-reset" @click="E.zeroCounts">{{ tr("全部 0 に", "Reset all") }}</button>
      </div>
      <!-- 売れた数は打つまで期待値が薄く出ているだけ (覚えはジェムごとの帳簿)。打っていない欄は入れる印 (U-31) -->
      <!-- 打ち終えても場所は残す (消えると下の表が上がる、オーナー 12-25「入力しても１ｍｍもずれないでほしい」) --><p class="vw-need-note" :class="{ 'vw-keep-hidden': !(E.pending.value.size || E.sales.value.some((x) => x.override == null)) }" data-vaal-need>{{ tr("破線の欄に、実際の数を入れる (空のままなら期待値で数える)", "Type your real counts into the dashed boxes (blank = expected)") }}</p>
      <div class="overflow-x-auto">
        <!-- 列の幅は先に決める (数を打つ・道が替わるたびに中身に合わせて列が 117px まで動いていた、オーナー 12-25「入力しても１ｍｍもずれないでほしい」)。スマホは表を札に積むので効かない -->
        <table class="vw-tbl vw-tbl-fixed">
          <colgroup><col /><col class="vw-col-each" /><col class="vw-col-per" /><col class="vw-col-used" /><col class="vw-col-cost" /></colgroup>
          <thead>
            <tr><th>{{ tr("使った物", "Used") }}</th><th>{{ tr("単価", "Each") }}</th><th>{{ tr("1 回の数", "Per try") }}</th><th>{{ tr("使った数", "Used") }}</th><th>{{ tr("費用", "Cost") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in E.rows.value" :key="r.key">
              <td>{{ r.label }}<div v-if="r.hint" class="vw-dim">{{ hintOf(r.hint) }}</div></td>
              <td class="vw-num" :data-k="tr('単価', 'Each')"><span class="vw-mat-v vw-cellm"><span class="vw-mat-n" :class="{ 'vw-old': r.hand }">{{ amt(r.unit) }}</span><button type="button" class="vw-lnk" :data-ui="`vaal-ledger-each=${r.key}:edit`" :title="tr('値段は上の 1 か所で直す (直すと上の答えも収支も一緒に変わる)', 'Prices are edited in one place above (the estimate and the ledger both follow)')" @click="v.goEditAbove(r.key)">{{ tr("上で直す", "Edit above") }}</button></span></td>
              <td class="vw-num" :data-k="tr('1 回の数', 'Per try')">{{ perTry(r.perAttempt) }}</td>
              <td class="vw-num whitespace-nowrap" :data-k="tr('使った数', 'Used')" @focusout="onUsedOut(r.key, $event)">
                <CountInput width="w-16" :model-value="r.override ?? null" :placeholder-value="r.auto" :placeholder-text="fmtQty(r.auto)" :class="E.pending.value.has(r.key) ? 'vw-need' : { 'vw-hand': r.override != null }" @update:model-value="setUsed(r.key, $event)" />
                <button type="button" class="vw-x" :class="{ off: r.override == null }" :disabled="r.override == null" data-ui="vaal-ledger-qty-clear" @click="E.touch(r.key); L.setQtyValue(r.key, null)">×</button>
              </td>
              <!-- 費用は 2 つ: 適正の値と、払う通貨の個数 (無い行も 1 行の高さを取る = 打っても動かない、オーナー 12-25) -->
              <td class="vw-num" :data-k="tr('費用', 'Cost')">{{ amt(r.cost) }}<small class="vw-pay" :data-vaal-ledger-pay="r.key">{{ payOfRow(i) || "\u00a0" }}</small></td>
            </tr>
            <!-- その他経費 (A-35 12-28)。売れた物の「その他 (外れの生存品など)」とは別の名前。欄はいつも出ている (打っても行が動かない) -->
            <tr data-vaal-other-cost>
              <td>{{ tr("その他経費", "Other costs") }}<div class="vw-dim">{{ tr("装備・指輪など、上に無い出費 (既定 0)", "Gear, rings and other spending not listed above (default 0)") }}</div></td>
              <!-- 上の行と同じ形 (オーナー 12-28「UI同じ大きさとかにしてなんか目立つなその他経費」): 単位は単価の列に「上で直す」と同じ小さい字、額は使った数の列に同じ欄と × -->
              <td class="vw-num" :data-k="tr('単価', 'Each')"><span class="vw-mat-v vw-cellm"><button type="button" class="vw-lnk" data-ui="vaal-ledger-other-cur" :aria-label="tr('その他経費の単位 (押すとカオス / 神が替わる)', 'Other costs currency (click to switch chaos / divine)')" @click="pickOtherCur(otherCur === 'divine' ? 'chaos' : 'divine')">{{ currencyJa(otherCur) }} ▾</button></span></td>
              <td />
              <td class="vw-num whitespace-nowrap" :data-k="tr('その他経費', 'Other costs')">
                <NumStep width="w-16" :model-value="v.ledger.ledger.value.otherCost?.v ?? null" placeholder-text="0" :class="{ 'vw-hand': v.ledger.ledger.value.otherCost != null }" @update:model-value="setOther" />
                <button type="button" class="vw-x" :class="{ off: v.ledger.ledger.value.otherCost == null }" :disabled="v.ledger.ledger.value.otherCost == null" data-ui="vaal-ledger-other-clear" @click="setOther(null)">×</button>
              </td>
              <td class="vw-num" :data-k="tr('費用', 'Cost')">{{ amt(E.other.value) }}<small class="vw-pay">{{ "\u00a0" }}</small></td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("費用合計", "Total cost") }}</td><td /><td /><td /><td class="vw-num">{{ stop ? "—" : amt(E.totals.value.cost) }}</td></tr>
            <!-- 費用合計の下に通貨ごとの要る個数を横いっぱいの 1 行で (列に押し込むと 360px で折れて高さが動く)。無い時も高さを取る -->
            <tr class="vw-tot-pay"><td colspan="5" class="vw-num"><small class="vw-pay" data-vaal-ledger-pay="total">{{ (!stop && payTotal) || "\u00a0" }}</small></td></tr>
          </tbody>
          <thead>
            <tr><th class="pt-3">{{ tr("売れた物", "Sold") }}</th><th>{{ tr("売値", "Price") }}</th><th /><th>{{ tr("売れた数", "Sold") }}</th><th>{{ tr("売上", "Revenue") }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in E.sales.value" :key="s.qtyKey">
              <td>{{ s.label }}<div v-if="s.slot !== 'other'" class="vw-dim" :class="{ 'vw-keep-hidden': !s.unsold }" :data-vaal-unsold="s.slot">{{ unsoldText(s.unsold) }}</div></td>
              <td class="vw-num" :data-k="tr('売値', 'Price')"><MoneyCell v-if="s.slot === 'other'" :value="s.price" :hand="s.hand" :label="s.label" :ui="`vaal-ledger-price=${s.qtyKey}`" :reset-text="tr('値段に戻す', 'Reset')" @set="(ex, t) => v.setSale(s.eachKey, ex, t)" @reset="L.setEach(s.eachKey, null)" /><span v-else class="vw-mat-v vw-cellm"><span class="vw-mat-n">{{ noPrice(s.slot) ? tr("出品なし", "Not listed") : amt(s.price) }}</span><button type="button" class="vw-lnk" :data-ui="`vaal-ledger-price=${s.qtyKey}:edit`" :title="tr('値段は上の 1 か所で直す (直すと上の答えも収支も一緒に変わる)', 'Prices are edited in one place above (the estimate and the ledger both follow)')" @click="v.goEditAbove(s.eachKey)">{{ tr("上で直す", "Edit above") }}</button></span></td>
              <td />
              <td class="vw-num whitespace-nowrap" :data-k="tr('売れた数', 'Sold')" @focusout="onSoldOut(s.qtyKey, $event)">
                <CountInput width="w-16" :model-value="s.override ?? null" :placeholder-value="s.auto" :placeholder-text="fmtQty(s.auto)" :class="E.pending.value.has(s.qtyKey) || s.override == null ? 'vw-need' : 'vw-hand'" @update:model-value="setSold(s.qtyKey, $event ?? 0)" />
                <button type="button" class="vw-x" :class="{ off: s.override == null }" :disabled="s.override == null" data-ui="vaal-ledger-sold-clear" @click="setSold(s.qtyKey, null)">×</button>
              </td>
              <td class="vw-num" :data-k="tr('売上', 'Revenue')">{{ amt(s.revenue) }}</td>
            </tr>
            <tr class="vw-tot"><td>{{ tr("売上合計", "Total revenue") }}</td><td /><td /><td /><td class="vw-num">{{ stop ? "—" : amt(E.totals.value.revenue) }}</td></tr>
          </tbody>
        </table>
      </div>
      <div class="vw-sum">
        <div><small>{{ tr("収支", "Profit") }}</small><b v-if="stop" class="vw-old" data-vaal-ledger-profit data-vaal-ledger-stop>{{ stop }}</b><b v-else :class="evClass(E.totals.value.profit)" data-vaal-ledger-profit>{{ fair(E.totals.value.profit, true) }}</b></div>
        <div><small>{{ tr("完成品 1 個あたり", "Per finished") }}</small><b>{{ stop ? "—" : fair(E.totals.value.perFinished) }}</b></div>
        <span class="vw-dim self-end">{{ tr("数は期待値を整数に切り捨てて入れているので、何も直さなければ収支は上の答えと同じ。琥珀の枠 = 手で打った数 (空にした欄は 0、× で期待値へ)。「全部 0 に」で全部の数を 0 にして実際の数を打てる", "Counts start at the expected value rounded down to whole numbers, so left as is the profit equals the estimate above. Amber = typed count (an emptied box counts as 0; × puts it back to expected). “Reset all” sets every count to 0 so you can type your real counts") }}<br />{{ tr("単価・売値は上の答えと同じ値で計算する (切り上げ・切り下げない)", "Prices are the same values the estimate uses (no rounding)") }}</span>
      </div>
    </template>
  </section>
</template>
