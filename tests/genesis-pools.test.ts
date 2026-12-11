/**
 * 創生の樹の MOD は指輪・アミュレット・ベルトの置き場にだけ (E-18a、genesis-pools.ts、poe2db Wombgifts、オーナー 12-11)。
 * 武器・防具の「このベースに付く MOD」に「創生の樹など」の行が出ない。ハンドラップの special は残る
 */
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { modListFor } from "../src/services/craft-stage/mod-list";
import { genesisBaseOk, isGenesisTreeMod } from "../src/services/htc/genesis-pools";

const data = loadPatch();
/** 部位の最初のベース */
const baseOf = (classId: string): string => data.bases.get(classId)!.bases[0]!;
const specialOf = (base: string) => modListFor(data, freshItem(data, base, 82, "rare")).filter((r) => r.group === "special");
const genesisOf = (base: string) => specialOf(base).filter((r) => r.tiers.some((t) => isGenesisTreeMod(data, t.modId ?? r.id)));

describe("創生の樹の MOD の部位", () => {
  it("武器・防具には出ない", () => {
    for (const c of ["TwoHand_Maces", "Spears", "Wands", "Body_Armours_str", "Helmets_dex", "Gloves_dex_int"]) {
      const base = baseOf(c);
      expect(genesisOf(base), base).toHaveLength(0);
    }
  });
  it("指輪・アミュレット・ベルトには出る", () => {
    for (const c of ["Rings", "Amulets", "Belts"]) expect(genesisOf(baseOf(c)).length, c).toBeGreaterThan(0);
  });
  it("ハンドラップの special (創生の樹でない) は残る", () => {
    const cls = data.bases.get("Gloves_dex_int")!;
    const ids = [...(cls.pools.special?.prefixes ?? []), ...(cls.pools.special?.suffixes ?? [])];
    expect(ids.some((id) => id.includes("hand_wraps"))).toBe(true);
    expect(ids.some((id) => isGenesisTreeMod(data, id))).toBe(false);
  });
  it("ベースで答える口: 割れた湖の 8 ベースは外し、Grasping Mail は入れる", () => {
    expect(genesisBaseOk(baseOf("Rings"), "Rings")).toBe(true);
    expect(genesisBaseOk("Dusk Ring", "Rings")).toBe(false);
    expect(genesisBaseOk("Grasping Mail", "Body_Armours")).toBe(true);
    expect(genesisBaseOk(baseOf("TwoHand_Maces"), "TwoHand_Maces")).toBe(false);
  });
});
