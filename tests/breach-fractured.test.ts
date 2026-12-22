// E-70a の 1.0 の行: ブリーチのエッセンスは固定 (フラクチャー) がもうある品にも打てる。固定が 2 つになり、取り除く MOD に固定は入らない。
// 逆 (ブリーチの後にフラクチャーのオーブ) は E-40 の 1 つまでで打てない。オーナー 12-22「フラクチャーMODとしてつけるって話だからフラクチャーの後も別につけれるよ」
import { expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { allMods } from "../src/services/craft-stage/stage-core";
import { isQualityCapMod } from "../src/services/craft-stage/apply-essence";
import { mulberry32 } from "../src/services/htc/rng";
import type { StageItem } from "../src/services/craft-stage/types";

const data = loadPatch();
const fracturedRare = (seed: number): StageItem => {
  let it0 = applyCurrency(data, freshItem(data, "Gold Ring", 82), "transmute", mulberry32(seed)).item;
  for (const k of ["regal", "exalt", "exalt", "exalt"]) it0 = applyCurrency(data, it0, k, mulberry32(seed + 1)).item;
  const f = applyCurrency(data, it0, "fracture", mulberry32(seed + 2));
  expect(f.applied, f.reason).toBe(true);
  return f.item;
};

it("固定のある品にブリーチのエッセンスが打て、固定が 2 つになる (前の固定は消えない)", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const it0 = fracturedRare(seed * 10);
    const before = allMods(it0).find((m) => m.fractured)!;
    const r = applyCurrency(data, it0, "essence:breach", mulberry32(seed));
    expect(r.applied, r.reason).toBe(true);
    const fr = allMods(r.item).filter((m) => m.fractured);
    expect(fr.length).toBe(2);
    expect(fr.some((m) => m.modId === before.modId)).toBe(true);
    expect(fr.some((m) => isQualityCapMod(data, m.modId))).toBe(true);
  }
});

it("ブリーチの後にフラクチャーのオーブは打てない (E-40)", () => {
  const r = applyCurrency(data, fracturedRare(5), "essence:breach", mulberry32(1));
  expect(applyCurrency(data, r.item, "fracture", mulberry32(2)).applied).toBe(false);
});
