/**
 * _tree-pre10-probe — 1.0 より前のレシピの見分けと初めからの木の見張り (recipe C12〜C16、スイッチ pre10View。オーナー 12-14「1.0以前のレシピは見るだけでいい」)。
 * - recipe C15: 控えの組み方の版が 1.0〜1.0.5 の本番の 4 つでなく、1.0 の印 g も無い控え = 1.0 より前
 * - recipe C16: 控えの無い保存は、そのレシピの保存そのものを開いた時だけ、更新の時刻が 1.0 の出しより前なら印 pre10
 * - recipe C12・recipe C13: 印の木は古いレシピ (見るだけ) で、触る口 (renewOld) は案内を出して止まる
 * - recipe C14: 「新しい版で組み直す」= 同じ品と狙いのまま、スタートの箱だけの木 (印・控えは持ち越さない)
 * 回し方: pnpm -s exec vitest run -c scripts/_tree-pre10-probe.config.ts
 */
import { expect, it } from "vitest";
import { isOldRecipe, isPre10, isPre10Built, type TreeBuilt } from "../src/services/simulator/tree/tree-built";
import { newTree } from "../src/services/simulator/tree/tree-model-start";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";
import type { TreeRecipe } from "../src/state/simulator/tree-recipes";
import { freshOf, pre10Ask, pre10Mark, stopPre10 } from "../src/views/simulator/tree/tree-pre10";

const built = (v: string, g?: 1): TreeBuilt => ({ v, rec: "", doc: newTree("Gold Ring", 82), ...(g ? { g } : {}) });
const recOf = (tree: TreeDoc, at: string): TreeRecipe => ({ id: "x", name: "x", savedAt: Date.parse(at), updatedAt: Date.parse(at), v: 1, tree });

it("recipe C15 控えの版と 1.0 の印で見分ける", () => {
  expect(isPre10Built(built("d0c17bca6df8790f"))).toBe(true); // 0.1.905
  expect(isPre10Built(built("678a9e9d6dd5c4ff"))).toBe(false); // 1.0.0
  expect(isPre10Built(built("48bc59bf6600bf1f|x"))).toBe(false); // 1.0.5
  expect(isPre10Built(built("d0c17bca6df8790f", 1))).toBe(false);
});

it("recipe C16 控えの無い保存は時刻で (保存そのものを開いた時だけ)", () => {
  const t = newTree("Gold Ring", 82);
  expect(pre10Mark(newTree("Gold Ring", 82), recOf(t, "2026-12-10T12:00:00+09:00"), t).pre10).toBe(1);
  expect(pre10Mark(newTree("Gold Ring", 82), recOf(t, "2026-12-13T12:00:00+09:00"), t).pre10).toBeUndefined();
  expect(pre10Mark(newTree("Gold Ring", 82), recOf(newTree("Gold Ring", 82), "2026-12-10T12:00:00+09:00"), t).pre10).toBeUndefined();
  expect(pre10Mark(newTree("Gold Ring", 82), recOf({ ...t, built: built("d0c17bca6df8790f") }, "2026-12-10T12:00:00+09:00"), { ...t, built: built("d0c17bca6df8790f") }).pre10).toBeUndefined();
});

it("recipe C12・recipe C13 印の木は見るだけ、触ると案内", () => {
  const d = { ...newTree("Gold Ring", 82), pre10: 1 as const };
  expect(isOldRecipe(d) && isPre10(d)).toBe(true);
  pre10Ask.value = false;
  expect(stopPre10(d)).toBe(true);
  expect(pre10Ask.value).toBe(true);
  expect(stopPre10(newTree("Gold Ring", 82))).toBe(false);
});

it("recipe C14 同じ品と狙いのまま初めから", () => {
  const d0 = newTree("Gold Ring", 82);
  d0.boxes.b1 = JSON.parse(JSON.stringify(d0.boxes.start)) as TreeDoc["boxes"][string];
  const d = freshOf({ ...d0, pre10: 1, oldBuilt: built("d0c17bca6df8790f") });
  expect(Object.keys(d.boxes)).toEqual(["start"]);
  expect(d.base).toBe("Gold Ring");
  expect(d.pre10).toBeUndefined();
  expect(d.oldBuilt).toBeUndefined();
});
