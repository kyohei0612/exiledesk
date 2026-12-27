<!--
  StepInputs.vue — ヴァールの天秤 (Web) の「この答えに使った値」= 素材の単価と確率の前提 (U-49g、デザイン部長 12-23)
  オーナー 12-23「素材出すのは個々から下じゃね？期待値で使われた素材をこの前にすると意味わからんくないか」:
  答えの前はジェムの値段 3 つだけ (StepPrices.vue)。素材と前提は答えのすぐ下に、それぞれ 1 行の要約で畳む (開いたら開いたまま)。
  素材の単価は丸めず答え・収支と同じ値を出す (単位は 1 以上の一番大きい単位。直すの中で選べる)。固定した単価は使わない (答えの道は ② の今の値)。
  値の意味と計算はジェム部長の部品 (素材 A-33・前提 A-32)。12-22 までは StepPrices.vue の値段の段の中にあった
  12-23 オーナー「あと素材は何個なのか表示してくれ　値段だけで分からん」→「1回にとかはいらんな結局合計いくら使うかだけ知れたらおk」:
  素材の行の下に「60 回で計 60 個 · 計 25.4 神」と「払い カオス 635 個」(今の道と回数。数と費用は収支の使った物の行と同じ = ジェム部長の material-use.ts)。
  今の道で使わない素材は「この道では使わない」
-->
<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { tr } from "../../i18n/lang";
import NumStep from "../../components/NumStep.vue";
import { currencyJa, fmtNum, rateOf, type DisplayCurrency } from "../../state/display-currency";
import { MATERIAL_DATA_KEY, materialDataName, type NamedMaterial } from "../../views/gem-corrupt/material-names";
import { currencyHoverOf } from "../../services/currency/currency-hover";
import { pct } from "../../views/gem-corrupt/ui";
import { crystalHitLevel } from "../../views/gem-corrupt/model";
import type { RowKey } from "../../views/gem-corrupt/ledger";
import { materialPayText, materialTotalText } from "../../views/gem-corrupt/material-use";
import UnitPick, { type UnitChoice } from "./UnitPick.vue";
import { vaalCur, vaalFair } from "./vaal-cur";
import { openOf, setUnitOf, unitOf } from "./unit-memory";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const g = props.v.g;
const L = props.v.ledger;
/** 答えと同じく、ジェムの値段 3 つがそろってから出す */
const shown = computed(() => !!g.selected.value && props.v.resultsOpen.value);

// ---- 素材の単価 (相場。手で上書き = 帳簿の単価、時刻で固定) ----
/** 素材ごとに選んだ単位 (空 = 適正)。ページの中で行ごとに覚える (値段の段を畳む・タブを替えるで作り直されても消えない、unit-memory.ts、12-22) */
const matKey = (key: RowKey): string => `vaal-mat-cur=${key}`;
function setMatCur(key: RowKey, c: UnitChoice): void {
  setUnitOf(matKey(key), c === "auto" ? null : c);
}
/** 欄に打った時は、その時の単位も覚える */
function typedMat(key: RowKey, cur: DisplayCurrency, x: number | null): void {
  if (x != null) setMatCur(key, cur);
  setMat(key, x == null ? null : x * rateOf(cur));
}
/**
 * 「直す」の中で単位を替えた時は、欄の数はそのままで単位だけ替える (値段の中身の方が変わる、手で直した単価になる)。
 * オーナー 12-22「40って打った後に単位変換したら…その神換算で出るから普通に単位だけ変更してくれ」「他も全部そうなってると思うから同じように」
 */
