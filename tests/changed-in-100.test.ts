// 1.0.0 で付く物が変わった合金とジュエルの液化した感情 (E-51・E-73 の 1.0 の行、src/services/htc/changed-in-100.ts)。
// 外の正解はパッチノート 1.0.0 の英語の文 (値の書いていない物はそのジュエルのふつうの MOD の値)
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { filledStatsOf, jewelEmotionsOf } from "../src/services/htc/patch";
import { makeStageMod } from "../src/services/craft-stage/stage-core";

const data = loadPatch();
const emo = (cls: string, item: string) => jewelEmotionsOf(cls).filter((e) => e.item === item);
const one = () => 0.5;

describe("天体の合金 (武器): アタックスピード → クリティカルヒット率 5-8%", () => {
  it("文・stat・タグ", () => {
    for (const cls of ["Bows", "Crossbows", "OneHand_Maces", "Quarterstaves", "Spears", "TwoHand_Maces"]) {
      const m = data.mods.get(`${cls}/PerfectEssence_IncreasedAccuracy`)!;
      expect(m.text, cls).toBe("+# to Accuracy Rating\n#% increased Critical Hit Chance");
      expect(m.tiers[0]!.ranges[1], cls).toEqual([5, 8]);
      expect(filledStatsOf(m.id, 0)!.stats, cls).toEqual(["accuracy_rating", "local_critical_strike_chance_+%"]);
      expect(m.tags.includes("speed"), cls).toBe(false);
      const s = makeStageMod(m, "prefix", 0, one);
      expect(s.textJa, cls).toMatch(/クリティカルヒット率が\d+%増加する/);
      expect(s.textJa, cls).not.toMatch(/アタックスピード/);
    }
  });
});

describe("ジュエルの液化した感情", () => {
  it("古代の液化した絶望: 時を失ったエメラルド = 状態異常の強度、時を失ったサファイア = スキル効果持続時間、ルビーは変わらない", () => {
    expect(emo("Jewels_radius_dex", "Ancient Liquid Despair").map((e) => e.text)).toEqual(["Notable Passive Skills in Radius also grant (3-7)% increased Magnitude of Ailments you inflict"]);
    expect(emo("Jewels_radius_int", "Ancient Liquid Despair").map((e) => e.text)).toEqual(["Notable Passive Skills in Radius also grant (3-5)% increased Skill Effect Duration"]);
    expect(emo("Jewels_radius_str", "Ancient Liquid Despair").map((e) => e.text)).toEqual(["Notable Passive Skills in Radius also grant Gain 1 Rage on Melee Hit"]);
    // 古代でない液化した絶望は変わらない
    expect(emo("Jewels_dex", "Liquid Despair").map((e) => e.text)).toEqual(["(6-16)% increased Critical Hit Chance for Attacks"]);
  });
  it("(古代の) 濃縮された液化した恐怖: どの色でもクリティカルダメージボーナス", () => {
    for (const cls of ["Jewels_str", "Jewels_dex", "Jewels_int"]) {
      expect(emo(cls, "Concentrated Liquid Fear").map((e) => e.text), cls).toEqual(["(10-20)% increased Critical Damage Bonus"]);
    }
    for (const cls of ["Jewels_radius_str", "Jewels_radius_dex", "Jewels_radius_int"]) {
      expect(emo(cls, "Ancient Concentrated Liquid Fear").map((e) => e.text), cls).toEqual(["Notable Passive Skills in Radius also grant (5-10)% increased Critical Damage Bonus"]);
    }
    const e = emo("Jewels_str", "Concentrated Liquid Fear")[0]!;
    const m = data.mods.get(e.modId)!;
    expect(m.id).toBe("Jewels_str/Emotion100_JewelCriticalDamage");
    expect(makeStageMod(m, "suffix", 0, one).affix).toBe("Concentrated Liquid Fear");
    expect(makeStageMod(m, "suffix", 0, one).textJa).toMatch(/クリティカルダメージボーナスが\d+%増加する/);
  });
  it("古代の強力な液化した憂鬱: 半径「大」+ 範囲内のスモールパッシブの効果 25% 減", () => {
    for (const cls of ["Jewels_radius_str", "Jewels_radius_dex", "Jewels_radius_int", "Jewels_radius_diamond"]) {
      const e = emo(cls, "Ancient Potent Liquid Melancholy")[0]!;
      expect(e.text, cls).toBe("Upgrades Radius to Large\n25% reduced Effect of Small Passive Skills in Radius");
      const s = makeStageMod(data.mods.get(e.modId)!, "prefix", 0, one);
      expect(s.textJa, cls).toContain("半径を大範囲にアップグレードする");
      expect(s.textJa, cls).toContain("範囲内のスモールパッシブスキルの効果が25%減少する");
    }
  });
});
