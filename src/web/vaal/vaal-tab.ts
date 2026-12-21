/**
 * vaal-tab.ts — ヴァールの天秤 (Web) の上のタブ「計算 / お気に入り / 履歴」(U-49g、U1T 12-21 デザイン部長)
 * お気に入り・履歴からジェムを開く時は、計算のタブへ移って前回の値段のまま開く (② は畳まない、オーナー 12-22)
 */
import { ref } from "vue";
import { tr } from "../../i18n/lang";

/** 時刻の短い字: 今日 09:41 / 昨日 22:10 / 12/17 (値段を打った時・最近見た時・残した収支の日)。英語は文の途中に入るので小文字 (today / yesterday) */
export function fmtWhen(ms: number, withTime = true): string {
  const d = new Date(ms);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date()) - day(d)) / 86_400_000);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (withTime && diff === 0) return `${tr("今日", "today")} ${hm}`;
  if (withTime && diff === 1) return `${tr("昨日", "yesterday")} ${hm}`;
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export type VaalTab = "calc" | "fav" | "hist";
export const vaalTab = ref<VaalTab>("calc");
