import { createApp } from "vue";
import App from "./App.vue";
import { isFake } from "./api/client";
import { pingServer } from "./stores/app";
import "./style.css";

// 作り物の時だけ、写しを撮る見本の場面 (?demo=) を開く前に決める
if (isFake) (await import("./fake/demo")).runDemo();
// 開いている間の合図 (アイコンで立てたサーバーは、窓を閉じて 3 分合図が来なければ止まる。server.mjs --idle、G-60)。
// 答えでサーバーが古い・立て直されたを見る (stores/app.ts の server)
// 裏に隠れた窓は Chrome が時計を遅らせるので、前に出た時にも 1 回すぐ見る
else {
  void pingServer();
  setInterval(() => void pingServer(), 30_000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void pingServer(); });
}

createApp(App).mount("#app");
