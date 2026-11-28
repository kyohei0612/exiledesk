/**
 * daily-maint.ts — デイリーのメンテナンス中 (D-104、オーナー 11-26「18:00目安みたいな感じでよく見るメンテナンスUI作って」)。
 * 門の間はデイリーの画面 (DailyPage.vue) の中身をメンテナンス中の画面 (DailyMaint.vue) に替える。
 * 11-26 のメンテは 2 コース (0.1.816) で終わり、本番の門 (signal.exiledesk.com/maint.txt の合図と 11-26 16:00 の時刻) は 11-29 の片付けで外した (使う所が無かった)。
 * 今は開発版の URL の ?maint の時だけ閉じる (絵を撮る用)。次のメンテで本番の門が要る時は 11-29 より前のこのファイルから戻す。
 */
import { DEV_BUILD } from "../../web/release-flags";

const URL_ON = DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("maint");

/** 今デイリーをメンテナンス中にするか (秒ごとに呼ばれる) */
export function dailyMaint(): boolean {
  return URL_ON;
}
