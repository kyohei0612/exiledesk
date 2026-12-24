/**
 * app-flow.ts — アプリだけ: 値段の段の札 (AppSaleHead・AppSaleRow) が一緒に見る捌き速度の記録と「売れたリスト」の開き閉じ (12-25 アプリの統一)
 * 中身は前の SalePanel.vue と同じ (記録の読み直し 5 秒ごと・取得が済んだら読み直す)。Web は読まない (VaalAppPage だけが札を渡す)
 */
import { ref } from "vue";
import { loadFlow, loadFlowStatus, type FlowStatus, type FlowStore } from "../../services/market-flow";
import type { SaleKey } from "../../views/gem-corrupt/gem-list";

export const flowStore = ref<FlowStore | null>(null);
export const flowStatus = ref<FlowStatus | null>(null);
/** 取引所から最後に取り終えた時刻 (ms)。まだなら null */
export const fetchedAt = ref<number | null>(null);
/** 「N 分前」の時計 */
export const nowMs = ref(Date.now());
/** 売れたリスト: 開いているか・行から開いた時はその条件だけ */
export const soldOpen = ref(false);
export const soldOnly = ref<SaleKey | null>(null);
export function openSold(key: SaleKey | null): void {
  soldOnly.value = key;
  soldOpen.value = true;
}

export async function reloadFlow(): Promise<void> {
  flowStore.value = await loadFlow();
  flowStatus.value = await loadFlowStatus();
}
let timer: ReturnType<typeof setInterval> | null = null;
let tick: ReturnType<typeof setInterval> | null = null;
/** 画面が見えている間だけ回す (前の SalePanel と同じ間隔) */
export function startFlow(): void {
  void reloadFlow();
  if (!tick) tick = setInterval(() => (nowMs.value = Date.now()), 1000);
  if (timer) return;
  timer = setInterval(async () => {
    flowStatus.value = await loadFlowStatus();
    if (flowStatus.value && !flowStatus.value.sampling && flowStatus.value.last_at > (flowStore.value?.sampled_at ?? 0)) flowStore.value = await loadFlow();
  }, 5000);
}
export function stopFlow(): void {
  if (timer) clearInterval(timer);
  if (tick) clearInterval(tick);
  timer = null;
  tick = null;
}
/** 「2 分前」「たった今」 */
export function agoText(ms: number | null, now: number): string {
  if (ms == null) return "";
  const m = Math.floor((now - ms) / 60000);
  return m <= 0 ? "たった今" : m < 60 ? `${m} 分前` : `${Math.floor(m / 60)} 時間前`;
}
