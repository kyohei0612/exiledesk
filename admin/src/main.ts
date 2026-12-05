import { createApp } from "vue";
import App from "./App.vue";
import { isFake } from "./api/client";
import "./style.css";

// 作り物の時だけ、写しを撮る見本の場面 (?demo=) を開く前に決める
if (isFake) (await import("./fake/demo")).runDemo();

createApp(App).mount("#app");
