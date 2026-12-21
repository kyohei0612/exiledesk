<!--
  VaalWebPage.vue — Web のヴァールの天秤 (ジェムコラプトの賭け) のページ (U-49g、?page=vaal、スイッチ vaalGemWeb の下)
  P1 の並び (左 = 選び・値段・前提、右 = 答えと収支) に C1 の札。モックは docs/org/design/notes/vaal-gem-1221/final-1440.png
  差し色はこの画面の中だけいつもヴァールの赤 (印 data-vaal-web、style.css の --exile-color-vaal-*)。計算はジェム部長の部品 (A-30〜A-35)
-->
<script setup lang="ts">
import { onMounted } from "vue";
import { tr } from "../../i18n/lang";
import "../../styles/vaal-web.css";
import { useVaalWeb } from "./use-vaal-web";
import VaalInputs from "./VaalInputs.vue";
import RouteCards from "./RouteCards.vue";
import LedgerCard from "./LedgerCard.vue";
import { closeVaalPage } from "../vaal-page";

const v = useVaalWeb();
onMounted(() => void v.g.loadMarket());
</script>

<template>
  <div class="vw" data-vaal-web>
    <div class="vw-top">
      <button type="button" class="g-btn sm" @click="closeVaalPage">{{ tr("← クラフトへ戻る", "← Back to crafting") }}</button>
      <h1 class="vw-h1">{{ tr("ヴァールの天秤", "Vaal Scales") }}</h1>
      <span class="vw-dim">{{ tr("レベル 21 · 品質 23% のジェムを手に入れる 5 つの道を、1 回あたりの期待収支で比べる", "Compare 5 routes to a level 21 / 23% gem by expected profit per try") }}</span>
    </div>
    <p v-if="v.g.marketError.value" class="vw-err">{{ tr("相場が取れなかった", "Could not load prices") }}: {{ v.g.marketError.value }}</p>
    <div class="vw-wrap">
      <VaalInputs :v="v" />
      <main class="min-w-0">
        <RouteCards :v="v" />
        <LedgerCard :v="v" />
        <details class="vw-fold">
          <summary class="vw-lnk">{{ tr("比べ方と「100 あたりの損益」の意味", "How routes are compared") }}</summary>
          <p class="vw-dim">{{ tr("100 あたりの損益 = 1 回の期待収支 ÷ 1 回の費用 × 100。1 回の費用が道ごとに数十倍違うので、投資額あたりで比べ、一番高い道を「最も得」にする。完成品を買う道が 0 の基準。回数で比べる = どの道も同じ回数、予算で比べる = 回数は予算 ÷ 1 回の費用 (切り捨て)。赤字の率は結果ごとの損益を回数ぶん引く試しを 1 万回やった中で赤字に終わった割合 (出来た物は全部その値段で売れた前提)。", "P/L per 100 = expected profit per try ÷ cost per try × 100. Buying the finished gem is the 0 baseline. Loss chance comes from 10,000 simulated runs.") }}</p>
        </details>
        <p class="vw-dim vw-src">{{ tr("ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 · ジェムの値段: 手入力 (トレードの検索は公式サイトで開く)", "Gem list: game client · Materials: market · Gem prices: typed by you (trade search opens the official site)") }}</p>
      </main>
    </div>
  </div>
</template>
