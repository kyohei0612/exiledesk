/**
 * 1.0.0 のベースの暗黙・基礎値 (E-15 の 1.0 の行) と、メドヴェッドの世話の魂の MOD (E-77 の 1.0 の行、ルーン系の 1.0 の間だけ)。
 * 出どころはパッチノート 1.0.0 の英語の原文 (docs/org/research/notes/poe2-683-craft/list-2.md)
 */
import { afterEach, describe, expect, it } from "vitest";
import { applyExtras, htcBaseInfo, implicitStatsOf } from "../src/services/htc/patch";
import { indexPatch } from "../src/vendor/poe2htc/engine/indexPatch";
import type { PatchData } from "../src/vendor/poe2htc/engine/types";
import { baseStatsOf } from "../src/services/craft-stage/stage-bases";
import implicits100 from "../src/services/htc/implicits-100.json";
import bases100 from "../src/services/craft-stage/stage-bases-100.json";
import stageBases from "../src/services/craft-stage/stage-bases.json";
import { loadPatch } from "./helpers/patch";
import mods from "../src/vendor/poe2htc/data/mods.json";
import baseItems from "../src/vendor/poe2htc/data/base_items.json";
import extra from "../src/services/htc/extra-bases.json";
import jewels from "../src/services/htc/jewel-bases.json";

const freshPatch = (): PatchData => applyExtras(
  indexPatch(mods as unknown as Parameters<typeof indexPatch>[0], baseItems as unknown as Parameters<typeof indexPatch>[1]),
  extra as unknown as Parameters<typeof applyExtras>[1],
  jewels as unknown as Parameters<typeof applyExtras>[2],
);
const ens = (base: string): string[] => (htcBaseInfo()[base]?.implicits ?? []).map((l) => l.en);

describe("1.0 のベースの暗黙 (implicits-100.json)", () => {
  loadPatch();
  it("表のベースはどれもデータにある (名前の打ち間違いが無い)", () => {
    for (const b of Object.keys(implicits100.bases)) expect(htcBaseInfo()[b], b).toBeTruthy();
  });
  it("[1403] 対のクロスボウはレイン (文だけ)、前の暗黙は貼り付けの別物に残る", () => {
    expect(ens("Dyad Crossbow")).toEqual(["Rain Skills fire an additional Projectile"]);
    expect(implicitStatsOf("Dyad Crossbow")).toEqual([{ stats: [], tags: [] }]);
    expect(htcBaseInfo()["Dyad Crossbow"]!.implicitVariants?.[0]?.map((l) => l.en)).toEqual(["Loads an additional bolt"]);
  });
  it("[1404] 構造化のクロスボウ (暗黙なし → ボルト 1 本)・[1407] トラーサスキャノンは 2 行", () => {
    expect(ens("Construct Crossbow")).toEqual(["Loads an additional bolt"]);
    expect(implicitStatsOf("Construct Crossbow")[0]!.stats).toEqual([["base_number_of_crossbow_bolts", 1, 1]]);
    expect(ens("Trarthan Cannon")).toEqual(["Cannot load or fire Ammunition", "(15-25)% increased Cooldown Recovery Rate for Grenade Skills"]);
    expect(implicitStatsOf("Trarthan Cannon")[1]!.stats).toEqual([["grenade_skill_cooldown_speed_+%", 15, 25]]);
  });
  it("[1441]・[1442] 盗賊 / 略奪のメイスのアーマー破壊", () => {
    expect(implicitStatsOf("Brigand Mace")[0]!.stats).toEqual([["local_apply_X_armour_break_on_hit", 15, 25]]);
    expect(implicitStatsOf("Marauding Mace")[0]!.stats).toEqual([["local_apply_X_armour_break_on_hit", 150, 250]]);
  });
  it("[1473]・[1491] 矢筒", () => {
    expect(ens("Serrated Quiver")).toEqual(["Attacks have (15-20)% chance to Maim on Hit"]);
    expect(implicitStatsOf("Toxic Quiver")[0]!.stats).toEqual([["base_poison_effect_+%", 15, 25]]);
  });
  it("[1476]・[1495] ベルトの値、[1477] チャームスロット 1〜2 はベルト全部 (別物の組も)", () => {
    expect(ens("Fine Belt")).toEqual(["Has (1-2) Charm Slots", "Flasks gain (0.25-0.33) charges per Second"]);
    expect(implicitStatsOf("Fine Belt")[1]!.stats).toEqual([["generate_x_charges_for_any_flask_per_minute", 15, 20]]);
    expect(implicitStatsOf("Rawhide Belt")[1]!.stats).toEqual([["flask_life_to_recover_+%", 30, 40]]);
    expect(ens("Golden Obi")[0]).toBe("Has (1-2) Charm Slots");
    expect(htcBaseInfo()["Golden Obi"]!.implicits![0]!.ja).toBe("(1-2)個のチャームスロットを持つ");
    for (const set of htcBaseInfo()["Runemastered Heavy Belt"]!.implicitVariants ?? []) expect(set[0]!.en).toBe("Has (1-2) Charm Slots");
    for (const [b, info] of Object.entries(htcBaseInfo())) if (info.cls === "Belts") expect(ens(b), b).not.toContain("Has (1-3) Charm Slots");
  });
  it("表に無いベースの暗黙は変わらない", () => {
    expect(ens("Heavy Belt")).toEqual(["Has (1-2) Charm Slots", "(20-30)% increased Stun Threshold"]);
    expect(implicitStatsOf("Heavy Belt")[1]!.stats).toEqual([["stun_threshold_+%", 20, 30]]);
  });
});