function pickMatCur(key: RowKey, shown: number | null, c: UnitChoice): void {
  setMatCur(key, c);
  if (c !== "auto" && shown != null) setMat(key, shown * rateOf(c));
}
/** 高貴建ての額を選んだ単位で。丸めない (切り上げると答え・収支の値とずれる、オーナー 12-23「収支の時の素材と期待値出す前の素材の乖離」) */
function inCur(ex: number | null, c: DisplayCurrency): number | null {
  if (ex == null || !Number.isFinite(ex)) return null;
  return Number(fmtNum(ex / rateOf(c)));
}
const MAT_KEYS: RowKey[] = ["baseGem", "gcp", "perfectJeweller", "vaal", "crystal", "uncut20"];
/** 素材 4 つの名前はジンのデータを鍵で引くだけ (今の言語の名前、読み込み前は …。G-05) */
const named = (k: RowKey): string | null => (k in MATERIAL_DATA_KEY ? currencyHoverOf(MATERIAL_DATA_KEY[k as NamedMaterial])?.n ?? "…" : null);
const mats = computed(() =>
  MAT_KEYS.map((key) => {
    const market = (g.marketMaterials.value as unknown as Record<string, number | null>)[key] ?? null; // 灰色の参考値は相場だけの値 (手で打った上書きを重ねない、ジェム部長の口)
    // 収支の使った物の行 (今の道・回数)。素材の値は使う個数を買える一番安い通貨の値で、原石のレベルもその個数で選んだ物 (A-33 12-27)
    const row = props.v.exact.rows.value.find((x) => x.key === key);
    const label = key === "baseGem" ? (row?.label ?? g.baseGemLabel.value) : key === "uncut20" ? g.uncutLabel.value : (named(key) ?? key);
    const hand = (g.materialOverrides.value as Record<string, number | undefined>)[key] ?? null; // 答えの道が使う手打ちの単価 (帳簿の単価でなく、答え・収支と同じ置き場)
    // 単位は既定で 1 以上になる一番大きい単位 (神 → カオス → 高貴。20 カオスを 0.95 神とは書かない)。相場の値で決め、打っている間に変わらない。
    // 「直す」で開いた時だけ単位を選べる (オーナー 12-22「素材に関しては…必ず1以上の一番大きい単位で書くこと」「単位とかは修正するときにつけて」)。
    // 額は丸めない (答えの道と同じ値。固定した単価も使わない、12-23)
    const picked = unitOf(matKey(key));
    // 天秤では高貴を使わない (カオスか神、前に高貴で選んだ・打った単位もカオスで出す。額は変えない、12-27 vaal-cur.ts)
    const cur: DisplayCurrency = vaalCur(picked ?? vaalFair(market));
    const auto = inCur(row?.unit ?? market, cur); // 答えの道が n 回で使う値 (今の道で使わない素材は 1 個の値)
    // 合計の数と費用は今の道 (答えの道) と回数 (予算の時は予算で回せる最大の回数) で、収支の使った物の行と同じ
    const useText = materialTotalText(props.v.exact.rows.value, key, props.v.ledgerAttempts.value, g.sockets.value); // 収支の使った物の行 (数・費用) と同じ数・同じ単位 (合計の額の適正、12-27)
    // 払う通貨での合計 (答えの道が選んだ一番安い通貨、手で打った行は打った単位、A-33 12-27)
    const payText = materialPayText(props.v.exact.rows.value, key, props.v.ledgerAttempts.value, cur);
    return { key, label, cur, hand, shown: hand != null ? r3(hand / rateOf(cur)) : auto, useText, payText };
  }),
);
function r3(x: number): number {
  return Math.round(x * 1000) / 1000;
}
const buyBase = computed(() => g.baseSource.value === "buy");
/** 素材の単価を入れる口は use-vaal-web の 1 つ (収支の単価の「直す」と同じ値) */
const setMat = props.v.setMaterial;
/** 直している素材の行 (ページの中だけ) */
const editMat = ref<Partial<Record<RowKey, boolean>>>({});
/** 1 行を相場に戻す (打った単価・選んだ単位を消して、字の行に戻す) */
function resetMat(key: RowKey): void {
  setMat(key, null);
  setMatCur(key, "auto");
  editMat.value = { ...editMat.value, [key]: false };
}
function clearUnits(): void {
  for (const k of MAT_KEYS) {
    L.setUnit(k, null);
    g.setMaterialOverride(k, null);
    setMatCur(k, "auto");
  }
  editMat.value = {};
}
/**
 * 素材の単価・前提は、はじめ 1 行の要約で閉じる。開いたら開いたまま (B-3、オーナー 12-22「A 作業台」)。
 * 開き具合はページの中で覚える (タブを替えるとこの部品が作り直されて閉じていた、12-22 総当たり J)
 */
