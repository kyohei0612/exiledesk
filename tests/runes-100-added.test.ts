/**
 * 1.0 で増えるルーンの入口 (stage-runes-100.json の added、E-77 の 1.0 の行。ジン部長 12-09)。
 * 表に 1 行入れたふりで、棚・名前引き・決まり・絆が増えるかを見る (12-18 夕から 0.4 の道は無いので「切った時」の件は消した)
 */
import { describe, expect, it, vi } from "vitest";
// vi.mock は import より先に効く (vitest が上へ持ち上げる)
import { RUNES, runeKeys, bondedFor } from "../src/services/craft-stage/stage-runes";
import { augmentRule, limitBlock } from "../src/services/craft-stage/augment-rules";

vi.mock("../src/services/craft-stage/stage-runes-100.json", async (orig) => {
  const real = (await orig()) as { default: Record<string, unknown> };
  const row = {
    ja: "ためしの遺産", kind: "rune", tier: "special", level: 65, drop: 65, limit: 3, bound: false, corruptOk: true, available: true,
    dds: null,
    effects: [{ cat: "Helmet", catJa: "兜", stats: [{ id: "base_maximum_life", value: 1 }], ja: "最大ライフ +1", en: "+1 to maximum Life" }],
  };
  const bonded = { ...(real.default.bonded as object), "Legacy of Testing": { Helmet: { ja: "最大マナ +1", en: "+1 to maximum Mana" } } };
  return { default: { ...real.default, bonded, added: { "Legacy of Testing": { row, rule: { limitId: "AldursLegacyLimit1", slots: ["兜"], text: "" } } } } };
});


describe("1.0 で増えた行は表・棚・決まり・絆に出る", () => {
  describe("1.0", () => {
    it("表の鍵の列挙・棚に出る", () => {
      expect(Object.keys(RUNES)).toContain("Legacy of Testing");
      expect(Object.entries(RUNES).find(([en]) => en === "Legacy of Testing")?.[1].ja).toBe("ためしの遺産");
      expect(runeKeys("special")).toContain("rune:Legacy of Testing");
    });
    it("決まりは同じ種類 (アルダーの遺産) の行が型: ソケットバウンド・遺産でまとめて 1 個・部位は兜", () => {
      expect(augmentRule("Legacy of Testing")).toMatchObject({ ja: "ためしの遺産", bound: true, replaceable: false, slots: ["兜"], limit: { id: "AldursLegacyLimit1" } });
      expect(limitBlock("Legacy of Testing", ["Legacy of Elevore"])).not.toBeNull();
    });
    it("絆も増えた鍵で引ける", () => {
      expect(bondedFor("Legacy of Testing", { base: "x", cls: { category: "Helmets" } })?.ja).toBe("最大マナ +1");
    });
  });
});
