/**
 * 作り物の時だけの見本の場面 (写しを撮る用): ?fake&demo=<req|box|topic|plan|post|wide|log|daily|switch|confirm>
 *   入口から始めず、そのページを開いた所。confirm = 要望の 1 件目に型文を入れて確かめの窓を開いた所 / wide = 出した後の直しの記事
 */
import { watch } from "vue";
import { goDaily, goPage, goTopic, loaded, open, qPost } from "../stores/console";

export function runDemo() {
  const d = new URLSearchParams(location.search).get("demo");
  if (!d) return;
  const stop = watch(loaded, (ok) => {
    if (!ok) return;
    setTimeout(() => stop(), 0);
    if (d === "req" || d === "box" || d === "plan" || d === "post" || d === "log" || d === "switch") void goPage(d);
    if (d === "topic") void goTopic();
    if (d === "daily") void goDaily();
    if (d === "wide") { const x = qPost.value.find((p) => p.re_pending); if (x) void open({ k: "post", id: x.id }); }
    if (d === "confirm") {
      void goPage("req");
      setTimeout(() => {
        (document.querySelector<HTMLButtonElement>(".cin .chip"))?.click();
        setTimeout(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true })), 120);
      }, 1700);
    }
  }, { immediate: true });
}
