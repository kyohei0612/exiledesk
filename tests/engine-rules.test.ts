/**
 * エンジンの決まりの歯止め (設計図 docs/spec/engine.md の番号をテストの名前の頭に書く。G-29b の「決まり → 見張り」の表 = pnpm check:spec-guards が拾う)。
 * 決まりを壊したら落ちる見張りで、合格の材料ではない (G-22。外の正解は設計図の各項目の欄)。
 * ほかのファイルにある分: E-11c = craft-stage-floor、E-32・E-72 = coe-rules-2026-10-16、E-41 = desecrated-fracture
 */
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { forceKey } from "../src/services/craft-stage/apply-force";
import { allMods, room } from "../src/services/craft-stage/stage-core";
import { revealOffers } from "../src/services/craft-stage/apply-desecrate";
import { infiniteChoices, isInfiniteEssence } from "../src/services/craft-stage/apply-essence";
import { heldOdds } from "../src/services/craft-stage/held-odds";
import { SANCTIFY_MAX, SANCTIFY_MIN, sanctifyChanceAtLeast } from "../src/services/craft-stage/apply-vaal";
import { factionCandidates } from "../src/services/craft-stage/spec/parts-unrevealed";
import { FACTION_TAG, omenFor } from "../src/services/craft-stage/spec/omen-layer";
import { OMEN_KEY } from "../src/services/craft-stage/spec/omen-keys";
import { ESSENCE_KEYS } from "../src/services/htc/essence-key-table";
import { mulberry32 } from "../src/services/htc/rng";
import baseRows from "../src/services/htc/base-rows.json";
import type { StageItem, StageSide } from "../src/services/craft-stage/types";

const data = loadPatch();
const A = (item: StageItem, key: string, seed: number, omens: string[] = []) => applyCurrency(data, item, key, mulberry32(seed), omens);
const ring = freshItem(data, "Gold Ring", 82);
/** 錬金で作ったレアの指輪のうち、条件に合う物を 1 つ */
function rareRing(ok: (it: StageItem) => boolean): StageItem {
  for (let s = 1; s < 500; s++) {
    const it = A(ring, "alchemy", s).item;
    if (ok(it)) return it;
  }
  throw new Error("見つからない");
}
const SIDES: StageSide[] = ["prefix", "suffix"];

