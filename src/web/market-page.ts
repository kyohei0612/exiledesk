/**
 * market-page.ts — Web の相場のページ (?page=market、U-49h、スイッチ marketWeb) が開いているか。
 * 中身はアプリのカレンシーランキング (views/CurrencyRanking.vue を embedded で置く、app.md の相場の節)。
 * 開くのは page.ts の openMarketPage (離れる時の確かめを通す)、閉じるのはここ (vaal-page.ts と同じ形)
 */
import { ref } from "vue";

export const marketPage = ref(false);
export function closeMarketPage(): void {
  marketPage.value = false;
}
