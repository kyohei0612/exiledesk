/**
 * vaal-page.ts — Web のヴァールの天秤のページ (?page=vaal、U-49g、スイッチ vaalGemWeb) が開いているか。
 * 開くのは page.ts の openVaalPage (離れる時の確かめを通す)、閉じるのはここ (クラフトは隠していただけなので前のまま)。
 * page.ts が 500 行に近いので、ページの印だけここに置く (post-page.ts と同じ形)
 */
import { ref } from "vue";
import { marketPage } from "./market-page";

export const vaalPage = ref(false);
export function closeVaalPage(): void {
  vaalPage.value = false;
}
/** ほかのページへ移る時に、上のタブで開く Web だけのページ (ヴァールの天秤 U-49g・相場 U-49h) を閉じる (page.ts の行を増やさないため 1 つに) */
export function closeExtraPages(): void {
  vaalPage.value = false;
  marketPage.value = false;
}
