/**
 * daily-maint.ts — デイリーのメンテナンス中 (D-104、オーナー 11-26「18:00目安みたいな感じでよく見るメンテナンスUI作って」、11-29「使えるよねこれ普通によかった」= 次のメンテにも使う)。
 * 門の間はデイリーの画面 (DailyPage.vue) の中身をメンテナンス中の画面 (DailyMaint.vue) に替える。ボタン・シェアの URL・直打ち・開いたままの画面のどれでも同じ。
 * 門 = 別サイト signal.exiledesk.com/maint.txt (返事の合図と同じ server/signal) の 1 行目が「メンテ 1」の時だけ閉じる (版上げなし)。
 *   「メンテ 0」・読めない・ファイルが無い時は開ける (11-26 の時刻の門は 11-29 に外した)。
 *   デイリーの画面にいる間は 1 分おきと、画面に戻った時に読み直す。
 * 開発版は合図で閉じず、URL の ?maint の時だけ閉じる (絵を撮る用)。
 */
import { ref } from "vue";
import { DEV_BUILD } from "../../web/release-flags";

const URL_ON = DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("maint");
const SIGNAL_URL = ((import.meta.env.VITE_SIGNAL as string | undefined) ?? "https://signal.exiledesk.com").replace(/\/$/, "");

/** 合図: true = メンテ 1 (閉じる)、false = それ以外・読めない */
const signal = ref(false);
let lastRead = -Infinity;
async function readSignal(): Promise<void> {
  if (DEV_BUILD || typeof fetch !== "function") return;
  if (Date.now() - lastRead < 60_000) return;
  lastRead = Date.now();
  try {
    const r = await fetch(`${SIGNAL_URL}/maint.txt`, { cache: "no-store" });
    if (!r.ok) { signal.value = false; return; }
    const head = (await r.text()).split(/\r?\n/)[0]?.trim() ?? "";
    signal.value = /^メンテ\s*1$/.test(head);
  } catch { /* 読めない時は前の読みのまま (初めは開ける) */ }
}
if (typeof document !== "undefined" && !DEV_BUILD) {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { lastRead = -Infinity; void readSignal(); } });
}

/** 今デイリーをメンテナンス中にするか (秒ごとに呼ばれる。合図の読み直しは 1 分おき) */
export function dailyMaint(): boolean {
  if (DEV_BUILD) return URL_ON;
  void readSignal();
  return signal.value;
}
