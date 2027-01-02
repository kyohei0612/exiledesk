<!--
  VaalHistory.vue — ヴァールの天秤 (Web) の「履歴」のタブ (U-49g、U1T 12-21 デザイン部長)
  左 = 最近見たジェム (押すと前回の値段で開く・☆ でお気に入りへ)、右 = 残した収支 (④ の「この収支を履歴に残す」で 1 行、合計付き)。
  覚える所はジェム部長の口 (gem-corrupt/vaal-memory.ts) だけ
-->
<script setup lang="ts">
import { computed, ref } from "vue";
import { nameOf, tr } from "../../i18n/lang";
import { GEMS, type GemInfo } from "../../views/gem-corrupt/gem-list";
import { clearHistory, history, isFav, recent, removeHistory, routeLabel, summarizeHistory, toggleFav } from "../../views/gem-corrupt/vaal-memory";
import { evClass, tidyMoney } from "../../views/gem-corrupt/ui";
import { currencyJa } from "../../state/display-currency";
import { inUnit, unitFor } from "./one-unit";
import { fmtWhen } from "./vaal-tab";
import type { VaalWeb } from "./use-vaal-web";

const props = defineProps<{ v: VaalWeb }>();
const gemOf = (en: string): GemInfo | undefined => GEMS.find((x) => x.en === en);
const recentRows = computed(() => recent.value.map((r) => ({ ...r, gem: gemOf(r.en) })).filter((r) => r.gem != null));

/** ジェムごとにまとめる (道は混ざるので出さない) */
const byGem = ref(false);
const rows = computed(() => history.value);
const sum = computed(() => summarizeHistory(rows.value));
/** 収支 0 は単位を付けない (0 は一番下の通貨 = 高貴に落ちて列の中で単位がばらつく、LedgerCard と同じ) */
// 天秤では高貴を使わない (カオスか神、12-27 vaal-cur.ts)
const pl = (n: number): string => (n === 0 ? "0" : inUnit(n, unitFor([n]), true));
const confirmClear = ref(false);
function onClear(): void {
  if (!confirmClear.value) { confirmClear.value = true; return; }
  clearHistory();
  confirmClear.value = false;
}
</script>

<template>
  <div class="vw-hist" data-vaal-hist>
    <section class="vw-card">
      <div class="vw-head">
        <h2 class="vw-ttl">{{ tr("最近見たジェム", "Recently viewed") }}</h2>
        <span class="vw-dim">{{ tr("押すと前回の値段で開く", "Opens with your last prices") }}</span>
      </div>
      <p v-if="!recentRows.length" class="vw-dim">{{ tr("まだありません。計算のタブでジェムを選ぶと、ここに並びます。", "Nothing yet. Gems you pick in Calculate appear here.") }}</p>
      <table v-else class="vw-tbl vw-tbl-h vw-tbl-recent">
        <tbody>
          <tr v-for="r in recentRows" :key="r.en">
            <td><button type="button" data-ui="vaal-hist-gem" class="vw-gem-btn" @click="props.v.openGem(r.gem!)">{{ nameOf(r.gem!) }}</button></td>
            <td class="vw-dim">{{ fmtWhen(r.at) }}</td>
            <td class="vw-num vw-hist-acts">
              <button type="button" class="vw-lnk" data-ui="vaal-hist-open" @click="props.v.openGem(r.gem!)">{{ tr("開く", "Open") }}</button>
              <button type="button" class="vw-star" :class="{ on: isFav(r.en) }" :title="tr('お気に入り', 'Favorite')" data-ui="vaal-hist-fav" @click="toggleFav(r.en)">{{ isFav(r.en) ? "★" : "☆" }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="vw-card">
      <div class="vw-head">
        <h2 class="vw-ttl">{{ tr("残した収支", "Saved results") }}</h2>
        <span class="vw-dim">{{ tr("「収支をつける」の「この収支を履歴に残す」で 1 行", "One row per “Save to history” in Track results") }}</span>
      </div>
      <p v-if="!rows.length" class="vw-dim">{{ tr("まだありません。「収支をつける」で「この収支を履歴に残す」を押すと、ここに並びます。", "Nothing yet. Press “Save to history” in Track results to keep a result here.") }}</p>
      <template v-else>
        <div class="overflow-x-auto">
          <table class="vw-tbl vw-tbl-h vw-tbl-saved">
            <thead>
              <tr><th>{{ byGem ? tr("最後", "Last") : tr("日", "Date") }}</th><th>{{ byGem ? tr("ジェム", "Gem") : tr("ジェム · 道", "Gem · route") }}</th><th>{{ tr("回数", "Tries") }}</th><th>{{ tr("収支", "Profit") }}</th><th v-if="!byGem" /></tr>
            </thead>
            <tbody v-if="!byGem">
              <tr v-for="r in rows" :key="r.id">
                <td class="vw-dim">{{ fmtWhen(r.at, false) }}</td>
                <td>{{ gemOf(r.en) ? nameOf(gemOf(r.en)!) : r.en }}<div class="vw-dim">{{ routeLabel(r.route) }}<template v-if="r.sockets === 2"> · {{ tr("2 ソケット", "2 sockets") }}</template><template v-if="r.otherCost"> · {{ tr("その他経費", "Other costs") }} {{ tidyMoney(`${r.otherCost.v} ${currencyJa(r.otherCost.c)}`) }}</template></div></td>
                <td class="vw-num" :data-k="tr('回数', 'Tries')">{{ r.attempts }}</td>
                <td class="vw-num" :data-k="tr('収支', 'Profit')" :class="evClass(r.profit)">{{ pl(r.profit) }}</td>
                <td class="vw-num"><button type="button" class="vw-x" :title="tr('この行を消す', 'Remove')" data-ui="vaal-hist-remove" @click="removeHistory(r.id)">×</button></td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr v-for="s in sum.byGem" :key="s.en">
                <td class="vw-dim">{{ fmtWhen(s.lastAt, false) }}</td>
                <td>{{ gemOf(s.en) ? nameOf(gemOf(s.en)!) : s.en }}<div class="vw-dim">{{ s.count }} {{ tr("回の記録", "records") }}</div></td>
                <td class="vw-num" :data-k="tr('回数', 'Tries')">{{ s.attempts }}</td>
                <td class="vw-num" :data-k="tr('収支', 'Profit')" :class="evClass(s.profit)">{{ pl(s.profit) }}</td>
              </tr>
            </tbody>
            <tbody>
              <tr class="vw-tot">
                <td>{{ tr("合計", "Total") }}</td><td>{{ sum.count }} {{ tr("回の記録", "records") }}</td>
                <td class="vw-num" :data-k="tr('回数', 'Tries')">{{ sum.attempts }}</td>
                <td class="vw-num" :data-k="tr('収支', 'Profit')" :class="evClass(sum.profit)">{{ pl(sum.profit) }}</td><td v-if="!byGem" />
              </tr>
            </tbody>
          </table>
        </div>
        <div class="vw-tiny">
          <button type="button" class="vw-lnk" data-ui="vaal-hist-group" @click="byGem = !byGem">{{ byGem ? tr("1 行ずつに戻す", "Show each record") : tr("ジェムごとにまとめる", "Group by gem") }}</button>
          <button type="button" class="vw-lnk" data-ui="vaal-hist-clear" @click="onClear">{{ confirmClear ? tr("本当に全部消す", "Really clear all") : tr("記録を消す", "Clear records") }}</button>
        </div>
      </template>
    </section>
  </div>
</template>
