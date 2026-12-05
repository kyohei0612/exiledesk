/**
 * 作り物の時だけの見本の場面 (写しを撮る用): ?fake&demo=<feedback|confirm|box|posts|log|daily>
 * confirm = 要望の 1 件目に返事を置く確かめの窓を開いた所
 */
import { app, type Section } from "../stores/app";
import { ask, lines } from "../stores/confirm";

export function runDemo() {
  const d = new URLSearchParams(location.search).get("demo");
  if (!d) return;
  if (["feedback", "box", "posts", "log", "daily"].includes(d)) app.section = d as Section;
  if (d === "confirm") {
    setTimeout(() => {
      void ask({
        title: "この返事を置きますか",
        where: ["要望 a1b2c3d4 への返事 (本番の KV fbr:a1b2c3d4)", "この人が次に開いた時に 1 回出す印を付ける"],
        diff: [
          { sign: "-", text: "(返事なし)" },
          ...lines("+", "日: ", "強制ポップの後は 6 個になる事がゲームでもあります (今の動きのままです)。"),
          ...lines("+", "英: ", "Six mods after a forced pop can also happen in the game (no change)."),
          { sign: "+", text: "版: v0.1.878" },
        ],
      });
    }, 400);
  }
}
