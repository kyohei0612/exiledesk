/**
 * 作り物の時だけの見本の場面 (写しを撮る用): ?fake&demo=<confirm|box|post|wide|log|daily|list>
 *   confirm = 要望の 1 件目に型文を入れて確かめの窓を開いた所 / wide = 出した後の直しの記事 (真ん中を広げる)
 */
import { watch } from "vue";
import { goDaily, goList, goLog, loaded, open, Q } from "../stores/console";
import { res } from "../stores/app";

export function runDemo() {
  const d = new URLSearchParams(location.search).get("demo");
  if (!d) return;
  const stop = watch(loaded, (ok) => {
    if (!ok) return;
    setTimeout(() => stop(), 0);
    if (d === "box") { const x = Q.value.find((y) => y.k === "box"); if (x) void open(x, false); }
    if (d === "post") { const x = Q.value.find((y) => y.k === "post" && !(res.posts.data.value ?? []).find((p) => p.id === y.id)?.re_pending); if (x) void open(x, false); }
    if (d === "wide") { const x = Q.value.find((y) => y.k === "post" && (res.posts.data.value ?? []).find((p) => p.id === y.id)?.re_pending); if (x) void open(x, false); }
    if (d === "log") void goLog();
    if (d === "daily") void goDaily();
    if (d === "list") void goList("req");
    if (d === "confirm") {
      setTimeout(() => {
        (document.querySelector<HTMLButtonElement>(".chip"))?.click();
        setTimeout(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true })), 120);
      }, 1700);
    }
  }, { immediate: true });
}
