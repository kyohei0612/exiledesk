// 石板 (Precursor Tablet、2026-12-25 ジン、要望 d5d9e213)。決まりは設計図 engine.md の E-18e (置き場・枠・打てる手) と E-18f (古代のインフューザー)
import { describe, expect, it } from "vitest";
import { indexPatch } from "../src/vendor/poe2htc/engine/indexPatch";
import type { PatchData } from "../src/vendor/poe2htc/engine/types";
import { applyExtras, htcBaseInfo } from "../src/services/htc/patch";
import mods from "../src/vendor/poe2htc/data/mods.json";
import bases from "../src/vendor/poe2htc/data/base_items.json";
import extra from "../src/services/htc/extra-bases.json";
import jewels from "../src/services/htc/jewel-bases.json";
import tablets from "../src/services/htc/tablet-bases.json";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { applyCurrency, useReason } from "../src/services/craft-stage/apply-currency";
import { TABLET_INFUSER_OUTCOMES, tabletBases, tabletUsesOf } from "../src/services/craft-stage/apply-tablet";
import { hasQuality, limitOf, maxQualityOf } from "../src/services/craft-stage/stage-core";
import { qualityCapKey, qualityCapOf, qualitySetKey } from "../src/services/craft-stage/apply-currency";
import { implicitRows } from "../src/services/craft-stage/stage-props";
import { baseCatalog, catalogRows, classEn, classJa } from "../src/services/items/base-catalog";
import { mulberry32 } from "../src/services/htc/rng";
import { baseArt100 } from "../src/services/htc/client-100-bases";
import { existsSync } from "node:fs";
import type { StageItem } from "../src/services/craft-stage/types";

type Ex = Parameters<typeof applyExtras>;
// helpers/patch.ts は石板を読まない (ほかのテストの数を変えない) ので、ここでアプリの loadHtcPatch と同じく石板も足して読む
const data: PatchData = applyExtras(indexPatch(mods as unknown as Parameters<typeof indexPatch>[0], bases as unknown as Parameters<typeof indexPatch>[1]),
  extra as unknown as Ex[1], jewels as unknown as Ex[2], tablets as unknown as Ex[3]);
const A = (it: StageItem, k: string, s = 1): StageItem => { const r = applyCurrency(data, it, k, mulberry32(s), []); if (!r.applied) throw new Error(`${k}: ${r.reason}`); return r.item; };
const fresh = (): StageItem => freshItem(data, "Ritual Tablet", 82);
const rare = (): StageItem => A(fresh(), "alchemy", 7);

