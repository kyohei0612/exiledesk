/**
 * app-flow.ts — アプリだけ: 値段の段の札 (AppSaleHead・AppSaleRow) が一緒に見る捌き速度の記録と「売れたリスト」の開き閉じ (12-25 アプリの統一)
 * 中身は前の SalePanel.vue と同じ (記録の読み直し 5 秒ごと・取得が済んだら読み直す)。Web は読まない (VaalAppPage だけが札を渡す)
 */
import { ref } from "vue";
import { loadFlow, loadFlowStatus, type FlowStatus, type FlowStore } from "../../services/market-flow";
import { SALE_ROWS, type SaleKey } from "../../views/gem-corrupt/gem-list";
import { marketStore } from "../../state/market-store";
import { toExalted } from "../../services/money";
import { watchKey } from "../../views/gem-corrupt/row-query";
import { SALE_STALE_MS } from "../../views/gem-corrupt/vaal-memory";
import type { SalePrices, SocketPlan } from "../../views/gem-corrupt/model";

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

/**
 * アプリのお気に入りの札の売値 = 自動ジェム監視の記録の一番安い値段 (A-37、12-25 オーナー「おすすめで」)。アプリは手の売値を覚えないので、Web の覚えた売値の代わり。
 * 計算のタブが記録を読む時 (use-gem-sale の recordedExalted) と同じ線: 記録は 5 ソケットの条件だけ (2 ソケットで売るジェムは null)・リーグが今の取引所と違えば使わない
 */
function recordedRows(en: string, sockets: SocketPlan): { sale: SalePrices; at: number | null } | null {
  const f = flowStore.value;
  if (sockets !== 5 || !f || !f.league || f.league !== marketStore.tradeLeague.value) return null;
  const sale: SalePrices = { level21: null, quality23: null, finished: null };
  let at: number | null = null;
  for (const row of SALE_ROWS) {
    const st = f.states?.[watchKey(en, row.key)];
    if (st?.cheapest_amount == null || !(st.cheapest_amount > 0)) continue;
    const ex = toExalted(st.cheapest_amount, st.cheapest_currency ?? "exalted", marketStore.rates.value);
    if (ex == null) continue;
    sale[row.key] = Math.round(ex * 100) / 100;
    at = at == null ? st.sampled_at : Math.min(at, st.sampled_at); // 一番古い行の時刻 (秒)
  }
  return at == null ? null : { sale, at };
}
export const recordedFavSale = (en: string, sockets: SocketPlan): SalePrices | null => recordedRows(en, sockets)?.sale ?? null;
/** 札の「値段 ◯」= 記録の時刻 (3 日より前は琥珀、Web の saleAge と同じ線) */
export function recordedFavAge(en: string, sockets: SocketPlan): { at: number | null; stale: boolean } {
  const sec = recordedRows(en, sockets)?.at ?? null;
  const at = sec == null ? null : sec * 1000; // 記録は秒、札の fmtWhen は ms
  return { at, stale: at == null || Date.now() - at > SALE_STALE_MS };
}
