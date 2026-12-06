/**
 * tree-hand-find.ts — ツリー内の検索 = 手の札のカレンシーで探す (sim-rules-view B11、スイッチ handFind)。
 * オーナー 12-06 夜「ツリー内検索は手の札のみ検索できるように。手の札で使ったカレンシーのみ表示でクリックでライトアップさせて、
 * その手の札にかかわる上下1箱もライトアップ」。選べるのはその木の手の札で使っているカレンシーだけ。
 * 押したカレンシーの手の札と、その手を打つ前の箱 (札の上) と打った後の箱 (札の下の結果の箱) を光らせる。光らせは木の面 (TreeCanvas) の照らし spotCss
 */
import { ref } from "vue";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";

/** 今光らせているカレンシーの鍵 (null = 光らせない) */
export const handFind = ref<string | null>(null);

/** その木の手の札で使っているカレンシーと札の数 (多い順、同じ数は木の上の方に先に出る物から) */
export function handFindList(d: TreeDoc): { key: string; n: number }[] {
  const m = new Map<string, number>();
  for (const b of Object.values(d.boxes)) if (b.hand && !b.back) m.set(b.hand.currency, (m.get(b.hand.currency) ?? 0) + 1);
  return [...m].map(([key, n]) => ({ key, n })).sort((a, z) => z.n - a.n);
}

/** 光らせる箱 (打つ前・打った後) と手の札 (札の元の箱の id)。drawn = 今描いている箱だけ */
export function handFindLit(d: TreeDoc, key: string, drawn: (id: string) => boolean): { boxes: string[]; chips: string[] } {
  const boxes = new Set<string>(), chips: string[] = [];
  for (const b of Object.values(d.boxes)) {
    if (!b.hand || b.back || b.hand.currency !== key || !drawn(b.id)) continue;
    chips.push(b.id); boxes.add(b.id);
    for (const o of b.outs) if (d.boxes[o] && drawn(o)) boxes.add(o);
  }
  return { boxes: [...boxes], chips };
}
