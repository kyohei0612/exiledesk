<!--
  GemWatch.vue — 自動ジェム監視 (2026-09-17 オーナー指示)
  ---------------------------------------------------------------------------
  捌き速度の追跡に入れたジェムの一覧と状態 (3 条件の判定と記録件数)。
  ジェムはジェムコラプトの賭けの「監視」ボタンで足す。検索で足す欄と使用率ランキング (poe.ninja) は 2026-12-21 に消した (G-07)。
  自動の一括取得は既定で回らず、間隔 (1〜24 時間) を選んだ時だけ市場側 (market_flow.rs) が回す (A-42)。手動の一括取得はいつでも押せる。
  決まり: A-41 (監視するジェム)・A-42 (巡回)・A-45 (売れた推定) (docs/spec/app.md)
-->
<script setup lang="ts">
import { computed, onActivated, onDeactivated, onMounted, onUnmounted, ref, watch } from "vue";
import SoldListDialog from "../components/SoldListDialog.vue";
import { SALE_KEYS, SALE_KEY_LABEL, watchKey } from "./gem-corrupt/row-query";
import { jaSkill } from "../i18n/skills-ja";
import { loadFlow, loadFlowStatus, type FlowStatus, type FlowStore } from "../services/market-flow";
import { flowBusyStatus } from "../state/fetch-busy";
import { watchGems, watchSettings } from "../state/watch-settings";
import { marketStore } from "../state/market-store";
import WatchTable from "./gem-watch/WatchTable.vue";
import ScreenHeader from "../components/ScreenHeader.vue";
import { useSweep } from "./gem-watch/use-sweep";
// 画面の部品と操作は gem-watch/ へ (2026-09-26 の分割。見た目・動きは同じ)
import SweepControls from "./gem-watch/SweepControls.vue";
import DroppedGemsCard from "./gem-watch/DroppedGemsCard.vue";
import { useEvAttempts } from "./gem-watch/use-ev-attempts";
import { useWatchActions } from "./gem-watch/use-watch-actions";
const flowStore = ref<FlowStore | null>(null);
const busy = ref(false);
const message = ref<{ ok: boolean; text: string } | null>(null);

const s = watchSettings;
/** 設定から決まる「監視するジェム」 */
const gems = computed(() => watchGems(s.value));

/**
 * 記録を読み直す。読むのはこの PC のファイルだけなので、何回呼んでも通信は発生しない
 * (オーナー指示 2026-09-17:「自動ジェム監視はアプリ内更新だからレート無い。タブ開くたびに読み直して。
 * 手動で取った情報が反映されないとズレる」)。
 */
// 一覧の期待値を出す回数 (この PC に残す) は gem-watch/use-ev-attempts.ts
const evAttempts = useEvAttempts();

const status = ref<FlowStatus | null>(null);
function reload(): void {
  void loadFlow().then((f) => {
    flowStore.value = f;
  });
  void loadFlowStatus().then((s) => (status.value = s));
}

/**
 * 監視している全銘柄を今すぐ 1 巡する (自動巡回と同じ処理を手で走らせるだけ)。
 * 手で押す分に制限は付けない (オーナー指示 2026-09-17。自動の間隔は設定で選ぶ、既定は回さない = A-42)。
 */
/** レート制限の残り秒を毎秒数え直すための時計 */
const nowMs = ref(Date.now());
let tick: number | null = null;
// 一括取得と巡回の状態・時計・周期の設定は gem-watch/use-sweep.ts へ (2026-09-19 の分割)
const { sweeping, stopSweep, sweep, retryLeft, paceLeft, sweepClock, CYCLE_OPTIONS, cycleHours, applyCycle, sweepText } = useSweep({
  reload,
  message,
  status,
  nowMs,
  gemCount: () => gems.value.length,
});
/**
 * 取得の状態はアプリ全体で 1 か所 (state/fetch-busy.ts) が 2 秒ごとに見ている。
 * この画面は 20 秒ごとの読み直しなので、そのままだと中止を押しても 20 秒近く
 * 「取得中」のまま押せなかった (2026-09-20 の確認で判明)。新しい方に合わせる。
 */
