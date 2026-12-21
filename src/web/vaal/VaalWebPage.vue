<!--
  VaalWebPage.vue — Web のヴァールの天秤 (ジェムコラプトの賭け) のページ (U-49g、?page=vaal、スイッチ vaalGemWeb の下)
  U1T (12-21): 上のタブ「計算 / ★ お気に入り / 履歴」。計算 = U1 の手順 (① ジェム → ② 値段 → ③ 道を比べる → ④ 収支)。
  タブと段の札は付いて来る (sticky)。モックは docs/org/design/notes/vaal-gem-1221/u1t.html と ux/u1t-*.png
  差し色はこの画面の中だけいつもヴァールの赤 (印 data-vaal-web、style.css の --exile-color-vaal-*)。計算と覚える所はジェム部長の部品 (app.md A-30〜A-36)
-->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import "../../styles/vaal-web.css";
import { useVaalWeb } from "./use-vaal-web";
import VaalCalc from "./VaalCalc.vue";
import VaalFavs from "./VaalFavs.vue";
import VaalHistory from "./VaalHistory.vue";
import { favs, history } from "../../views/gem-corrupt/vaal-memory";
import { closeVaalPage } from "../vaal-page";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import { goStep, STEP_IDS, vaalTab, type VaalTab } from "./vaal-tab";

const v = useVaalWeb();
const TABS: { id: VaalTab; ja: string; en: string }[] = [
  { id: "calc", ja: "計算", en: "Calculate" },
  { id: "fav", ja: "★ お気に入り", en: "★ Favorites" },
  { id: "hist", ja: "履歴", en: "History" },
];
const count = (id: VaalTab): number | null => (id === "fav" ? favs.value.length : id === "hist" ? history.value.length : null);
const setTab = (t: VaalTab): void => void (vaalTab.value = t);
const STEPS = [
  ["① ジェム", "① Gem"],
  ["② 値段", "② Prices"],
  ["③ 道を比べる", "③ Routes"],
  ["④ 収支", "④ Ledger"],
] as const;

// 今見ている段 (帯の下に頭が来た一番下の段)
const active = ref(0);
function onScroll(): void {
  let a = 0;
  STEP_IDS.forEach((id, i) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top != null && top < 170) a = i;
  });
  active.value = a;
}
onMounted(() => {
  void v.g.loadMarket();
  v.openLast();
  window.addEventListener("scroll", onScroll, { passive: true });
});
onBeforeUnmount(() => window.removeEventListener("scroll", onScroll));
</script>

<template>
  <div class="flex min-w-0 flex-1 flex-col">
  <!-- 上の切り替えタブ (12-21 オーナー「タブは見えた状態に」= 戻るボタンをやめた、U-49g)。エミュ・相場と同じ位置 (左端) に置くので真ん中寄せの箱の外、色は皮のまま。エミュはこのページを閉じてクラフトへ -->
  <div class="px-4 pt-4"><ModeTabs :active="null" @pick="(m) => m === 'hand' && closeVaalPage()" /></div>
  <div class="vw" data-vaal-web>
    <div class="vw-top">
      <h1 class="vw-h1">{{ tr("ヴァールの天秤", "Vaal Scales") }}</h1>
      <span class="vw-dim">{{ tr("レベル 21 · 品質 23% のジェムを手に入れる 5 つの道を、1 回あたりの期待収支で比べる", "Compare 5 routes to a level 21 / 23% gem by expected profit per try") }}</span>
    </div>
    <div class="vw-sticky">
      <div class="vw-tabs" role="tablist">
        <button v-for="t in TABS" :key="t.id" type="button" role="tab" :aria-selected="vaalTab === t.id" :class="{ on: vaalTab === t.id }" :data-vaal-tab="t.id" @click="setTab(t.id)">
          {{ tr(t.ja, t.en) }}<b v-if="count(t.id) != null">{{ count(t.id) }}</b>
        </button>
      </div>
      <nav v-if="vaalTab === 'calc'" class="vw-steps" :aria-label="tr('段', 'Steps')">
        <button v-for="(s, i) in STEPS" :key="i" type="button" :class="{ on: active === i, off: !v.g.selected.value && i > 0 }" :data-ui="`vaal-go=${i + 1}`" @click="goStep(i)">{{ tr(s[0], s[1]) }}</button>
      </nav>
    </div>
    <p v-if="v.g.marketError.value" class="vw-err">{{ tr("相場が取れなかった", "Could not load prices") }}: {{ v.g.marketError.value }}</p>
    <VaalCalc v-if="vaalTab === 'calc'" :v="v" />
    <VaalFavs v-else-if="vaalTab === 'fav'" :v="v" />
    <VaalHistory v-else :v="v" />
    <p class="vw-dim vw-src">{{ tr("ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 · ジェムの値段: 手入力 (トレードの検索は公式サイトで開く)", "Gem list: game client · Materials: market · Gem prices: typed by you (trade search opens the official site)") }}</p>
  </div>
  </div>
</template>
