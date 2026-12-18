// 1.0.0 で置き場から無くなった MOD・段と、段が 1 つだけの MOD の値 (E-10 の 1.0 の行、src/services/htc/pools-100.ts)。
// 外の正解はパッチノート 1.0.0 の英語の文 (docs/org/research/notes/poe2-683-craft/list.md の [番号])
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { filledStatsOf } from "../src/services/htc/patch";
import { goneIdsIn100 } from "../src/services/htc/pools-100";
import { makeStageMod } from "../src/services/craft-stage/stage-core";

const data = loadPatch();
const inPools = (cls: string, id: string) => {
  const p = data.bases.get(cls)!.pools;
  return [p.normal, p.desecrated, p.essence].some((x) => x && [...x.prefixes, ...x.suffixes].includes(id));
};
const one = () => 0.5;

describe("置き場から外す (表には残す)", () => {
  const gone: Array<[string, string]> = [
    ["Gloves_str", "Gloves_str/CriticalStrikeMultiplier"], // [1448]
    ["Gloves_dex", "Gloves_dex/Desecrated_DazeBuildup"], // [1492]
    ["Gloves_int", "Gloves_int/IncisionChance"], // [1474]
    ["Jewels_dex", "Jewels_dex/JewelAttackCriticalDamage"], // [1452]
    ["Jewels_radius_dex", "Jewels_radius_dex/SpearCriticalDamage_1oqe6gf"], // [1452]
    ["Jewels_dex", "Jewels_dex/JewelPoisonChance"], // [1456]
    ["Jewels_radius_dex", "Jewels_radius_dex/PoisonChanceIncrease_1j070mm"], // [1456]
    ["Jewels_str", "Jewels_str/JewelBleedingChance"], // [1468]
    ["Jewels_radius_str", "Jewels_radius_str/BleedChanceIncrease_1qa7unn"], // [1468]
    ["Jewels_dex", "Jewels_dex/JewelBlindonHit"], // [1469]
    ["Jewels_dex", "Jewels_dex/JewelDazeBuildup"], // [1469]
    ["Jewels_str", "Jewels_str/JewelIncisionChance"], // [1469]
    ["Jewels_dex", "Jewels_dex/JewelBowSpeed"], // [1470]
    ["Jewels_radius_dex", "Jewels_radius_dex/SpecificWeaponSpeed_tkz1el"], // [1470]
    ["Jewels_int", "Jewels_int/JewelCriticalChance"], // [1471]
    ["Jewels_radius_int", "Jewels_radius_int/SpellCriticalStrikeChanceIncrease_18s7w6k"], // [1471]
  ];
  it.each(gone)("%s から %s", (cls, id) => {
    expect(inPools(cls, id)).toBe(false);
    expect(data.mods.get(id)).toBeTruthy();
  });
  it("当てた後に表の当たる物が置き場に残っていない", () => {
    expect([...goneIdsIn100(data).values()].reduce((a, s) => a + s.size, 0)).toBe(0);
  });
  it("外さない物: ふつうのアタックスピード・ミニオンのクリティカル・クリティカルダメージボーナス (ジュエル)・エッセンスのクリティカルダメージボーナス (手袋)", () => {
    expect(inPools("Jewels_dex", "Jewels_dex/JewelAttackSpeed")).toBe(true);
    // ミニオンのクリティカル (Jewels_int) は 1.0 の置き場 (db-100 = poe2db 1.0) に無い。12-18 夕にテストの中も 1.0 になったので見ない
    expect(inPools("Jewels_int", "Jewels_int/JewelCriticalDamage")).toBe(true);
    expect(inPools("Jewels_radius_int", "Jewels_radius_int/CriticalStrikeMultiplier_1l959n")).toBe(true);
    expect(inPools("Gloves_dex", "Gloves_dex/PerfectEssence_CriticalStrikeMultiplier")).toBe(true);
  });
});

describe("矢筒の最上段 (Cremating・Entombing・Electrocuting) を外す", () => {
  it.each([["Quivers/FireDamage", "Cremating"], ["Quivers/ColdDamage", "Entombing"], ["Quivers/LightningDamage", "Electrocuting"]])("%s の %s", (id, tier) => {
    const m = data.mods.get(id)!;
    expect(m.tiers.map((t) => t.name)).not.toContain(tier);
    expect(m.tiers).toHaveLength(8);
  });
});

describe("段の値", () => {
  it("[1447] of Unmaking (アミュレットのクリティカルヒット率) 35-40%、下の段はそのまま", () => {
    const m = data.mods.get("Amulets/CriticalStrikeChance")!;
    expect(m.tiers.at(-1)!.ranges).toEqual([[35, 40]]);
    expect(m.tiers.at(-2)!.ranges).toEqual([[30, 34]]);
  });
  it("[1465] [1466] 時を失ったジュエルの Bolting・Perforating 1-2% (時を失っていないジュエルは変えない)", () => {
    for (const cls of ["Jewels_radius_dex", "Jewels_radius_diamond"]) {
      for (const code of ["CrossbowDamage_s0du5h", "SpecificWeaponDamage_1besid7"]) {
        const m = data.mods.get(`${cls}/${code}`)!;
        expect(m.tiers[0]!.ranges, `${cls}/${code}`).toEqual([[1, 2]]);
        expect(m.text).toContain("(1-2)%");
        expect(m.textJa).toContain("(1-2)%");
      }
    }
    expect(data.mods.get("Jewels_dex/JewelCrossbowDamage")!.tiers[0]!.ranges).not.toEqual([[1, 2]]); // 時を失っていないジュエルは 1-2% にしない (値は db-100 = poe2db 1.0)
  });
  it("[1467] 時を失ったジュエルのライフ自動回復 0.1-0.15%", () => {
    const m = data.mods.get("Jewels_radius_str/AbyssRadiusJewelMod_17adouq")!;
    expect(m.tiers[0]!.ranges).toEqual([[0.1, 0.15]]);
    expect(m.text).toBe("Notable Passive Skills in Radius also grant Regenerate (0.1-0.15)% of maximum Life per second");
    expect(m.textJa).toContain("(0.1-0.15)%");
  });
  it("[1472] 冒涜のワンドのプレフィックス: 出血の強度 → 継続ダメージ 74-89%", () => {
    for (const cls of ["Wands", "Wands_fire", "Wands_physical"]) {
      const m = data.mods.get(`${cls}/Desecrated_BleedingDamage`)!;
      expect(m.text).toBe("#% increased Damage over Time");
      expect(m.tiers[0]!.ranges).toEqual([[74, 89]]);
      expect(m.tags).toContain("ulaman_mod");
      expect(m.tags).not.toContain("bleed");
      expect(filledStatsOf(m.id, 0)!.stats).toEqual(["damage_over_time_+%"]);
      expect(makeStageMod(m, "prefix", 0, one).textJa).toMatch(/^継続ダメージが\d+%増加する$/);
    }
  });
});
