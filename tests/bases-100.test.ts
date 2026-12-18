/**
 * 1.0.0 のベースの暗黙・基礎値 (E-15 の 1.0 の行) と、メドヴェッドの世話の魂の MOD (E-77 の 1.0 の行)。
 * 出どころはパッチノート 1.0.0 の英語の原文 (docs/org/research/notes/poe2-683-craft/list-2.md)。
 * 12-18 夕: スイッチ client100 を片付けてテストの中もいつも 1.0 (E-10)。暗黙はクライアント 1.0 を poe2db に合わせた client-100-bases が
 * パッチノートの表 implicits-100.json より勝つので、値は poe2db 1.0 (data-cache/poe2db-pages-us-2026-12-18 の Crossbows・Belts) に合わせた。
 * ベルトのチャームスロット: クライアント 1.0 の書き出しはふつうのベルトに暗黙を持たないので、client-100-bases.ts が E-15 の 1〜3 を戻す。
 * 値はオーナー 12-18「1〜3」(poe2db 1.0 の頁の値。パッチノート [1477] の 1〜2 とは違う決め)
 */
import { describe, expect, it } from "vitest";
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
  it("構造化のクロスボウはクールダウン 15〜25%・トラーサスキャノンは 2 行 (25〜35%) = poe2db 1.0", () => {
    expect(ens("Construct Crossbow")).toEqual(["(15-25)% increased Cooldown Recovery Rate"]);
    expect(implicitStatsOf("Construct Crossbow")[0]!.stats).toEqual([["base_cooldown_speed_+%", 15, 25]]);
    expect(ens("Trarthan Cannon")).toEqual(["Cannot load or fire Ammunition", "(25-35)% increased Cooldown Recovery Rate for Grenade Skills"]);
    expect(implicitStatsOf("Trarthan Cannon")[1]!.stats).toEqual([["grenade_skill_cooldown_speed_+%", 25, 35]]);
  });
  it("[1441]・[1442] 盗賊 / 略奪のメイスのアーマー破壊", () => {
    expect(implicitStatsOf("Brigand Mace")[0]!.stats).toEqual([["local_apply_X_armour_break_on_hit", 15, 25]]);
    expect(implicitStatsOf("Marauding Mace")[0]!.stats).toEqual([["local_apply_X_armour_break_on_hit", 150, 250]]);
  });
  it("[1473]・[1491] 矢筒", () => {
    expect(ens("Serrated Quiver")).toEqual(["Attacks have (15-20)% chance to Maim on Hit"]);
    expect(implicitStatsOf("Toxic Quiver")[0]!.stats).toEqual([["base_poison_effect_+%", 15, 25]]);
  });
  it("チャームスロット 1〜3 (オーナー 12-18、poe2db 1.0) は新しい 4 種 (1 つ) のほかのベルト全部の 1 行目 (文だけ)", () => {
    const fresh = new Set(["Stalking Belt", "Invoking Belt", "Sinew Belt", "Forking Belt"]);
    for (const [b, info] of Object.entries(htcBaseInfo())) {
      if (info.cls !== "Belts") continue;
      expect(ens(b)[0], b).toBe(fresh.has(b) ? "Has 1 Charm Slot" : "Has (1-3) Charm Slots");
      expect(implicitStatsOf(b).length, b).toBe(ens(b).length);
    }
    expect(htcBaseInfo()["Heavy Belt"]!.implicits![0]!.ja).toBe("(1-3)個のチャームスロットを持つ");
    for (const set of htcBaseInfo()["Runemastered Heavy Belt"]!.implicitVariants ?? []) expect(set[0]!.en).toBe("Has (1-3) Charm Slots");
    expect(implicitStatsOf("Heavy Belt")[0]!.stats).toEqual([]);
  });
  it("[1476]・[1495] ベルトの値", () => {
    expect(ens("Fine Belt")).toContain("Flasks gain (0.25-0.33) charges per Second");
    expect(implicitStatsOf("Fine Belt").map((x) => x.stats)).toContainEqual([["generate_x_charges_for_any_flask_per_minute", 15, 20]]);
    expect(implicitStatsOf("Rawhide Belt").map((x) => x.stats)).toContainEqual([["flask_life_to_recover_+%", 30, 40]]);
    expect(ens("Heavy Belt")).toContain("(20-30)% increased Stun Threshold");
    expect(implicitStatsOf("Heavy Belt").map((x) => x.stats)).toContainEqual([["stun_threshold_+%", 20, 30]]);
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

describe("1.0 のメドヴェッドの世話の魂の MOD", () => {
  const ids = ["MaximumLifeIncreasePercent", "MaximumManaIncreasePercent", "MaximumSpiritIncreasePercent"]
    .flatMap((k) => ["Body_Armours_str_dex_int", "Body_Armours_ring_str_dex_int"].map((c) => `${c}/Rune_soul_${k}`));
  // 0.4 の 1〜20% の道は 12-18 に client100 と一緒に捨てた (db-100 = poe2db 1.0 が 1〜15%)
  it("1.0 は 1〜15%", () => {
    const p = freshPatch();
    for (const id of ids) expect(p.mods.get(id)?.tiers.map((t) => t.ranges), id).toEqual([[[1, 15]]]);
  });
});
