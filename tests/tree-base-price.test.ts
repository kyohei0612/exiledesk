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

// run D18: 取引所で探すのアイテムレベルの下限 (オーナー 12-22「下限を入れる」)。白・＋ = 木で狙う MOD の一番高い段、✦ = ✦ の段、狙いが無ければ下限なし、木の Lv まで
import { loadPatch } from "./helpers/patch";
import { newTree } from "../src/services/simulator/tree/tree-model";
import { searchIlvlMin } from "../src/views/simulator/tree/tree-search-ilvl";

describe("run D18 取引所で探すのアイテムレベルの下限", () => {
  const d = loadPatch();
  const LIFE = "Rings/IncreasedLife", RAR = "Rings/ItemFoundRarityIncrease";
  const lvOf = (id: string, tier: number): number => { const m = d.mods.get(id)!; return m.tiers[m.tiers.length - tier]!.ilvl; };
  const ring = (lv = 82) => newTree("Gold Ring", lv);
  it("白: 狙いが無ければ下限なし、狙いがあれば一番高い段を付けられる Lv", () => {
    expect(searchIlvlMin(d, ring(), "white")).toBe(1);
    const doc = { ...ring(), memoAims: [{ modId: LIFE, tier: 5 }, { modId: RAR, tier: 1 }] };
    expect(searchIlvlMin(d, doc, "white")).toBe(Math.max(lvOf(LIFE, 5), lvOf(RAR, 1)));
  });
  it("＋: ＋ の狙いも数える", () => {
    const r0 = ring();
    const doc = { ...r0, start: { ...r0.start!, rarity: "magic" as const, mods: [{ modId: LIFE, tier: 1 }] } };
    expect(searchIlvlMin(d, doc, "plus")).toBe(lvOf(LIFE, 1));
  });
  it("✦: ✦ の MOD の段だけ (ほかの狙いは数えない)、木の Lv より上にしない", () => {
    const doc = { ...ring(), memoAims: [{ modId: LIFE, tier: 5, fractured: true as const }, { modId: RAR, tier: 1 }] };
    expect(searchIlvlMin(d, doc, "fractured")).toBe(lvOf(LIFE, 5));
    expect(searchIlvlMin(d, { ...ring(20), memoAims: [{ modId: LIFE, tier: 1 }] }, "white")).toBe(20);
  });
});

// run D14b・D14c: 100 人回しのサイトの不具合の止まりだけ解析の記録 tree_stop を 1 件 (オーナー 12-27「たてて」)。未設定は送らない、同じ木の同じ止まりは 1 回、名前・木の全体は入れない
import { vi } from "vitest";
import { STOP } from "../src/services/simulator/tree/tree-run";
import { noteStopRun } from "../src/views/simulator/tree/tree-stop-log";
import { routeKeyOf } from "../src/views/simulator/tree/use-tree-check";
const sentLogs = vi.hoisted(() => [] as { kind: string; rec: Record<string, unknown> }[]);
vi.mock("../src/utils/log-record", () => ({ logRecord: (kind: string, rec: Record<string, unknown>) => void sentLogs.push({ kind, rec }) }));

describe("run D14b 不具合の止まりの記録 tree_stop (中身は run D14c)", () => {
  const mem = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) });
  const tree = () => { const t = newTree("Quickslip Shoes", 82); t.boxes.start!.hand = { currency: "chaos_perfect", omens: ["OmenofWhittling"], catalyst: null, quality: 0 }; return t; };
  const ran = (why: Partial<TreeRunResult["stuckWhy"][string]>, n = 7): TreeRunResult =>
    ({ n: 100, stuck: n, stuckAt: { start: n }, stuckWhy: { start: { reason: "r", item: {}, backs: [], ...why } } }) as unknown as TreeRunResult;
  it("未設定 (open) の止まりは送らない", () => {
    noteStopRun(tree(), ran({ short: STOP.open(), open: true, noBox: true }, 100));
    expect(sentLogs).toHaveLength(0);
  });
  // run D14c: 中身は人数・種類・段と手・短い訳・ベース・木の短い鍵だけ (名前・木の全体は入れない)
  it("不具合の止まりは 1 件、中身は人数・種類・段と手・短い訳・ベース・木の短い鍵だけ", () => {
    const t = tree();
    noteStopRun(t, ran({ short: STOP.shape("プレの外れ 0 (見本 1)"), bug: true, noBox: true, from: "start", to: "b9", diff: ["x"] }));
    expect(sentLogs).toHaveLength(1);
    const { kind, rec } = sentLogs[0]!;
    expect(kind).toBe("tree_stop");
    expect(Object.keys(rec).sort()).toEqual(["base", "bug", "cards", "n", "stuck", "t", "v"]);
    expect(rec).toMatchObject({ n: 100, stuck: 7, bug: 7, base: "Quickslip Shoes", cards: [{ kind: "shape", step: 1, hand: "chaos_perfect", omens: ["OmenofWhittling"], n: 7 }] });
    expect(JSON.stringify(rec)).not.toContain(routeKeyOf(t));
  });
  it("同じ木の同じ止まりの 2 回目は送らない", () => {
    noteStopRun(tree(), ran({ short: STOP.shape("プレの外れ 0 (見本 1)"), bug: true, noBox: true, from: "start", to: "b9", diff: ["x"] }, 3));
    expect(sentLogs).toHaveLength(1);
  });
});
