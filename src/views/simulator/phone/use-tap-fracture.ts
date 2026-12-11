/**
 * use-tap-fracture.ts — スマホの形 (1280 未満。木を組む画面の中の窓は PC の形 = 右クリック、U-53g の usePhoneShape) では、② 完成の MOD のカードの MOD を押すとフラクチャー (✦) を付け外す (PC の右クリックの代わり)
 * (10-26 夜オーナー「スマホ版はフラクチャーのホットキー (右クリック) が無いから、MOD を押したらフラクチャーさせよう」
 * 「PC からもそういう挙動にできるようにしてくれ。スマホ仕様になったらクリックでフラクチャー」= 指の端末かどうかでなく画面の幅で決める)。
 * 印は 1 つだけ (押した MOD だけに付け、ほかは外す。10-26 夜オーナー「PC もスマホも 1 つだけ」)。もう一度押すと外す。始め方 (済みから / 白から) はツリーへ行く時の窓 (TreeStartAsk) で決める。
 * 1 回の編集 (1 つ戻すで戻せる)
 */
import { computed } from "vue";
import { usePhoneShape } from "../../../utils/phone-shape";
import { tr } from "../../../i18n/lang";
import type { StageMod } from "../../../services/craft-stage/engine";
import { useTree } from "../tree/use-tree";
import { useEleFold } from "../tree/use-ele-fold";
import { sameModId } from "../../../services/craft-stage/engine";

export function useTapFracture() {
  const t = useTree();
  const ef = useEleFold();
  const phone = usePhoneShape();
  /** 押すとフラクチャーになる形 = スマホの形ならいつでも (PC の右クリックと同じ。始め方はツリーへ行く時の窓で決める、10-26 夜オーナー) */
  const on = computed(() => phone.value);
  const marked = computed(() => t.goals.value.find((a) => a.fractured) ?? null);
  /** カードの上の案内の 1 行 */
  const note = computed(() => {
    const m = marked.value;
    return m
      ? tr(`✦ ${t.aimShort(m)} をフラクチャーにしました (もう一度押すと外す)`, `✦ ${t.aimShort(m)} is fractured (tap it again to unmark)`)
      : tr("MOD を押すとフラクチャー (✦) にできます", "Tap a mod to make it fractured (✦)");
  });
  /** カードの MOD を押した (狙いでない MOD・冒涜の MOD は付けない。付いている印を外すのはよい) */
  function tap(modId: string, m?: StageMod): void {
    const g = t.goals.value.find((a) => sameModId(a.modId, modId));
    if (!g || (m?.desecrated && !g.fractured)) return;
    // 「いずれか」の行は「いずれか」の 1 本そのものに ✦ (PC の TreeGoalPage の onCardFracture と同じ、11-23 オーナー)
    if (g.anyEle) { ef.toggleFracture(g.tier); return; }
    // 付け外しは PC の右クリックと同じ use-tree の toggleFracture (印は 1 つだけ・始めの形も直す。前はここに写しがあった、B6)
    t.toggleFracture(g.modId, g.tier);
  }
  return { on, note, tap };
}
