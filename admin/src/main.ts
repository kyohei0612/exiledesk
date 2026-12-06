import { createApp } from "vue";
import App from "./App.vue";
import { isFake } from "./api/client";
import "./style.css";

// 作り物の時だけ、写しを撮る見本の場面 (?demo=) を開く前に決める
if (isFake) (await import("./fake/demo")).runDemo();
// 開いている間の合図 (アイコンで立てたサーバーは、窓を閉じて 3 分合図が来なければ止まる。server.mjs --idle、G-60)
else setInterval(() => void fetch("/api/ping", { cache: "no-store" }).catch(() => {}), 30_000);

createApp(App).mount("#app");
