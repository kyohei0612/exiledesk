/**
 * daily-maint.ts — デイリーのメンテナンス中 (D-104、オーナー 11-26「デイリーボタン押したらメンテナンス中ってのでポップ出すのをしたら？」「18:00目安みたいな感じでよく見るメンテナンスUI作って」)。
 * 本番の作りで 2026-11-26 16:00 (日本時間) から、デイリーのページ (タブ・URL の直開き・ほかの入口のどれでも) が開いたらすぐ閉じて窓 (DailyMaint.vue) を出す (DailyPage.vue の頭)。
 * 終わり = スイッチ dailyTwo (初心者とハードの 2 コース) が本番 (RELEASED) に入ったら出さない。開発版は時刻で出さず、URL の ?maint の時だけ出す (絵を撮る用)。
 */
import { createApp, ref } from "vue";
import { DEV_BUILD, flag, type Flag } from "../../web/release-flags";

/** 名前の文字で本番 (RELEASED) を見る。本番の作りでは flag = RELEASED に入っているか (dailyTwo はまだ表に無いので文字で渡す) */
const releasedName = (n: string): boolean => !DEV_BUILD && flag(n as Flag);

/** 2026-11-26 16:00 JST = 07:00 UTC */
const FROM = Date.UTC(2026, 10, 26, 7, 0, 0);
const URL_ON = DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("maint");

/** 今デイリーをメンテナンス中にするか */
export function dailyMaint(): boolean {
  if (releasedName("dailyTwo")) return false;
  if (URL_ON) return true;
  return !DEV_BUILD && Date.now() >= FROM;
}

/** 窓を開いているか */
export const maintOpen = ref(false);

/** 窓を出す。WebApp.vue は持ち場の外なので、窓は初めて出す時に body の下へ小さな app で 1 回だけ置く */
let mounted = false;
export function openMaint(): void {
  maintOpen.value = true;
  if (mounted || typeof document === "undefined") return;
  mounted = true;
  void import("./DailyMaint.vue").then((m) => {
    const el = document.createElement("div");
    el.setAttribute("data-daily-maint-root", "");
    document.body.appendChild(el);
    createApp(m.default).mount(el);
  });
}
