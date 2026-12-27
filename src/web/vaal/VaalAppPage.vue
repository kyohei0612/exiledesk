<!--
  VaalAppPage.vue — アプリのヴァールの天秤 = Web の天秤と同じ部品・同じ見た目 (12-25 アプリの統一、A-37・A-30〜A-36・U-49g)
  オーナー 12-25「アプリ版もUIウェブ版に統一して　見づらいし同じ管理した方が良いわ」「違うのはトレードの検索が自動なところ以外は一緒なはず」。
  モック progress/owner-snaps/vaal-app-unify/mock-1280.png (OK 済み): 上のタブ 計算 / ★ お気に入り / 履歴 + 右端に 自動ジェム監視 (アプリだけ)。
  違いはトレードの自動検索から来る物だけ: 売値が自動で入る (use-gem-sale-app.ts)・値段の段の頭の「取り直す」(AppSaleHead)・ジェムの名前の ★ の隣の「監視へ +」(WatchToggleButton、A-41)・行ごとの捌き速度 (AppSaleRow)・自動ジェム監視のタブ。
  素材の相場も計算も Web と同じ 1 か所 (取引所のペアのレートは使わない = Web と同じ marketOnly)。前のアプリの画面 (GemCorrupt.vue と 5 つのパネル) は消した
-->
<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import "../../styles/vaal-web.css";
import { useVaalWeb } from "./use-vaal-web";
import VaalCalc from "./VaalCalc.vue";
import VaalFavs from "./VaalFavs.vue";
import VaalHistory from "./VaalHistory.vue";
import HowToDialog from "./HowToDialog.vue";
import AppSaleHead from "./AppSaleHead.vue";
import WatchToggleButton from "../../components/WatchToggleButton.vue";
import AppSaleRow from "./AppSaleRow.vue";
import { recordedFavSale, recordedFavAge, reloadFlow } from "./app-flow";
import GemWatch from "../../views/GemWatch.vue";
import { favs, history, seedLastBudget } from "../../views/gem-corrupt/vaal-memory";
import { useGemSaleApp } from "../../views/gem-corrupt/use-gem-sale-app";
import { loadAppBudget } from "../../views/gem-corrupt/run-amount";
import { GEMS } from "../../views/gem-corrupt/gem-list";
import { recordHistory } from "../../services/history";
import { openExternal } from "../../services/trade2/open-external";
import { pendingGemCorrupt, vaalScalesTab } from "../../state/app-nav";
import { vaalTab, type VaalTab } from "./vaal-tab";

