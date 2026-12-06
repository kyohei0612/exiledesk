/**
 * daily-maint.ts — デイリーのメンテナンス中 (D-104、オーナー 11-26「18:00目安みたいな感じでよく見るメンテナンスUI作って」、11-29「使えるよねこれ普通によかった」= 次のメンテにも使う)。
 * 門の間はデイリーの画面 (DailyPage.vue) の中身をメンテナンス中の画面 (DailyMaint.vue) に替える。ボタン・シェアの URL・直打ち・開いたままの画面のどれでも同じ。
 * 門 = 別サイト signal.exiledesk.com/maint.txt の 1 行目が「メンテ 1」の時だけ閉じる。読みと判定は止めるスイッチの 1 か所 web/maint.ts (Y-116、12-06 から)。
 *   「メンテ 0」・読めない・ファイルが無い時は開ける。デイリーの画面にいる間は 1 分おきと、画面に戻った時に読み直す。
 * 開発版は合図で閉じず、URL の ?maint (?maint=daily も) の時だけ閉じる (絵を撮る用)。
 */
import { pageStopped, pollMaint } from "../../web/maint";

/** 今デイリーをメンテナンス中にするか (秒ごとに呼ばれる。合図の読み直しは 1 分おき) */
export function dailyMaint(): boolean {
  pollMaint();
  return pageStopped("daily");
}