const matsOpen = openOf("vaal-mats");
/** 収支の「直す」から来た時: 素材の単価を開き、その行を直す形にして移り、印を付ける (値段はここ 1 か所、A-35 12-23)。印は数秒で消える */
const jumped = ref<RowKey | null>(null);
let jumpTimer: ReturnType<typeof setTimeout> | null = null;
watch(() => props.v.editAbove.value, async (j) => {
  if (!j?.mat) return;
  matsOpen.value = true;
  editMat.value = { ...editMat.value, [j.mat]: true };
  jumped.value = j.mat;
  await nextTick();
  const row = document.querySelector<HTMLElement>(`[data-vaal-mat-row="${j.mat}"]`);
  row?.scrollIntoView({ block: "center", behavior: "smooth" });
  row?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  if (jumpTimer) clearTimeout(jumpTimer);
  jumpTimer = setTimeout(() => (jumped.value = null), 4000);
});
const premOpen = openOf("vaal-prem");
/** 要約の破壊の率。欄を空にすると "" が入り字が消え、1 を超えると 200% と出ていた (計算は 0〜1 に収める)。計算と同じ幅で書く (12-22 UX の総当たり) */
const destroyRate = computed(() => {
  const x = Number(g.params.value.crystalDestroy);
  return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
});
const destroyPct = computed(() => pct(destroyRate.value));
/** 要約の結晶の当たり (品質 23% に結晶でレベル +1)。字で書かず計算の crystalHitLevel から (破壊の率を変えると動く、12-27 オーナー「足して」) */
const crystalHitPct = computed(() => pct(crystalHitLevel({ ...g.params.value, crystalDestroy: destroyRate.value })));
/** 前提の欄は計算が使う幅 (重み 0 以上・刻み 2 以上の整数・率 0〜1) に欄を抜けた時に収める。-5 と出たまま計算は 0 で食い違っていた (12-22 総当たり2、E と同じ) */
type ParamKey = "vaalNone" | "vaalLevel" | "vaalQuality" | "vaalSockets" | "quality23Share" | "crystalDestroy" | "leftoverFraction";
function fitParam(k: ParamKey, lo: number, hi?: number): void {
  const x = Number(g.params.value[k]);
  if (String(g.params.value[k]) === "" || !Number.isFinite(x)) return;
  const v = Math.min(hi ?? Infinity, Math.max(lo, x));
  if (v !== x) g.params.value[k] = v;
}
const handCount = computed(() => mats.value.filter((m) => m.hand != null).length);
</script>