// アプリの前の予算 (全ジェムで 1 つ) を、覚えの無いジェムの既定の種に (A-31・A-36)
seedLastBudget(loadAppBudget());
const v = useVaalWeb({ sale: useGemSaleApp, record: recordHistory, extras: { head: AppSaleHead, row: AppSaleRow, gemSide: WatchToggleButton, favSale: recordedFavSale, favAge: recordedFavAge } });
const TABS: { id: VaalTab; label: string }[] = [
  { id: "calc", label: "計算" },
  { id: "fav", label: "★ お気に入り" },
  { id: "hist", label: "履歴" },
];
const count = (id: VaalTab): number | null => (id === "fav" ? favs.value.length : id === "hist" ? history.value.length : null);
const watching = (): boolean => vaalScalesTab.value === "gem-watch";
function setTab(t: VaalTab): void {
  vaalTab.value = t;
  vaalScalesTab.value = "gem-corrupt";
}
/** 字は Web の天秤と同じ Noto Sans JP + 見出しの Shippori Mincho B1 (A-37。Web は web/look-mark.ts が同じ URL を読む、見た目は vaal-web.css の [data-vaal-app]) */
const FONT_URL = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Shippori+Mincho+B1:wght@600;700&display=swap";
function askFont(): void {
  if (document.querySelector(`link[href="${FONT_URL}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = FONT_URL;
  document.head.appendChild(l);
}
askFont();
const howOpen = ref(false);
const root = ref<HTMLElement | null>(null);
onMounted(() => {
  void v.g.loadMarket();
  void reloadFlow(); // お気に入りの札が記録の値段を読む (計算のタブを開く前でも)
  if (!pendingGemCorrupt.value) v.openLast();
});
/** 自動ジェム監視の表の「計算 ↗」から来た時 (state/app-nav.ts の openGemCorrupt): そのジェムを計算のタブで開く */
watch(pendingGemCorrupt, (en) => {
  if (!en) return;
  pendingGemCorrupt.value = null;
  const gem = GEMS.find((x) => x.en === en);
  if (!gem) return;
  vaalTab.value = "calc";
  if (v.g.selected.value?.en !== gem.en) v.openGem(gem);
  // 開き直しで同じジェムが開いていて、まだ取引所の値を取れていない (巡回とぶつかった・中止した) 時は取る。
  // 取れている時は取り直さない (本数を増やさない、A-40)。12-25 オーナー「計算ボタン押したら勝手に値段入れてくれてた」
  else if (!v.g.pricing.value && Object.values(v.g.saleInfo.value).every((r) => r == null)) void v.g.fetchSalePrices(false, "監視の計算 ↗ を押した");
  void nextTick(() => root.value?.closest<HTMLElement>("[data-vaal-scroller]")?.scrollTo({ top: 0 }));
}, { immediate: true });
/** アプリの窓の中では target=_blank のリンクを外のブラウザで開く (Web の部品はそのまま <a> を使う) */
function onClick(e: MouseEvent): void {
  const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>("a[target=_blank]");
  if (!a?.href) return;
  e.preventDefault();
  void openExternal(a.href);
}
</script>

<template>
  <div ref="root" class="vw vw-app" data-vaal-web data-vaal-app @click.capture="onClick">
    <div class="vw-top">
      <button type="button" class="vw-howbtn" data-ui="vaal-howto-open" :aria-expanded="howOpen" @click="howOpen = true"><i class="vw-howbtn-q" aria-hidden="true">?</i>作り方</button>
      <span class="vw-dim vw-top-sub">レベル 21 · 品質 23% のジェムを、どの道で作る (買う) のが一番得か</span>
    </div>
    <HowToDialog v-if="howOpen" @close="howOpen = false" />
    <div class="vw-sticky">
      <div class="vw-tabs" role="tablist">
        <button v-for="t in TABS" :key="t.id" type="button" role="tab" :aria-selected="!watching() && vaalTab === t.id" :class="{ on: !watching() && vaalTab === t.id }" :data-vaal-tab="t.id" @click="setTab(t.id)">
          {{ t.label }}<b v-if="count(t.id) != null">{{ count(t.id) }}</b>
        </button>
        <!-- アプリだけ: 自動ジェム監視 (トレードの自動検索から来る物、右端) -->
        <button type="button" role="tab" class="vw-tab-app" :aria-selected="watching()" :class="{ on: watching() }" data-vaal-tab="gem-watch" @click="vaalScalesTab = 'gem-watch'">自動ジェム監視<i class="vw-apponly">アプリだけ</i></button>
      </div>
    </div>
    <KeepAlive><GemWatch v-if="watching()" /></KeepAlive>
    <template v-if="!watching()">
      <p v-if="v.g.marketError.value" class="vw-err">相場が取れなかった: {{ v.g.marketError.value }}</p>
      <VaalCalc v-if="vaalTab === 'calc'" :v="v" />
      <VaalFavs v-else-if="vaalTab === 'fav'" :v="v" />
      <VaalHistory v-else :v="v" />
      <p class="vw-dim vw-src">ジェム一覧と素材の説明: ゲームクライアント · 素材の値段: 相場 · ジェムの値段: 取引所の検索 (自動) と手直し</p>
    </template>
  </div>
</template>
