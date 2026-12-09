// 1.0.0 (スイッチ patch100a) のフラックス・ルーンの表・迅速の合金・ベースの要求レベル (E-73・E-73a・E-51・E-77・E-11c の 1.0 の行、ジン 12-09)。
// 前の決まりは各 describe の pinPatch100(false) で、1.0 は pinPatch100(true) で見る
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { pinPatch100 } from "./helpers/patch100";
import { startFrom } from "../src/services/craft-stage/run-plan";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { allMods } from "../src/services/craft-stage/stage-core";
import { RUNES, runeKeys, bondedFor } from "../src/services/craft-stage/stage-runes";
import { augmentRule, limitBlock } from "../src/services/craft-stage/augment-rules";
import { resolveEssence } from "../src/services/craft-stage/spec/essence-specs";
import { reqOfItem } from "../src/services/craft-stage/stage-bases";

const data = loadPatch();
const coldLight = () => startFrom(data, "Champion Cuirass", 82, { rarity: "rare", mods: [
  { mod: "Body_Armours_str/ColdResistance", tier: "T3" },
  { mod: "Body_Armours_str/LightningResistance", tier: "T3" },
] } as never, 1);
const fireCold = () => startFrom(data, "Champion Cuirass", 82, { rarity: "rare", mods: [
  { mod: "Body_Armours_str/FireResistance", tier: "T3" },
  { mod: "Body_Armours_str/ColdResistance", tier: "T3" },
] } as never, 1);
const ids = (it: ReturnType<typeof coldLight>) => allMods(it).map((m) => m.modId).sort();
const eff = (en: string, cat: string) => RUNES[en]!.effects.find((e) => e.cat === cat)!;
const belt = () => startFrom(data, "Heavy Belt", 82, { rarity: "rare", mods: [] } as never, 1);
const SWIFT_BELT = "essence:perfect:Belts/PerfectEssence_FlaskChargeGeneration";

describe("0.4 (スイッチを切る)", () => {
  pinPatch100(false);
  it("フラックスは当てはまる耐性を全部変える・同じ属性があっても打てる", () => {
    const r = applyCurrency(data, coldLight(), "flux_fire", () => 0.5);
    expect(r.applied, r.reason).toBe(true);
    expect(ids(r.item)).toEqual(["Body_Armours_str/FireResistance", "Body_Armours_str/FireResistance"]);
    expect(applyCurrency(data, fireCold(), "flux_fire", () => 0.5).applied).toBe(true);
  });
  it("ルーンの表は前の値", () => {
    expect(eff("Body Rune", "Armour").stats[0]!.value).toBe(45);
    expect(eff("Legacy of Runeseeker's Call", "Wand").stats[0]!.value).toBe(75);
    expect(RUNES["Vision Rune"]!.available).toBe(true);
    expect(RUNES["Rune of Acrobatics"]!.ja).toBe("軽業のルーン");
    expect(augmentRule("Soul Core of Quipolatl")!.limit).toBeNull();
  });
  it("迅速の合金はベルトに打てる・征服者のプレートの要求レベルは 68", () => {
    expect(resolveEssence(data, belt(), SWIFT_BELT)?.reason).toBeUndefined();
    expect(reqOfItem(startFrom(data, "Conqueror Plate", 82, { rarity: "normal", mods: [] } as never, 1))?.level).toBe(68);
  });
});

describe("1.0 (スイッチ patch100a)", () => {
  pinPatch100(true);
  it("フラックスは 1 つだけ変える (E-73 の 1.0 の行)", () => {
    for (const r0 of [0.1, 0.9]) {
      const r = applyCurrency(data, coldLight(), "flux_fire", () => r0);
      expect(r.applied, r.reason).toBe(true);
      expect(allMods(r.item).filter((m) => m.modId === "Body_Armours_str/FireResistance")).toHaveLength(1);
      expect(allMods(r.item)).toHaveLength(2);
    }
  });
  it("同じ属性の耐性が付いていれば打てない (火耐性 → 火炎フラックス、冒涜の雷と混沌 → 虚無フラックス)", () => {
    const r = applyCurrency(data, fireCold(), "flux_fire", () => 0.5);
    expect(r.applied).toBe(false);
    expect(r.reason).toContain("同じ属性の耐性");
    expect(applyCurrency(data, fireCold(), "flux_lightning", () => 0.5).applied).toBe(true);
    const des = startFrom(data, "Champion Cuirass", 75, { rarity: "rare", mods: [
      { mod: "Body_Armours_str/FireResistance", tier: "T3" },
      { mod: "Body_Armours_str/Desecrated_LightningAndChaosDamageResistance", desecrated: true },
    ] } as never, 1);
    expect(applyCurrency(data, des, "flux_chaos", () => 0.5).applied).toBe(false);
  });
  it("ルーンの表は 1.0 の値 (E-77 の 1.0 の行)", () => {
    expect(["Lesser ", "", "Greater ", "Perfect "].map((t) => eff(`${t}Body Rune`, "Armour").stats[0]!.value)).toEqual([30, 60, 75, 90]);
    expect(eff("Perfect Iron Rune", "Wand or Staff").ja).toBe("スペルダメージが60%増加する");
    expect(eff("Legacy of Runeseeker's Call", "Wand").stats[0]!.value).toBe(65);
    expect(eff("Warding Rune of Equinox", "Caster Weapon").ja).toContain("60%低下");
    expect(eff("Idol of Maxarius", "Sceptre").ja).toBe("フラスコは毎秒0.3のチャージを獲得する");
    expect(RUNES["Rune of Acrobatics"]!.ja).toBe("解放のルーン");
    expect(RUNES["Legacy of A Worthy Foe"]!.ja).toBe("ルーンファーザーの目の遺産");
    const keys = runeKeys(undefined, "rune");
    expect(keys).not.toContain("rune:Vision Rune");
    expect(keys).not.toContain("rune:Legacy of Kingsguard");
    expect(runeKeys(undefined, "soulcore")).toContain("rune:Soul Core of Vizoma");
    expect(bondedFor("Legacy of Spiteful Floret", { base: "x", cls: { category: "Talisman" } })?.ja ?? "筋力 +10").toBe("筋力 +10");
  });
  it("クイポラトルのソウルコアは 1 つまで", () => {
    expect(augmentRule("Soul Core of Quipolatl")!.limit?.n).toBe(1);
    expect(limitBlock("Soul Core of Quipolatl", ["Soul Core of Quipolatl"])).toContain("1 個まで");
  });
  it("迅速の合金はベルトに打てない (E-51 の 1.0 の行)・征服者のプレートの要求レベルは 67 (E-11c の 1.0 の行)", () => {
    expect(resolveEssence(data, belt(), SWIFT_BELT)?.reason).toContain("使えない");
    expect(reqOfItem(startFrom(data, "Conqueror Plate", 82, { rarity: "normal", mods: [] } as never, 1))?.level).toBe(67);
  });
});