<template>
  <section v-if="shown" id="vw-step-inputs" class="vw-card vw-step vw-inputs" data-vaal-step="inputs">
    <div class="vw-subrow">
      <h3 class="vw-sec-h">{{ tr("この答えに使った値", "Values used above") }}<i>{{ tr("素材の単価と確率の前提 · 直すと上の答えと下の収支が一緒に変わる", "Material prices and odds · editing them updates the estimate and the ledger") }}</i></h3>
    </div>
    <!-- 素材の単価 (1 行の要約 → 開く) -->
    <div class="vw-fold">
      <div class="vw-sumrow">
        <span class="vw-sum-k">{{ tr("素材の単価", "Material prices") }}</span>
        <span class="vw-ok">{{ tr("相場で入っています ✓", "Filled from the market ✓") }}</span>
        <span class="vw-dim">{{ g.marketLabel.value }}<template v-if="handCount"> · <b class="vw-old">{{ tr("直した", "edited") }} {{ handCount }}</b></template></span>
        <button type="button" class="vw-lnk vw-sum-btn" :aria-expanded="matsOpen" data-ui="vaal-mats-toggle" @click="matsOpen = !matsOpen">{{ matsOpen ? tr("▾ 閉じる", "▾ Close") : tr("▸ 直す", "▸ Edit") }}</button>
      </div>
      <template v-if="matsOpen">
        <div class="vw-mats">
          <div v-for="m in mats" :key="m.key" class="vw-mat" :class="{ 'vw-mat-hand': m.hand != null, 'vw-jumped': jumped === m.key }" :data-vaal-mat-row="m.key">
            <span class="min-w-0" aria-hidden="true">{{ m.label }}<b v-if="m.hand != null" class="vw-mat-tag">{{ tr("直した", "Edited") }}</b></span>
            <!-- ふだんは値と単位を字で出すだけ。行の「直す」を押した行だけ欄と単位のプルダウンに変わる (オーナー 12-22「直すってボタンおしたらそこだけ直せるように」) -->
            <!-- 字の形と直す形は同じ升に重ねて大きい方の幅と高さを先に取る (「直す」「閉じる」で行が動かない、オーナー 12-25「入力しても１ｍｍもずれないでほしい」) -->
            <span class="vw-slot vw-mat-slot">
            <span class="vw-mat-v" :class="{ 'vw-keep-hidden': editMat[m.key] }">
              <span class="vw-mat-n" :class="{ 'vw-old': m.hand != null }">{{ m.shown ?? "—" }} {{ currencyJa(m.cur) }}</span>
              <button type="button" class="vw-lnk" :class="{ 'vw-keep-hidden': m.hand == null }" data-ui="vaal-mat-clear" @click="resetMat(m.key)">{{ tr("相場に戻す", "Reset") }}</button>
              <button type="button" class="vw-lnk" data-ui="vaal-mat-edit" @click="editMat[m.key] = true">{{ tr("直す", "Edit") }}</button>
            </span>
            <label class="whitespace-nowrap vw-mat-v" :class="{ 'vw-keep-hidden': !editMat[m.key] }"><span class="sr-only">{{ m.label }}</span>
              <span class="vw-moneyin"><NumStep :model-value="m.shown" width="w-20" placeholder-text="—" :class="{ 'vw-hand': m.hand != null }" @update:model-value="typedMat(m.key, m.cur, $event)" /><UnitPick :model-value="m.cur" :ui="`vaal-mat-cur=${m.key}`" :label="`${m.label} ${tr('の単位', 'currency')}`" @update:model-value="pickMatCur(m.key, m.shown, $event)" /></span>
              <button type="button" class="vw-lnk" :class="{ 'vw-keep-hidden': m.hand == null }" data-ui="vaal-mat-clear" @click="resetMat(m.key)">{{ tr("相場に戻す", "Reset") }}</button>
              <button type="button" class="vw-lnk" data-ui="vaal-mat-done" @click="editMat[m.key] = false">{{ tr("閉じる", "Done") }}</button>
            </label>
            </span>
            <small :data-vaal-mat-use="m.key">{{ m.useText }}</small>
            <!-- 払う通貨での合計は 2 行目。無い時も 1 行の高さを取る (打っても行が動かない、オーナー 12-25「１ｍｍもずれないでほしい」) -->
            <small :data-vaal-mat-pay="m.key">{{ m.payText || "\u00a0" }}</small>
          </div>
        </div>
        <div class="vw-tiny">
          <button type="button" class="vw-lnk" data-ui="vaal-mat-reset" @click="clearUnits">{{ tr("単価を相場に戻す", "Reset to market") }}</button>
        </div>
        <div class="vw-tiny">
          <span>{{ buyBase ? tr("本体 = 現物を買う (原石から作れない)", "Base gem: bought (not craftable from uncut)") : tr("本体 = 原石 (レベル 15〜20) の一番安い物", "Base gem: cheapest uncut (level 15-20)") }}</span>
          <button type="button" class="vw-lnk" data-ui="vaal-base-source" @click="g.setBaseSource(buyBase ? 'uncut' : 'buy')">{{ buyBase ? tr("原石から作る に切替", "Use uncut gem") : tr("現物を買う に切替", "Buy the gem") }}</button>
          <a v-if="buyBase && g.baseTradeUrl()" class="vw-trade" data-ui="vaal-trade=base" :href="g.baseTradeUrl() ?? undefined" target="_blank" rel="noopener">{{ tr("トレードへ ↗", "Trade ↗") }}</a>
        </div>
      </template>
    </div>

    <!-- 確率の前提 (1 行の要約 → 開く。推定、ジェムごとに覚える) -->
    <div class="vw-fold">
      <div class="vw-sumrow">
        <span class="vw-sum-k">{{ tr("確率の前提", "Odds") }}</span>
        <span class="vw-ok">{{ tr("推定値 ✓", "Estimated ✓") }}</span>
        <span class="vw-dim">{{ tr("レベル +1", "Level +1") }} <b>{{ pct(g.vaalP.value.levelUp) }}</b> · {{ tr("品質 23%", "23% quality") }} <b>{{ pct(g.vaalP.value.qualityTop) }}</b> · {{ tr("結晶で破壊", "Crystal destroys") }} <b>{{ destroyPct }}</b> · {{ tr("結晶の当たり", "Crystal hits") }} <b>{{ crystalHitPct }}</b></span>
        <button type="button" class="vw-lnk vw-sum-btn" :aria-expanded="premOpen" data-ui="vaal-prem-toggle" @click="premOpen = !premOpen">{{ premOpen ? tr("▾ 閉じる", "▾ Close") : tr("▸ 直す", "▸ Edit") }}</button>
      </div>
      <div v-if="premOpen" class="vw-prem">
        <label>{{ tr("変化なし", "No change") }}</label><input v-model.number="g.params.value.vaalNone" type="number" min="0" @change="fitParam('vaalNone', 0)" step="0.05" class="num" />
        <label>{{ tr("レベル ±1 (半々)", "Level ±1 (half each)") }}</label><input v-model.number="g.params.value.vaalLevel" type="number" min="0" @change="fitParam('vaalLevel', 0)" step="0.05" class="num" />
        <label>{{ tr("品質の増減", "Quality change") }}</label><input v-model.number="g.params.value.vaalQuality" type="number" min="0" @change="fitParam('vaalQuality', 0)" step="0.05" class="num" />
        <label>{{ tr("ソケット ±1", "Sockets ±1") }}</label><input v-model.number="g.params.value.vaalSockets" type="number" min="0" @change="fitParam('vaalSockets', 0)" step="0.05" class="num" />
        <label>{{ tr("品質が動いた時に 23% になる割合", "Share of quality changes that land on 23%") }}<small>{{ tr("品質の系統に当たった時のうち 23% になる分 (0.4 = 40%)。既定は実物 (ヴァール 60 回で 23% が 7〜10 個 ≈ 10%) に合わせた数。20% から −10〜+10 動き 23% で止まるとみると 40% (推定)", "Of the quality outcomes, the share that ends at 23% (0.4 = 40%). The default matches real results (7-10 gems at 23% from 60 Vaal Orbs ≈ 10%); quality moving −10 to +10 from 20% and capping at 23% also gives 40% (an estimate)") }}</small></label><input v-model.number="g.params.value.quality23Share" type="number" min="0" max="1" @change="fitParam('quality23Share', 0, 1)" step="0.05" class="num" />
        <label>{{ tr("破壊される確率", "Destroy chance") }}<small>{{ tr("品質 23% に結晶を打った時。残ればレベル ±1 が半々 (ソケット・品質は動かない)、レベル +1 の完成品は 残る率 × 1/2 (実物 26 個で見た形、半々は推定)", `For ${materialDataName("crystal")} on 23% quality. If it survives, level goes ±1 half each (sockets and quality never change); the level +1 finished gem is survive × 1/2 (seen on 26 real gems, the halves are an estimate)`) }}</small></label><input v-model.number="g.params.value.crystalDestroy" type="number" min="0" max="1" @change="fitParam('crystalDestroy', 0, 1)" step="0.05" class="num" />
        <label>{{ tr("外れた生存品の価値", "Leftover value") }}<small>{{ tr("当たりを外して残ったジェム (レベル −1・品質 22% 以下など) を、元の値段の何割で売れるとみるか (0.5 = 半値、既定 0 = 売らない)", "Share of the original price a missed-but-surviving gem (level −1, quality 22% or less, etc.) still sells for (0.5 = half, default 0 = unsold)") }}</small></label><input v-model.number="g.params.value.leftoverFraction" type="number" min="0" max="1" @change="fitParam('leftoverFraction', 0, 1)" step="0.05" class="num" />
        <p class="vw-dim col-span-2">{{ tr("確率は公開されていないので推定。重みは比 (足して 1 でなくてよい) · ジェムごとに覚える", "Odds are not public, so these are estimates. Weights are ratios · kept per gem") }} · {{ tr("外れ", "Miss") }} {{ pct(g.vaalP.value.junk) }}</p>
        <button type="button" class="vw-lnk col-span-2 justify-self-start" data-ui="vaal-prem-reset" @click="g.resetParams">{{ tr("既定に戻す", "Reset") }}</button>
      </div>
    </div>
  </section>
</template>