describe("1.0 のマーシャル武器の基礎値 (stage-bases-100.json)", () => {
  it("表のベースはどれも stage-bases.json にある", () => {
    const sb = (stageBases as unknown as { bases: Record<string, unknown> }).bases;
    for (const b of Object.keys(bases100.bases)) expect(sb[b], b).toBeTruthy();
  });
  it("[1400] ゴシックのクォータースタッフ 1.3 / 13%、[1416] エレガントのクロスボウ 1.55 / 8.5%、[1393] ジャイアントモール 1", () => {
    expect(baseStatsOf("Gothic Quarterstaff")).toMatchObject({ aps: 1.3, crit: 13 });
    expect(baseStatsOf("Elegant Crossbow")).toMatchObject({ aps: 1.55, crit: 8.5 });
    expect(baseStatsOf("Giant Maul")?.aps).toBe(1);
  });
  it("ほかの値 (物理ダメージ) と表に無いベースはそのまま", () => {
    const sb = (stageBases as unknown as { bases: Record<string, { phys?: [number, number]; aps?: number }> }).bases;
    expect(baseStatsOf("Gothic Quarterstaff")?.phys).toEqual(sb["Gothic Quarterstaff"]!.phys);
    expect(baseStatsOf("Engraved Crossbow")?.aps).toBe(sb["Engraved Crossbow"]!.aps);
  });
});

describe("1.0 のメドヴェッドの世話の魂の MOD (ルーン系の 1.0 の間だけ)", () => {
  const ids = ["MaximumLifeIncreasePercent", "MaximumManaIncreasePercent", "MaximumSpiritIncreasePercent"]
    .flatMap((k) => ["Body_Armours_str_dex_int", "Body_Armours_ring_str_dex_int"].map((c) => `${c}/Rune_soul_${k}`));
  const prev = process.env.RUNES100;
  afterEach(() => { if (prev === undefined) delete process.env.RUNES100; else process.env.RUNES100 = prev; });
  it("切った時 (0.4) は 1〜20%", () => {
    process.env.RUNES100 = "0";
    const p = freshPatch();
    for (const id of ids) expect(p.mods.get(id)?.tiers.map((t) => t.ranges), id).toEqual([[[1, 20]]]);
  });
  it("入れた時 (1.0) は 1〜15%", () => {
    process.env.RUNES100 = "1";
    const p = freshPatch();
    for (const id of ids) expect(p.mods.get(id)?.tiers.map((t) => t.ranges), id).toEqual([[[1, 15]]]);
  });
});