describe("エンジンの決まり (設計図の番号)", () => {
  it("E-11b: 段のレベルがアイテムレベルを超える一般 MOD は付かない (ジュエル以外の全部の行 × アイテムレベル 3 つ、錬金で付く MOD)", () => {
    const firstBase = new Map<string, string>();
    // 1.0 に無いベース (Armoured Cap ほか、client-100-bases の gone) は飛ばす (12-18 夕、テストの中も 1.0)
    const live = new Set([...data.bases.values()].flatMap((c) => c.bases ?? []));
    for (const [name, row] of Object.entries(baseRows as Record<string, string>)) if (!firstBase.has(row) && live.has(name)) firstBase.set(row, name);
    let checked = 0;
    const rows = new Set<string>();
    for (const [row, base] of firstBase) {
      // 例外: ジュエルはアイテムレベルを見ない (E-11b の例外の行)
      if (/^Jewels/.test(row)) continue;
      for (const ilvl of [12, 45, 70]) {
        const it0 = freshItem(data, base, ilvl);
        for (let s = 1; s <= 6; s++) {
          const r = A(it0, "alchemy", s);
          if (!r.applied) continue;
          for (const m of allMods(r.item)) {
            expect(m.modLevel, `${base} (${row}) アイテムレベル ${ilvl}: ${m.modId}`).toBeLessThanOrEqual(ilvl);
            checked++;
          }
          rows.add(row);
        }
      }
    }
    // 回らなかったのに通った、を良いと数えない
    expect(rows.size).toBeGreaterThan(40);
    expect(checked).toBeGreaterThan(2000);
  });

  it("E-31: 大いなる高貴のお告げは 2 つ付ける。2 つ付く空きが無い時 (空き 1 つ・0) は打てない (オーナー 12-06)", () => {
    const open = (it: StageItem): number => 6 - allMods(it).length;
    const two = rareRing((x) => open(x) === 2);
    let one = two;
    for (let s = 1; s < 50 && open(one) !== 1; s++) one = A(two, "exalt", s).item;
    let none = one;
    for (let s = 1; s < 50 && open(none) !== 0; s++) none = A(one, "exalt", s).item;
    expect([open(two), open(one), open(none)]).toEqual([2, 1, 0]);
    for (let s = 1; s <= 40; s++) {
      const r2 = A(two, "exalt", s, [OMEN_KEY.greater]);
      expect(r2.applied).toBe(true);
      expect(r2.added).toHaveLength(2);
    }
    expect(A(one, "exalt", 1, [OMEN_KEY.greater]).applied).toBe(false);
    expect(A(none, "exalt", 1, [OMEN_KEY.greater]).applied).toBe(false);
  });

  it("E-35: 聖別の倍率は 0.78〜1.22 の 0.01 刻み 45 段、× 1.10 以上は 13/45", () => {
    expect([SANCTIFY_MIN, SANCTIFY_MAX]).toEqual([78, 122]);
    expect(sanctifyChanceAtLeast(0.78)).toBe(1);
    expect(sanctifyChanceAtLeast(1.1)).toBeCloseTo(13 / 45, 10);
    expect(sanctifyChanceAtLeast(1.22)).toBeCloseTo(1 / 45, 10);
    expect(sanctifyChanceAtLeast(1.23)).toBe(0);
  });

  it("E-11g: 左のお告げはプレフィックス、右のお告げはサフィックスに、その手の側を決める (高貴・消去・抹消・ネクロマンシー)", () => {
    const it0 = rareRing((x) => x.prefixes.length === 2 && x.suffixes.length === 2);
    const kinds = [
      { kind: "exalt", key: "exalt", sideOf: (r: ReturnType<typeof A>) => r.added[0]!.side },
      { kind: "annul", key: "annul", sideOf: (r: ReturnType<typeof A>) => r.removed[0]!.side },
      { kind: "chaos", key: "chaos", sideOf: (r: ReturnType<typeof A>) => r.removed[0]!.side },
      { kind: "desecrate", key: "desecrate", sideOf: (r: ReturnType<typeof A>) => r.added[0]!.side },
    ];
    for (const k of kinds) for (const side of SIDES) {
      const omen = omenFor(k.kind, side);
      expect(omen, `${k.kind} の ${side} のお告げ`).toBeTruthy();
      let hit = 0;
      for (let s = 1; s <= 40; s++) {
        const r = A(it0, k.key, s, [omen!]);
        if (!r.applied) continue;
        expect(k.sideOf(r), `${omen} seed ${s}`).toBe(side);
        hit++;
      }
      expect(hit, `${omen} が 1 回も打てていない`).toBeGreaterThan(20);
    }
  });

  it("E-50: 無限のエッセンスは筋力・器用さ・知性のうち付いていない系統から等しく 1 つ。全部付いていれば候補なし", () => {
    const amu = { ...freshItem(data, "Gold Amulet", 82), rarity: "magic" as const };
    const key = Object.keys(ESSENCE_KEYS).find((k) => k.startsWith("essence:greater:Amulets/") && isInfiniteEssence(k))!;
    expect(key).toBeTruthy();
    const three = infiniteChoices(data, amu, key);
    expect(three).toHaveLength(3);
    // 等しく: 打った結果が 3 つにほぼ 1/3 ずつ
    const got = new Map<string, number>();
    const N = 900;
    for (let s = 1; s <= N; s++) {
      const r = A(amu, key, s);
      expect(r.applied, r.reason).toBe(true);
      const id = r.added[0]!.modId;
      got.set(id, (got.get(id) ?? 0) + 1);
    }
    expect([...got.keys()].sort()).toEqual(three.map((c) => c.mod.id).sort());
    for (const n of got.values()) expect(Math.abs(n / N - 1 / 3)).toBeLessThan(0.06);
    // 付いている系統は候補から外れる (どの付け方で付いた物も数える = 普通の MOD で塞ぐ)
    const normalOf = (family: string): string => [...data.mods.values()].find((m) => m.id.startsWith("Amulets/") && m.source === "normal" && m.family === family)!.id;
    const fams = three.map((c) => c.mod.family);
    const withOne = A(freshItem(data, "Gold Amulet", 82), forceKey(normalOf(fams[0]!), null, "n"), 1);
    expect(withOne.applied, withOne.reason).toBe(true);
    const two = infiniteChoices(data, withOne.item, key);
    expect(two.map((c) => c.mod.family).sort()).toEqual(fams.slice(1).sort());
    let all: StageItem = { ...withOne.item, rarity: "rare" };
    for (const f of fams.slice(1)) { const r = A(all, forceKey(normalOf(f), null, "n"), 1); expect(r.applied, r.reason).toBe(true); all = r.item; }
    expect(infiniteChoices(data, all, key)).toHaveLength(0);
  });

  it("E-88a: 回して数える表 (錬金) は、付く候補を「数字のある物」か「出なかったが付く」の印で全部持つ。どちらにも無いのは本当に付かない物だけ", () => {
    // 元はグラスピングメイル (オーナー 11-12) だが、E-18c で新品が MOD なしのレアになり錬金を打てない。
    // 白からある首飾り (Gold Amulet。前の Absent Amulet も 12-24 から E-18c でレアから) で見る: 重みのごく小さい MOD は決まった回数では出ないことが多い。それでも付く候補なので印に入る
    // 例は本物の重みに頼らない (12-24 に重み 1 の段が無くなり例が消えた。poe2db の数が載るたびに消えないよう、写しの MOD 1 つの段を 0.001 に)
    const amu0 = freshItem(data, "Gold Amulet", 82);
    const tinyId = amu0.cls.pools.normal.suffixes.find((id) => data.mods.get(id)!.tiers.some((t) => t.ilvl <= 82 && t.weight > 0))!;
    const tinyMod = data.mods.get(tinyId)!;
    const tinyTier = tinyMod.tiers.findIndex((t) => t.ilvl <= 82 && t.weight > 0);
    const mods = new Map(data.mods);
    mods.set(tinyId, { ...tinyMod, tiers: tinyMod.tiers.map((t, i) => (i === tinyTier ? { ...t, weight: 0.001 } : t)) });
    const tinyData = { ...data, mods };
    const amu = freshItem(tinyData, "Gold Amulet", 82);
    expect(amu.rarity).toBe("normal");
    const h = heldOdds(tinyData, amu, "alchemy", [])!;
    expect(h, "Gold Amulet の錬金の表").toBeTruthy();
    const pool = [...amu.cls.pools.normal.prefixes, ...amu.cls.pools.normal.suffixes];
    for (const id of pool) expect(h.byMod.has(id) || !!h.unseen?.has(id), `Gold Amulet の ${id}`).toBe(true);
    expect(h.unseen?.get(tinyId) ?? [], `重み 0.001 にした ${tinyId} の段 ${tinyTier}`).toContain(tinyTier);
    for (const [id, tiers] of h.unseen!) {
      const m = tinyData.mods.get(id)!;
      for (const i of tiers) {
        expect(m.tiers[i]!.weight, `${id} の段 ${i}`).toBeGreaterThan(0);
        expect(h.byMod.get(id)?.tiers.some((t) => t.index === i) ?? false).toBe(false);
      }
    }
    // 本当に付かない物 (段のレベルがアイテムレベルを超える MOD、E-11b) は数字にも印にも無い
    const low = freshItem(data, "Gold Ring", 10);
    const hl = heldOdds(data, low, "alchemy", [])!;
    let never = 0;
    for (const id of [...low.cls.pools.normal.prefixes, ...low.cls.pools.normal.suffixes]) {
      const can = data.mods.get(id)!.tiers.some((t) => t.ilvl <= 10 && t.weight > 0);
      expect(hl.byMod.has(id) || !!hl.unseen?.has(id), `アイテムレベル 10 の指輪の ${id}`).toBe(can);
      if (!can) never++;
    }
    expect(never).toBeGreaterThan(0);
  });

  it("E-66: 勢力のお告げを掛けた骨の発現は、候補 3 つとも勢力の MOD (足りない分だけ一般 MOD)", () => {
    const it0 = rareRing((x) => room(x, "prefix") && room(x, "suffix"));
    expect(Object.keys(FACTION_TAG)).toHaveLength(3);
    for (const [omen, tag] of Object.entries(FACTION_TAG)) {
      let seen = 0;
      for (let s = 1; s <= 200; s++) {
        const bone = A(it0, "desecrate", s, [omen]);
        expect(bone.applied, bone.reason).toBe(true);
        const hidden = allMods(bone.item).find((m) => m.unrevealed)!;
        // その側に出うる勢力の MOD の数 (発現の候補と同じ置き場)
        const can = factionCandidates(data, bone.item, tag).filter((c) => c.side === hidden.side).length;
        const offers = revealOffers(data, bone.item, mulberry32(1000 + s)).first;
        expect(offers).toHaveLength(3);
        const fac = offers.filter((m) => data.mods.get(m.modId)!.tags.includes(tag)).length;
        expect(fac, `${omen} seed ${s} (${hidden.side}、勢力の MOD ${can} 個)`).toBe(Math.min(3, can));
        if (can >= 3) seen++;
      }
      expect(seen, `${omen}: 勢力の MOD が 3 つ以上ある側で 1 回も試せていない`).toBeGreaterThan(0);
    }
  });
});
