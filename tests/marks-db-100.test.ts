/**
 * 1.0 のフォージマーク・ブラッドマーク、スイッチ client100 の間 (本番、12-12 から) の決まり (E-43 の client100 の行、apply-mark.ts の DB = marks-db-100.json)。
 * 素材 17 品・クリムゾンアイアン・緋色の皮・朱色の皮はアイテムレベル 64 までの品にだけ (12-28、ほかは上限なし)・1 回のリフォージの前の印の数の上限なし・グレーター / パーフェクトは付く MOD のレベルの下限 35 / 50・アップグレードの印は段を 1 つ上げる。
 * 12-09 の仮の表 (marks-100.json、client100 無し) は tests/marks-100.test.ts。
 * オーナー 12-16「OKで進めて」(テストの直しの OK、ブラック 272 経由)、ジン部長 jin-10-data。上限の行の直しはオーナー 12-29「ここでだひて」(ブラック 274)
 */
import { describe, expect, it, vi } from "vitest";
vi.hoisted(() => { process.env.CLIENT100 = "1"; });
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { placeStartMods } from "../src/services/craft-stage/start-place";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { markBlock, markKeys, markRules, REFORGE } from "../src/services/craft-stage/apply-mark";
import { mulberry32 } from "../src/services/htc/rng";
import type { StageItem } from "../src/services/craft-stage/types";

const data = loadPatch();
const spear = (lvl: number, picks = ["LocalPhysicalDamagePercent", "LocalColdDamage", "LocalIncreasedAttackSpeed"]): StageItem => ({
  ...placeStartMods(data, freshItem(data, "Hunting Spear", lvl), picks.map((p) => ({ mod: `Spears/${p}`, tierIndex: 0 })), mulberry32(1)),
  rarity: "rare",
});
const A = (item: StageItem, key: string, remove?: string, seed = 3) => applyCurrency(data, item, key, mulberry32(seed), [], remove ? { remove } : {});
const mods = (i: StageItem) => [...i.prefixes, ...i.suffixes];

describe("1.0 の印 (client100 = poe2db 1.0 の表)", () => {
  it("棚に 17 品・既定のスイッチは poe2db の表のまま", () => {
    expect(markKeys()).toHaveLength(17);
    expect(markKeys()).toContain("mark:Bloodvial of Sevira");
    expect(markRules()).toMatchObject({ markMaxPerItem: null, markMaxPerReforge: null, markOnFractured: false, markApplyAt: "bench" });
  });
  it("クリムゾンアイアンはアイテムレベル 64 までの品にだけ (poe2db 12-28 の Maximum Item Level)・サングインアイアンは 65 でも打てる", () => {
    expect(markBlock(spear(64), "mark:Crimson Iron")).toBeNull();
    expect(markBlock(spear(65), "mark:Crimson Iron")).toMatch(/64/);
    expect(markBlock(spear(65), "mark:Sanguine Iron")).toBeNull();
  });
  it("1 回のリフォージの前の印の数に上限は無い・印ごとに固定が 1 つ・リフォージの後は固定があるので印を付けられない", () => {
    let it4 = spear(60, ["LocalPhysicalDamagePercent", "LocalColdDamage", "LocalIncreasedAttackSpeed", "LocalAccuracyRating"]);
    for (const f of ["LocalPhysicalDamagePercent", "LocalColdDamage", "LocalIncreasedAttackSpeed", "LocalAccuracyRating"]) {
      const r = A(it4, "mark:Crimson Iron", f);
      expect(r.applied).toBe(true);
      it4 = r.item;
    }
    const r = A(it4, REFORGE, undefined, 5);
    expect(r.applied).toBe(true);
    expect(r.removed).toHaveLength(4);
    expect(mods(r.item).filter((x) => x.fractured)).toHaveLength(4);
    expect(markBlock(r.item, "mark:Crimson Iron")).not.toBeNull();
  });
  it("グレーター (サングインアイアン) は付く MOD のレベル 35 以上 (その系統に 35 以上の段が無ければ一番上の段)", () => {
    const m = A(spear(82), "mark:Sanguine Iron", "LocalColdDamage");
    expect(m.applied).toBe(true);
    for (let seed = 1; seed <= 40; seed++) {
      const r = A(m.item, REFORGE, undefined, seed);
      if (!r.applied) continue;
      const add = r.added[0]!;
      expect(add.fractured).toBe(true);
      const mod = data.mods.get(add.modId)!;
      if (mod.tiers.some((t) => t.ilvl >= 35 && t.ilvl <= 82 && t.weight > 0)) expect(mod.tiers[add.tierIndex]!.ilvl).toBeGreaterThanOrEqual(35);
    }
  });
  it("アップグレードの印 (クリムゾンカッパー) は同じ MOD の段を上げて固定にする", () => {
    const m = A(spear(82), "mark:Crimson Copper", "LocalColdDamage");
    expect(m.applied).toBe(true);
    const before = mods(m.item).find((x) => x.modId === "Spears/LocalColdDamage")!;
    const r = A(m.item, REFORGE, undefined, 7);
    expect(r.applied).toBe(true);
    const after = r.added[0]!;
    expect(after.modId).toBe("Spears/LocalColdDamage");
    expect(after.modLevel).toBeGreaterThan(before.modLevel);
    expect(after.fractured).toBe(true);
  });
  it("部位: セヴィラの血の小瓶はアミュレット・指輪用で槍には打てない・血の小瓶はアイテムレベル 65 から", () => {
    expect(markBlock(spear(82), "mark:Bloodvial of Sevira")).not.toBeNull();
    expect(markBlock(spear(64), "mark:Bloodvial of Komaki")).toMatch(/65/);
    expect(markBlock(spear(65), "mark:Bloodvial of Komaki")).toBeNull();
  });
});