watch(flowBusyStatus, (v) => {
  if (v) status.value = v;
});

// 読み直しと時計は onActivated で始める (KeepAlive の中なので初回も activated が来る。onMounted でも読むと 2 回になっていた)
onMounted(() => {
  // 期待値の計算に素材の相場が要る (30 分以内に取っていれば通信しない)
  void marketStore.ensureMarket();
});
onActivated(() => {
  reload();
  if (tick === null) tick = window.setInterval(() => (nowMs.value = Date.now()), 1000);
  // 開いている間は 20 秒ごとに読み直す (別のタブで再取得した分がすぐ出るように)
  if (timer === null) timer = window.setInterval(reload, 20_000);
});
onDeactivated(() => {
  if (tick !== null) {
    clearInterval(tick);
    tick = null;
  }
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
});
onUnmounted(() => {
  if (tick !== null) clearInterval(tick);
  if (timer !== null) clearInterval(timer);
});
let timer: number | null = null;

// 設定の書き換え・監視リストの反映 / 外す / 戻すは gem-watch/use-watch-actions.ts
const { apply, diff, sync, remove, dropped, restore } = useWatchActions({
  gems,
  flowStore,
  busy,
  message,
  nowMs,
});

// ---- 売れたリスト ----
const soldFor = ref("");
const soldOnly = ref<(typeof SALE_KEYS)[number] | null>(null);
const soldKeys = computed(() =>
  (soldOnly.value ? [soldOnly.value] : SALE_KEYS).map((k) => ({ key: watchKey(soldFor.value, k), label: SALE_KEY_LABEL[k] })),
);
const soldTitle = computed(() => (soldFor.value ? `${jaSkill(soldFor.value)}${soldOnly.value ? ` · ${SALE_KEY_LABEL[soldOnly.value]}` : ""}` : ""));
function openSold(en: string, key: (typeof SALE_KEYS)[number] | null): void {
  soldOnly.value = key;
  soldFor.value = en;
}
</script>

<template>
  <!-- 余白はヴァールの天秤の他の 3 画面と同じ (px-6 py-4。2026-10-03 にそろえた) -->
  <section class="px-5 py-2 @container">
    <!-- 他の画面と同じ見出し (2026-09-21 オーナー指示「UI とか UX 周り、統一感持たせて」)。
         一括取得のボタンはこの画面の主役なので下のカードの操作に残す。画面名は上の帯に出しているので title は渡さない (2026-10-03) -->
    <ScreenHeader>
      監視するジェムの 3 条件 (レベル 21 / 品質 23% / 完成品) の最安と出品数を周期ごとに取り、売れるまでの時間を測ります。期待値の高い順に並びます。
      <template #source>
        売値と捌き速度: trade2 (一括取得と自動取得) · {{ sweepClock || "まだ 1 巡していません" }}
      </template>
    </ScreenHeader>
    <!-- 監視中の一覧 (手で選んだジェム 7 個まで)。操作もこのカードに入れる -->
    <WatchTable :gems="gems" :flow-store="flowStore" :attempts="evAttempts" @remove="remove" @open-sold="openSold">
      <template #controls>
        <SweepControls
          v-model:ev-attempts="evAttempts"
          :cycle-hours="cycleHours"
          :cycle-options="CYCLE_OPTIONS"
          :max-gems="s.maxGems"
          :sweeping="sweeping"
          :status="status"
          :busy="busy"
          :diff="diff"
          :retry-left="retryLeft"
          :pace-left="paceLeft"
          :sweep-clock="sweepClock"
          :sweep-text="sweepText"
          :message="message"
          @apply-cycle="applyCycle"
          @apply="apply"
          @sweep="sweep()"
          @stop-sweep="stopSweep"
          @sync="sync"
        />
      </template>
    </WatchTable>


    <!-- 最近外したジェム (8 時間で消える一時置き場。オーナー指示 2026-09-20) -->
    <DroppedGemsCard :dropped="dropped" @restore="restore" />


    <SoldListDialog :open="soldFor !== ''" :title="soldTitle" :keys="soldKeys" :store="flowStore" @close="soldFor = ''" />
  </section>
</template>

