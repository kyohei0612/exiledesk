<!--
  VaalWebPage.vue — Web のヴァールの天秤 (ジェムコラプトの賭け) のページ (U-49g、?page=vaal、スイッチ vaalGemWeb の下)
  U1T (12-21): 上のタブ「計算 / ★ お気に入り / 履歴」(付いて来る、sticky)。計算 = 作業台 (案 A、オーナー 12-22「A 作業台」): 左で値段、右に一番得な道と期待値。
  ① 〜 ④ の段の札は 12-22 に無くした (1 ページを上から読めば済む)。モックは docs/org/design/notes/vaal-gem-1221/u1t.html と ux/u1t-*.png
  差し色はこの画面の中だけいつもヴァールの赤 (印 data-vaal-web、style.css の --exile-color-vaal-*)。計算と覚える所はジェム部長の部品 (app.md A-30〜A-36)
-->
<script setup lang="ts">
import { onMounted, ref } from "vue";
import { tr } from "../../i18n/lang";
import "../../styles/vaal-web.css";
import { useVaalWeb } from "./use-vaal-web";
import VaalCalc from "./VaalCalc.vue";
import VaalFavs from "./VaalFavs.vue";
import VaalHistory from "./VaalHistory.vue";
import { favs, history } from "../../views/gem-corrupt/vaal-memory";
import { closeVaalPage } from "../vaal-page";
import ModeTabs from "../../components/for-share/ModeTabs.vue";
import { vaalTab, type VaalTab } from "./vaal-tab";
import HowToDialog from "./HowToDialog.vue";
/** 「全部 0 に」の確かめ (askConfirm) の窓。窓は App.vue (アプリ) にしか無く、Web では押しても答えを待ったまま何も起きなかった (12-22 UX の総当たり) */
import ConfirmDialog from "../../components/ConfirmDialog.vue";

const v = useVaalWeb();
const TABS: { id: VaalTab; ja: string; en: string }[] = [
  { id: "calc", ja: "計算", en: "Calculate" },
  { id: "fav", ja: "★ お気に入り", en: "★ Favorites" },
  { id: "hist", ja: "履歴", en: "History" },
];
const count = (id: VaalTab): number | null => (id === "fav" ? favs.value.length : id === "hist" ? history.value.length : null);
const setTab = (t: VaalTab): void => void (vaalTab.value = t);
/** 「作り方」のポップアップ (オーナー 12-22「作り方はここの欄でいつでも見れるように」)。どの段でも開ける、ページの中だけ */
const howOpen = ref(false);
onMounted(() => {
  void v.g.loadMarket();
  v.openLast();
});
</script>

<template>
  <div class="flex min-w-0 flex-1 flex-col">
  <!-- 上の切り替えタブ (12-21 オーナー「タブは見えた状態に」= 戻るボタンをやめた、U-49g)。エミュ・相場と同じ位置 (左端) に置くので真ん中寄せの箱の外、色は皮のまま。エミュはこのページを閉じてクラフトへ -->
  <div class="px-4 pt-4"><ModeTabs :active="null" @pick="(m) => m === 'hand' && closeVaalPage()" /></div>
  <div class="vw" data-vaal-web>
    <div class="vw-top">
      <h1 class="vw-h1">{{ tr("ヴァールの天秤", "Vaal Scales") }}</h1>
      <!-- 見出しのすぐ横の赤い塗りのボタン + ? の丸。ページを開いた時に 2 回だけ軽く光る (オーナー 12-23「作り方もっと目立たせておけ」) -->
      <button type="button" class="vw-howbtn" data-ui="vaal-howto-open" :aria-expanded="howOpen" @click="howOpen = true"><i class="vw-howbtn-q" aria-hidden="true">?</i>{{ tr("作り方", "How to craft") }}</button>
      <span class="vw-dim vw-top-sub">{{ tr("レベル 21 · 品質 23% のジェムを、どの道で作る (買う) のが一番得か", "Which route to a level 21 / 23% gem pays best") }}</span>
    </div>
    <HowToDialog v-if="howOpen" @close="howOpen = false" />
    <ConfirmDialog />
    <div class="vw-sticky">
      <div class="vw-tabs" role="tablist">
        <button v-for="t in TABS" :key="t.id" type="button" role="tab" :aria-selected="vaalTab === t.id" :class="{ on: vaalTab === t.id }" :data-vaal-tab="t.id" @click="setTab(t.id)">
          {{ tr(t.ja, t.en) }}<b v-if="count(t.id) != null">{{ count(t.id) }}</b>
        </button>
      </div>
    </div>
    <p v-if="v.g.marketError.value" class="vw-err">{{ tr("相場が取れなかった", "Could not load prices") }}: {{ v.g.marketError.value }}</p>
    <VaalCalc v-if="vaalTab === 'calc'" :v="v" />
    <VaalFavs v-else-if="vaalTab === 'fav'" :v="v" />
    <VaalHistory v-else :v="v" />
    <p class="vw-dim vw-src">{{ tr("ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 · ジェムの値段: 手入力 (トレードの検索は公式サイトで開く)", "Gem list: game client · Materials: market · Gem prices: typed by you (trade search opens the official site)") }}</p>
  </div>
  </div>
</template>
