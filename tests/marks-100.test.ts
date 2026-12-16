/**
 * 1.0 のフォージマーク・ブラッドマーク (E-43、apply-mark.ts、ジン部長 12-09)。
 * 2 手: 素材の手で選んだ MOD に印 → リフォージの手 (`reforge`) で印の MOD が外れ、カオスと同じ選び方のランダムな MOD が付いて固定になる (オーナー 12-09)
 * これは client100 無し (12-09 の仮の表 marks-100.json = 6 品・印は 3 つまで・アイテムレベル 64 まで) の決まり。本番 (client100) の決まりは tests/marks-db-100.test.ts。
 */
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { placeStartMods } from "../src/services/craft-stage/start-place";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { markBlock, markKeys, REFORGE } from "../src/services/craft-stage/apply-mark";
import { bloodModIdsFor, isBloodMod } from "../src/services/craft-stage/blood-mods";
import { mulberry32 } from "../src/services/htc/rng";
import type { StageItem } from "../src/services/craft-stage/types";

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
const A = (item: StageItem, key: string, remove?: string, seed = 3) => applyCurrency(data, item, key, mulberry32(seed), [], remove ? { remove } : {});
const mods = (i: StageItem) => [...i.prefixes, ...i.suffixes];

describe("1.0 のフォージマーク・ブラッドマーク", () => {
  it("棚に 6 品", () => {
    expect(markKeys()).toHaveLength(6);
  });
  it("素材の手は印を付けるだけ・リフォージで印の MOD が外れ、別の MOD が固定で付く", () => {
    const m = A(spear(60), "mark:Crimson Iron", "LocalColdDamage");
    expect(m.applied).toBe(true);
    expect(mods(m.item).find((x) => x.modId === "Spears/LocalColdDamage")?.mark).toBe("forgemark");
    for (let seed = 1; seed <= 20; seed++) {
      const r = A(m.item, REFORGE, undefined, seed);
      expect(r.applied).toBe(true);
      expect(r.removed.map((x) => x.modId)).toEqual(["Spears/LocalColdDamage"]);
      expect(r.added).toHaveLength(1);
      expect(r.added[0]!.fractured).toBe(true);
      expect(mods(r.item)).toHaveLength(3);
      // 残りの MOD は触らない・同じ系統は重ならない
      const fams = mods(r.item).map((x) => x.family);
      expect(new Set(fams).size).toBe(fams.length);
      expect(mods(r.item).filter((x) => x.fractured)).toHaveLength(1);
    }
  });
  it("選ばないと打てない・アイテムレベル 65 の品には打てない・レアでないと打てない", () => {
    expect(A(spear(60), "mark:Crimson Iron").applied).toBe(false);
    expect(markBlock(spear(65), "mark:Crimson Iron")).toMatch(/64/);
    expect(markBlock({ ...spear(60), rarity: "magic" }, "mark:Crimson Iron")).not.toBeNull();
  });
  it("ブラッドマーク: サフィックスだけ選べる (選ぶ MOD のレベルは問わない)・リフォージで付くのは MOD レベル 65 以上のサフィックス", () => {
    expect(A(spear(82), "mark:Bloodvial of Komaki", "LocalPhysicalDamagePercent").applied).toBe(false);
    const m = A(spear(82), "mark:Bloodvial of Komaki", "LocalIncreasedAttackSpeed");
    expect(m.applied).toBe(true);
    let blood = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const r = A(m.item, REFORGE, undefined, seed);
      if (!r.applied) continue; // 同じ系統しか残らない出目は不成立でよい
      const add = r.added[0]!;
      expect(add.side).toBe("suffix");
      expect(add.fractured).toBe(true);
      expect(add.modLevel >= 65 || !isBloodMod(add.modId)).toBe(true);
      // ブラッド MOD は槍の頁の bloodmark の表 (blood-mods-100.json) の物だけ (E-43、12-14)
      if (isBloodMod(add.modId)) { blood++; expect(bloodModIdsFor(m.item.cls)).toContain(add.modId); expect(add.modLevel).toBeGreaterThanOrEqual(65); continue; }
      // 一般のサフィックスは最低モッドレベル 65 (例外: その系統に 65 以上の段が無ければ一番上の段は残る = BetterCurrencyMinimumLevel)
      const mod = data.mods.get(add.modId)!;
      if (mod.tiers.some((t) => t.ilvl >= 65 && t.ilvl <= 82 && t.weight > 0)) expect(mod.tiers[add.tierIndex]!.ilvl).toBeGreaterThanOrEqual(65);
    }
    expect(blood).toBeGreaterThan(0); // 専用のブラッド MOD (部位の表) も候補に入っている
  });
  it("小瓶はアイテムレベル 65 未満の品には打てない (S4 = 付く MOD の保証)", () => {
    expect(markBlock(spear(64), "mark:Bloodvial of Komaki")).toMatch(/65/);
    expect(markBlock(spear(65), "mark:Bloodvial of Komaki")).toBeNull();
  });
  it("素材 1 個で次のリフォージまで付け外し自由: 同じ素材の 2 つ目・外すのは費用 0 (フォージマークは 64 まで・小瓶は 65 から なので 1 品に別の素材は並ばない)", () => {
    const one = A(spear(60), "mark:Crimson Iron", "LocalColdDamage");
    expect(one.applied).toBe(true);
    expect(one.count ?? 1).toBe(1);
    const two = A(one.item, "mark:Crimson Iron", "LocalPhysicalDamagePercent");
    expect(two.applied).toBe(true);
    expect(two.count).toBe(0);
    const off = A(two.item, "mark:Crimson Iron", "LocalColdDamage");
    expect(off.applied).toBe(true);
    expect(off.count).toBe(0);
    expect(mods(off.item).find((x) => x.modId === "Spears/LocalColdDamage")?.mark).toBeUndefined();
  });
  it("印は 1 回のリフォージの前に 3 つまで (S6)・印ごとに固定が 1 つ付き、リフォージ後の品には付かない (S2)", () => {
    const four: StageItem = { ...placeStartMods(data, freshItem(data, "Hunting Spear", 60), [
      { mod: "Spears/LocalPhysicalDamagePercent", tierIndex: 0 },
      { mod: "Spears/LocalColdDamage", tierIndex: 0 },
      { mod: "Spears/LocalIncreasedAttackSpeed", tierIndex: 0 },
      { mod: "Spears/LocalAccuracyRating", tierIndex: 0 },
    ], mulberry32(1)), rarity: "rare" };
    let it3 = four;
    for (const f of ["LocalPhysicalDamagePercent", "LocalColdDamage", "LocalIncreasedAttackSpeed"]) {
      const r = A(it3, "mark:Crimson Iron", f);
      expect(r.applied).toBe(true);
      it3 = r.item;
    }
    const fourth = A(it3, "mark:Crimson Iron", "LocalAccuracyRating");
    expect(fourth.applied).toBe(false);
    expect(fourth.reason ?? "").toMatch(/3/);
    const r = A(it3, REFORGE, undefined, 5);
    expect(r.applied).toBe(true);
    expect(r.removed).toHaveLength(3);
    expect(r.added).toHaveLength(3);
    expect(mods(r.item).filter((x) => x.fractured)).toHaveLength(3);
    expect(markBlock(r.item, "mark:Crimson Iron")).not.toBeNull();
  });
  it("フォージマーク: 一般の MOD だけ (ブラッド MOD は付かない)", () => {
    const m = A(spear(60), "mark:Crimson Iron", "LocalColdDamage");
    for (let seed = 1; seed <= 40; seed++) {
      const r = A(m.item, REFORGE, undefined, seed);
      if (r.applied) expect(isBloodMod(r.added[0]!.modId)).toBe(false);
    }
  });
  it("部位が違えば打てない (防具・ベルト用を槍に)", () => {
    expect(markBlock(spear(60), "mark:Scarlet Hide")).not.toBeNull();
  });
});
