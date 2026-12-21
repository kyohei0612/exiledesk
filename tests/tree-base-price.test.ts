// シミュのベースの値段の欄 (sim-rules-run D17b・D17c、オーナー 12-22「シミュのモッド一覧のっとこにベース値段デフォは０でいれて任意でかえれるように」)
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withStartCost } from "../src/services/simulator/tree/tree-run-cost";
import type { TreeRunResult } from "../src/services/simulator/tree/tree-run";

const src = (f: string): string => readFileSync(path.join(__dirname, "../src/views/simulator/tree", f), "utf8");

describe("run D17b ② 完成の MOD のベースの値段の欄", () => {
  it("② の欄と結果のまとめの欄は同じ 1 つの値 (startPrice を見せ、setStartPrice で入れる)", () => {
    const goal = src("TreeGoalBasePrice.vue");
    expect(goal).toMatch(/const priceIn = computed\(\(\) => t\.startPrice\(\)\)/);
    expect(goal).toMatch(/@update:model-value="t\.setStartPrice"/);
    expect(src("TreeRunReport.vue")).toMatch(/const priceIn = computed\(\(\) => t\.startPrice\(\)\)/);
    expect(src("TreeGoalPage.vue")).toMatch(/<TreeGoalBasePrice \/>/);
  });
  it("回した後に替えても回し直さずに足す (作り直しの回数ぶんも)", () => {
    const r = { startCost: 0, finished: 2, n: 2, boxes: {}, persons: [{ cost: 10, done: true, restarts: 0, redo: 0 }, { cost: 20, done: true, restarts: 1, redo: 1 }] } as unknown as TreeRunResult;
    const x = withStartCost(r, 5);
    expect(x.persons!.map((p) => p.cost)).toEqual([15, 35]);
    expect(x.perItem).toBe(25);
  });
});

// run D17c: 0 の間の 1 行・スタートの箱の 0 神・比べの鍵
describe("run D17c 値段が 0 の時", () => {
  it("欄の下に 1 行、スタートの箱は 0 神を出さない、手入力の値段は始め方の比べの鍵に入れない", () => {
    expect(src("TreeGoalBasePrice.vue")).toMatch(/v-if="priceIn <= 0" data-tree-goal-base-price-zero/);
    expect(src("TreeBox.vue")).toMatch(/if \(cost == null \|\| cost <= 0\) return name;/);
    expect(src("use-tree-cost.ts")).toMatch(/s: \{ \.\.\.startOf\(doc\.value\), price: undefined \}/);
  });
});