describe("E-18e 石板の置き場・枠・打てる手", () => {
  it("8 種が読め、新品はノーマル・使える回数 10・暗黙 2 行", () => {
    expect(tabletBases(data)).toHaveLength(8);
    const it0 = fresh();
    expect(it0.rarity).toBe("normal");
    expect(it0.cls.id).toBe("Tablets_ritual");
    expect(tabletUsesOf(it0)).toBe(10);
    expect(htcBaseInfo()["Ritual Tablet"]?.implicits).toHaveLength(2);
    expect(tabletUsesOf(freshItem(data, "Gold Ring", 82))).toBeFalsy();
  });
  it("接頭 13 本は全種共通、MOD レベルは 1", () => {
    type M = { id: string; type?: string; family: string; text: string; tiers: Array<{ ilvl: number }> };
    const t = tablets as unknown as { items: Array<{ id: string; pools: { normal: { prefixes: string[]; suffixes: string[] } } }>; mods: M[] };
    const byId = new Map(t.mods.map((m) => [m.id, m]));
    expect(t.items).toHaveLength(8);
    const pre = (i: number): string[] => t.items[i]!.pools.normal.prefixes.map((id) => byId.get(id)?.text ?? id).sort();
    for (let i = 0; i < 8; i++) {
      expect(pre(i)).toHaveLength(13);
      expect(pre(i)).toEqual(pre(0));
    }
    expect(t.mods.every((m) => m.tiers.every((x) => x.ilvl === 1))).toBe(true);
  });
  it("錬金でレア、枠は 2/2", () => {
    const r = rare();
    expect(r.rarity).toBe("rare");
    expect(limitOf(r, "prefix")).toBe(2);
    expect(limitOf(r, "suffix")).toBe(2);
    expect(r.prefixes.length + r.suffixes.length).toBe(4);
  });
  it("品質は無い (上限 0、品質と上限を手で決める手も打てない)", () => {
    expect(hasQuality(fresh())).toBe(false);
    expect(maxQualityOf(fresh())).toBe(0);
    expect(qualityCapOf(fresh())).toBe(0);
    for (const k of [qualitySetKey(10), qualityCapKey(40)]) expect(applyCurrency(data, fresh(), k, mulberry32(1), []).applied).toBe(false);
    expect(maxQualityOf(freshItem(data, "Gold Ring", 82))).toBe(20); // ほかの品はそのまま
  });
  it("打てる手と打てない手", () => {
    for (const k of ["transmute", "transmute_greater", "alchemy", "ancient_infuser"]) expect(useReason(data, fresh(), k)).toBeFalsy();
    for (const k of ["vaal", "essence:breach", "artificer", "whetstone", "catalyst_life"]) expect(useReason(data, fresh(), k)).not.toBeFalsy();
    const r = rare();
    for (const k of ["chaos", "annul", "divine"]) expect(useReason(data, r, k)).toBeFalsy();
    for (const k of ["fracture", "exalt"]) expect(useReason(data, r, k)).toBeTruthy(); // フラクチャーは部位で不可、高貴は枠が無い
  });
  it("ベース選びはエミュの引数の時だけ石板を出す", () => {
    expect(baseCatalog(data, true).some((b) => b.cls.startsWith("Tablets_"))).toBe(false);
    expect(baseCatalog(data, true, { tablets: true }).filter((b) => b.cls.startsWith("Tablets_"))).toHaveLength(8);
    expect(catalogRows(true).at(-1)?.ja).toBe("石板");
    // カードの種類の行 (category) は 8 種のまとめの名前、行ごとの名前は種類ごと
    expect([classJa("Tablets", false), classEn("Tablets", false), classJa("Tablets_abyss")]).toEqual(["石板", "Tablets", "アビスの石板"]);
    expect(catalogRows(false).some((r) => r.ja === "石板")).toBe(false);
    for (const b of tabletBases(data)) expect(existsSync(`public/base-art/${baseArt100(b)}.webp`)).toBe(true); // 絵の鍵
  });
});

describe("E-18f 古代のインフューザー", () => {
  it("石板にだけ打てる", () => {
    expect(useReason(data, freshItem(data, "Gold Ring", 82), "ancient_infuser")).not.toBeFalsy();
  });
  it("4 通りを結果で決めて打つ", () => {
    const r = rare();
    const go = (o: string): StageItem => applyCurrency(data, r, "ancient_infuser", mulberry32(3), [], { outcome: o } as never).item;
    expect(TABLET_INFUSER_OUTCOMES).toHaveLength(4);
    const uses = go("add_uses");
    expect(tabletUsesOf(uses)).toBe(20);
    // カードの暗黙の行も今の回数 (日英とも、増える前は 10)
    expect(implicitRows(uses, true).map((x) => x.text)).toContain("残り使用回数 20回");
    expect(implicitRows(uses).some((x) => /\b20\b/.test(x.text) && x.baseText === x.text)).toBe(true); // 画面の言語の文・盛る前の文も
    expect(implicitRows(r, true).map((x) => x.text)).toContain("残り使用回数 10回");
    expect(uses.corrupted).toBe(true);
    expect(useReason(data, uses, "chaos")).toBeTruthy(); // コラプトの後は打てない
    const gone = go("destroy");
    expect(gone.destroyed).toBe(true);
    expect(gone.corrupted).toBeFalsy();
    const swap = go("random_tablet");
    expect(tabletBases(data)).toContain(swap.base);
    expect(swap.prefixes.length + swap.suffixes.length).toBe(4);
    expect(swap.corrupted).toBe(true);
    expect(go("add_modifier").corrupted).toBe(true);
  });
  it("4 通りはおよそ等しく出る", () => {
    const r = rare();
    let destroy = 0;
    for (let i = 0; i < 800; i++) if (applyCurrency(data, r, "ancient_infuser", mulberry32(i), []).item.destroyed) destroy++;
    expect(destroy).toBeGreaterThan(140);
    expect(destroy).toBeLessThan(260);
  });
});
