/**
 * daily-maint.ts — デイリーのメンテナンス中 (D-104、オーナー 11-26「18:00目安みたいな感じでよく見るメンテナンスUI作って」)。
 * 門の間はデイリーの画面 (DailyPage.vue) の中身をメンテナンス中の画面 (DailyMaint.vue) に替える。ボタン・シェアの URL・直打ち・開いたままの画面のどれでも同じ。
 * 門 = 別サイト signal.exiledesk.com/maint.txt (返事の合図と同じ server/signal) の 1 行目が「メンテ 1」なら閉じる・「メンテ 0」なら開ける (一斉解除、版上げなし)。
 *   読めない・どちらでもない時は 本番の作りで 2026-11-26 16:00 (日本時間) から閉じる。どちらの場合もスイッチ dailyTwo が本番 (RELEASED) に入ったら開ける。
 *   デイリーの画面にいる間は 1 分おきと、画面に戻った時に読み直す。
 * 開発版は時刻・合図で閉じず、URL の ?maint の時だけ閉じる (絵を撮る用)。
 */
import { ref } from "vue";
import { DEV_BUILD, flag, type Flag } from "../../web/release-flags";

/** 名前の文字で本番 (RELEASED) を見る。本番の作りでは flag = RELEASED に入っているか (dailyTwo はまだ表に無いので文字で渡す) */
const releasedName = (n: string): boolean => !DEV_BUILD && flag(n as Flag);
/** 2026-11-26 16:00 JST = 07:00 UTC */
const FROM = Date.UTC(2026, 10, 26, 7, 0, 0);
const URL_ON = DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("maint");
const SIGNAL_URL = ((import.meta.env.VITE_SIGNAL as string | undefined) ?? "https://signal.exiledesk.com").replace(/\/$/, "");

/** 合図: true = メンテ 1、false = メンテ 0 (一斉解除)、null = 読めない・まだ */
const signal = ref<boolean | null>(null);
let lastRead = -Infinity;
async function readSignal(): Promise<void> {
  if (DEV_BUILD || typeof fetch !== "function") return;
  if (Date.now() - lastRead < 60_000) return;
  lastRead = Date.now();
  try {
    const r = await fetch(`${SIGNAL_URL}/maint.txt`, { cache: "no-store" });
    if (!r.ok) return;
    const head = (await r.text()).split(/\r?\n/)[0]?.trim() ?? "";
    signal.value = /^メンテ\s*1$/.test(head) ? true : /^メンテ\s*0$/.test(head) ? false : null;
  } catch { /* 読めない時は時刻の門 */ }
}
if (typeof document !== "undefined" && !DEV_BUILD) {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { lastRead = -Infinity; void readSignal(); } });
}

/** 今デイリーをメンテナンス中にするか (秒ごとに呼ばれる。合図の読み直しは 1 分おき) */
export function dailyMaint(): boolean {
  if (releasedName("dailyTwo")) return false;
  if (URL_ON) return true;
  if (DEV_BUILD) return false;
  void readSignal();
  if (signal.value !== null) return signal.value;
  return Date.now() >= FROM;
}
