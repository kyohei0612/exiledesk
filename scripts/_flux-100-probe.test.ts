// 1.0 のフラックスの木の分け方 (sim-rules-hand E6a) の手での確かめ (シミュ部長 12-09)。自動テストではない (tests/ に入れない)。
// 回し方: node node_modules/vitest/vitest.mjs run -c scripts/_flux-100-probe.config.ts
import { expect, it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { applyCurrency, startFrom } from "../src/services/craft-stage/engine";
import { fluxFromsOf, fluxJunk, fluxOuts } from "../src/services/simulator/tree/tree-flux";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const ring = (mods: string[]) => startFrom(data, "Gold Ring", 82, { rarity: "rare", mods: mods.map((mod) => ({ mod })) } as never, 1);
const doc = { base: "Gold Ring", itemLevel: 82, boxes: {}, seq: 0, memoAims: [{ modId: "Rings/FireResistance", tier: 1 }] } as unknown as TreeDoc;

it("火 (狙い) + 冷気 (外れ) に雷撃のフラックス: 変わりうるのは 2 つ、外れの箱あり、実物の分け方もエンジンの結果どおり", () => {
  const it0 = ring(["Rings/FireResistance", "Rings/ColdResistance", "Rings/Intelligence"]);
  const froms = fluxFromsOf(data, it0, "flux_lightning").map((m) => m.modId).sort();
  console.log("変わりうる元", froms);
  expect(froms).toEqual(["Rings/ColdResistance", "Rings/FireResistance"]);
  expect(fluxOuts(data, doc, [], [it0], "flux_lightning").map((o) => o.out)).toEqual(["any", "junk"]);
  let junk = 0, any = 0;
  for (let j = 0; j < 200; j++) {
    const v = (j + 0.5) / 200;
    const r = applyCurrency(data, it0, "flux_lightning", () => v);
    const was = r.converted!.mods[0]!.from.modId;
    const isJunk = fluxJunk(data, doc, [], it0, r.item, "flux_lightning");
    expect(isJunk).toBe(was === "Rings/ColdResistance");
    if (isJunk) junk++; else any++;
  }
  console.log("外れ", junk, "打った後", any);
});
it("狙いの耐性だけの品: 打った後の 1 箱だけ (今までどおり)", () => {
  const it0 = ring(["Rings/FireResistance", "Rings/Intelligence"]);
  expect(fluxOuts(data, doc, [], [it0], "flux_lightning").map((o) => o.out)).toEqual(["any"]);
});
it("外れの耐性だけの品: 打った後の 1 箱だけ (外れの箱を作らない)", () => {
  const it0 = ring(["Rings/ColdResistance", "Rings/Intelligence"]);
  expect(fluxOuts(data, doc, [], [it0], "flux_lightning").map((o) => o.out)).toEqual(["any"]);
});
it("変える先の属性の耐性が付いていると打てない (エンジンの決まりのまま)", () => {
  const it0 = ring(["Rings/FireResistance", "Rings/LightningResistance"]);
  expect(applyCurrency(data, it0, "flux_lightning", () => 0.5).applied).toBe(false);
  expect(fluxFromsOf(data, it0, "flux_lightning")).toEqual([]);
});
