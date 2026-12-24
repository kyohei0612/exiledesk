/**
 * vaal-page.ts — Web のヴァールの天秤のページ (?page=vaal、U-49g、スイッチ vaalGemWeb) が開いているか。
 * 開くのは page.ts の openVaalPage (離れる時の確かめを通す)、閉じるのはここ (クラフトは隠していただけなので前のまま)。
 * page.ts が 500 行に近いので、ページの印だけここに置く (post-page.ts と同じ形)
 */
import { ref } from "vue";
import { marketPage } from "./market-page";
import WEB_TABS from "./web-tabs.json";

export const vaalPage = ref(false);
export function closeVaalPage(): void {
  vaalPage.value = false;
}
/**
 * ?page= の値 → 分析の画面名 (Y-13 の track("page:tab", 名前))。上のタブで開く 1 枚のページ (相場・ヴァールの天秤・コスメティック …) は
 * 表 web-tabs.json の page / screen から引く (タブを足したら表に 1 行で印も出る。監査の案 4、12-21)。無ければ null
 */
export function tabScreenOf(p: string): string | null {
  const q = p === "page=market-unique" ? "page=market" : p; // 相場のタブ「ユニーク」(A-19b) は相場と同じ画面名
  return WEB_TABS.tabs.find((t) => t.page === q)?.screen ?? null;
}
/** ほかのページへ移る時に、上のタブで開く Web だけのページ (ヴァールの天秤 U-49g・相場 U-49h) を閉じる (page.ts の行を増やさないため 1 つに) */
export function closeExtraPages(): void {
  vaalPage.value = false;
  marketPage.value = false;
}
