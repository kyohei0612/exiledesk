/**
 * market-page.ts — Web の相場のページ (?page=market、U-49h、スイッチ marketWeb) が開いているか。
 * 中身はアプリのカレンシーランキング (views/CurrencyRanking.vue を embedded で置く、app.md の相場の節)。
 * 開くのは page.ts の openMarketPage (離れる時の確かめを通す)、閉じるのはここ (vaal-page.ts と同じ形)
 * 中のタブ「カレンシー / ユニーク」(A-19b、スイッチ uniqueWeb) もここ。ユニークは ?page=market-unique で直に開ける (page.ts が marketQuery・applyMarket を使う)
 */
import { ref } from "vue";
import { flag } from "./release-flags";

export const marketPage = ref(false);
/** 相場のページの中のタブ (CurrencyRanking.vue の v-model:tab) */
export const marketTab = ref<string>("currency");
/** 今の相場のページの URL の 1 組 */
export function marketQuery(): string {
  return marketTab.value === "unique" && flag("uniqueWeb") ? "page=market-unique" : "page=market";
}
/** URL の 1 組 → 相場のページを開くか (開く時は中のタブも合わせる) */
export function applyMarket(p: string): boolean {
  if (!flag("marketWeb") || (p !== "page=market" && p !== "page=market-unique")) return false;
  marketTab.value = p === "page=market-unique" && flag("uniqueWeb") ? "unique" : "currency";
  return true;
}
export function closeMarketPage(): void {
  marketPage.value = false;
}
