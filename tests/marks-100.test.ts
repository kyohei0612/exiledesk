/**
 * 1.0 のフォージマーク・ブラッドマーク (E-43、apply-mark.ts、ジン部長 12-09)。
 * 付く MOD (pool) は poe2db 待ちで本物の表は空 (= markKeys は空、棚に出ない) なので、表の 2 品に pool を入れたふりで、選んだ MOD を固定の印の MOD に置き換えるかを見る
 */
import { describe, expect, it, vi } from "vitest";
import { pinPatch100 } from "./helpers/patch100";
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { placeStartMods } from "../src/services/craft-stage/start-place";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { markBlock, markKeys } from "../src/services/craft-stage/apply-mark";
import { mulberry32 } from "../src/services/htc/rng";
import type { StageItem } from "../src/services/craft-stage/types";

vi.mock("../src/services/craft-stage/marks-100.json", async (orig) => {
  const real = (await orig()) as { default: { marks: Record<string, Record<string, unknown>> } };
  const pool = [{ modId: "Spears/LocalIncreasedAttackSpeed", w: 1 }];
  const marks = { ...real.default.marks, "Crimson Iron": { ...real.default.marks["Crimson Iron"], pool }, "Bloodvial of Komaki": { ...real.default.marks["Bloodvial of Komaki"], pool } };
  return { default: { ...real.default, marks } };
});

const data = loadPatch();
/** レアの槍: プレ 2 (物理 %・冷気) + サフィ 1 (攻撃速度) */
const spear = (lvl: number): StageItem => ({
  ...placeStartMods(data, freshItem(data, "Hunting Spear", lvl), [
    { mod: "Spears/LocalPhysicalDamagePercent", tierIndex: 0 },
    { mod: "Spears/LocalColdDamage", tierIndex: 0 },
    { mod: "Spears/LocalIncreasedAttackSpeed", tierIndex: 0 },
  ], mulberry32(1)),
  rarity: "rare",
});
const A = (item: StageItem, key: string, remove?: string) => applyCurrency(data, item, key, mulberry32(3), [], remove ? { remove } : {});

describe("切った時 (0.4)", () => {
  pinPatch100(false);
  it("手が無い (棚にも出ない)", () => {
    expect(markKeys()).toEqual([]);
    expect(A(spear(60), "mark:Crimson Iron", "LocalPhysicalDamagePercent").applied).toBe(false);
  });
});

describe("入れた時 (1.0)", () => {
  pinPatch100(true);
  it("棚には付く MOD の分かる物だけ", () => {
    expect(markKeys().sort()).toEqual(["mark:Bloodvial of Komaki", "mark:Crimson Iron"]);
  });
  it("フォージマーク: 選んだ MOD が消え、印の MOD が固定で付く", () => {
    const r = A(spear(60), "mark:Crimson Iron", "LocalIncreasedAttackSpeed");
    expect(r.applied).toBe(true);
    expect(r.removed.map((m) => m.modId)).toEqual(["Spears/LocalIncreasedAttackSpeed"]);
    expect(r.added[0]).toMatchObject({ modId: "Spears/LocalIncreasedAttackSpeed", fractured: true });
  });
  it("選ばないと打てない・アイテムレベル 65 の品には打てない・レアでないと打てない", () => {
    expect(A(spear(60), "mark:Crimson Iron").applied).toBe(false);
    expect(markBlock(spear(65), "mark:Crimson Iron")).toMatch(/64/);
    expect(markBlock({ ...spear(60), rarity: "magic" }, "mark:Crimson Iron")).not.toBeNull();
  });
  it("ブラッドマーク: サフィックスだけ選べる・付く段は MOD レベル 65 以上", () => {
    expect(A(spear(82), "mark:Bloodvial of Komaki", "LocalPhysicalDamagePercent").applied).toBe(false);
    const r = A(spear(82), "mark:Bloodvial of Komaki", "LocalIncreasedAttackSpeed");
    expect(r.applied).toBe(true);
    const tier = data.mods.get(r.added[0]!.modId)!.tiers[r.added[0]!.tierIndex]!;
    expect(tier.ilvl).toBeGreaterThanOrEqual(65);
  });
  it("部位が違えば打てない (防具・ベルト用を槍に)", () => {
    expect(markBlock(spear(60), "mark:Scarlet Hide")).not.toBeNull();
  });
});
