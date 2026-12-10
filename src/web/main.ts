// Web 版の入口 (2026-10-07)。アプリ版の App.vue は使わず、クラフトステージだけを載せる殻 (WebApp.vue) を出す
import { createApp, watchEffect } from "vue";
import "../style.css";
import WebApp from "./WebApp.vue";
import { startTracking } from "./track";
import { startStageSession } from "../state/stage-session"; // 記事などから戻った時に前のクラフト画面で (2026-10-22)
import { startLogSender } from "../services/telemetry/log-sender";
import { startPwa, startStaleReload } from "./pwa";
import { applyNoLogParam, noLog } from "../utils/no-log";
import { initRecParts } from "../utils/rec-mode";
import { setMarketLoader } from "../state/market-store";
import { markFlags } from "./release-flags";
import { startNoContextMenu } from "../utils/no-context-menu";
// 入っているスイッチを <html> に印 (CSS だけの直しの出し分け。描く前に)
markFlags();
import { loadBoot } from "./boot";
import { page, pageTitle, startPages } from "./page";
import { startLookMark } from "./look-mark";
import { startForceUpdate } from "./force-update";
import { startMaint } from "./maint";
import { startDevLog } from "./dev-log";
import type { CurrencyItem, League } from "../api/poe2scout";

// この端末は記録しない (?nolog=1 / 0 で切り替え、no-log.ts)。印を読んでから記録を始める
applyNoLogParam();
// 録画モード (?rec=1) の部分ごとの見せる / 隠す (POE2Tube 要望 ㊸)
initRecParts();
// 版が替わった後に開いたままのタブが古い塊を読んで壊れたら、1 回だけ読み直す (pwa.ts。開発中は塊の名前が変わらないので要らない)
if (!import.meta.env.DEV) startStaleReload();
// 操作の印 (段階・滞在・エラー) を始めてから画面を出す (cookie なし)
startTracking();
startStageSession();
// 開発版だけ: 触った物を 1 行ずつ手元のファイルへ (dev-log.ts、U-33)。画面の押下より先に聞く
if (import.meta.env.DEV) startDevLog(() => page.value);
// 相場はサーバーが 1 時間おきに取った物を /boot.json で受け取る (ブラウザから poe2scout を引かない。boot.ts)
setMarketLoader(async () => {
  const b = await loadBoot();
  return b?.market?.items?.length ? { leagues: b.market.leagues as League[], items: b.market.items as CurrencyItem[] } : null;
});
// ブラウザの右クリックのメニューを出さない (文字を打つ欄は残す、U-38)
startNoContextMenu();
createApp(WebApp).mount("#app");
// タブの題は言語に合わせる (web.html の題は日本語の既定。2026-10-10 英語の巡回で見つかった)
// ページ (使い方・コツ・コース) ごとに題を変える (web/page.ts)
watchEffect(() => { document.title = pageTitle.value; });
startPages();
startLookMark(); // 一新 B の印を画面ごとに (U-49、スイッチ forgeLook)
startForceUpdate(); // 強制更新の合図を押した時に読む (U-35、スイッチ forceUpdate)
startMaint(); // 止めるスイッチ (Y-116) を開いた時・画面に戻った時に読む。押した時は上の押しの見張りから
// 分析用の記録 (開発中は送らない)
if (!import.meta.env.DEV) startLogSender("web");
// ホーム画面に追加 (PWA) とオフライン (public/sw.js)。開発中は登録しない (2026-10-17)
if (!import.meta.env.DEV) startPwa();
// 開発版だけ: 画面の幅からはみ出した物に赤い枠 (utils/overflow-guard.ts、2026-10-13)
if (import.meta.env.DEV) void import("../utils/overflow-guard").then((m) => m.startOverflowGuard());
// Web Analytics (訪問数)。記録しない端末と開発中は読み込まない (前は web.html に直に書いていて、オーナーの PC の訪問も数えていた)
if (!import.meta.env.DEV && !noLog()) {
  const s = document.createElement("script");
  s.defer = true;
  s.src = "https://static.cloudflareinsights.com/beacon.min.js";
  s.dataset.cfBeacon = JSON.stringify({ token: "72192ac351aa4259ad607ec32e069cfb" });
  document.head.appendChild(s);
}
