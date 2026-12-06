/**
 * 作り物の時だけの見本の場面 (写しを撮る用): ?fake&demo=<req|box|topic|plan|post|wide|log|daily|switch|ann|confirm>
 *   入口から始めず、そのページを開いた所。confirm = 要望の 1 件目に型文を入れて確かめの窓を開いた所 / wide = 出した後の直しの記事 / ann = スイッチ・アナウンスのタブで全体アナウンスに日本語を入れて「英語を作る」を押した所 (Y-118)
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
    if (d === "ann") {
      void goPage("switch");
      setTimeout(() => {
        const t = document.querySelector<HTMLTextAreaElement>(".anngrid textarea");
        if (t) { t.value = "18:00 から 30 分ほどメンテナンスをします。\nその間、デイリーと削減のお告げは止めます。"; t.dispatchEvent(new Event("input", { bubbles: true })); }
        setTimeout(() => [...document.querySelectorAll<HTMLButtonElement>(".ann .acts button")].find((b) => b.textContent?.includes("英語を作"))?.click(), 120);
        setTimeout(() => { const p = document.querySelector(".swp"); if (p) p.scrollTop = p.scrollHeight; }, 2400); // 英語が入った後、欄の下まで送る
      }, 1700);
    }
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
