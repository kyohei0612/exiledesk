// ソケットのルーンの効果が 100% 以上でセールの凱旋が +2 サフィ・アストリッドの創造性が +2 クラフト (切り捨て)。
// ルーンシーカーの呼び声の遺産 (ワンド 75%) + 合金の「ソケットのオーグメントの効果 20〜30%」。2026-10-10 Benton の動画、データで数値を確認
import { expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { pinPatch100 } from "./helpers/patch100";
import { startFrom } from "../src/services/craft-stage/run-plan";
import { allMods, limitOf, runeEffectPct } from "../src/services/craft-stage/stage-core";
import { craftedLimitOf } from "../src/services/craft-stage/apply-essence";
import type { StageItem } from "../src/services/craft-stage/types";

const data = loadPatch();
// このファイルは 1.0 の前の値 (ルーンシーカーの呼び声 75%)。1.0 (65%) は tests/patch100-runes-flux.test.ts
pinPatch100(false);
const wandBase = "Acrid Wand";
const wand = (pct: number, runes: string[]): StageItem => {
  // ワンドの熟練工の上限は 1 なので、規格外 (2 ソケット) の物として直に作る
  // 合金の MOD は打って付ける物なので、行を直に置く
  const it = startFrom(data, wandBase, 82, { rarity: "rare" } as never, 1);
  const alloy = { modId: "Wands/PerfectEssence_SoulCore", family: "SoulCore", side: "suffix", tierIndex: 0, tierName: "T1", affix: "", modLevel: 65, values: [pct], ranges: [[20, 30]], textJa: "", textEn: `${pct}% increased effect of Socketed Augment Items`, crafted: true } as never;
  return { ...it, sockets: 2, augments: runes.map((en) => ({ en, ja: en, key: `rune:${en}` })) as never, suffixes: [alloy] };
};

it("遺産 75% + 合金 25% = 100% でサフィックス 5 (+2)", () => {
  const it0 = wand(25, ["Serle's Triumph", "Legacy of Runeseeker's Call"]);
  expect(runeEffectPct(it0)).toBe(100);
  expect(limitOf(it0, "suffix")).toBe(5);
});
it("遺産 75% + 合金 20% = 95% では +1 のまま (切り捨て)", () => {
  expect(limitOf(wand(20, ["Serle's Triumph", "Legacy of Runeseeker's Call"]), "suffix")).toBe(4);
});
it("アストリッドの創造性も 100% でクラフト MOD 3", () => {
  expect(craftedLimitOf(wand(25, ["Astrid's Creativity", "Legacy of Runeseeker's Call"]))).toBe(3);
  expect(allMods(wand(25, ["Astrid's Creativity"])).length).toBeGreaterThan(0);
});

it("E-72: ソウルコアの効き目も合金の効果で伸びる (切り捨て、2026-10-18。13 × 1.6 = 20.8 → 20)", async () => {
  const { scaledAugment } = await import("../src/services/craft-stage/stage-core");
  const it0 = startFrom(data, "Champion Cuirass", 82, { rarity: "rare", sockets: 1, runes: ["Soul Core of Tacati"] } as never, 1);
  const alloy = { modId: "x", family: "SoulCore", side: "suffix", tierIndex: 0, tierName: "T1", affix: "", modLevel: 1, values: [60], ranges: [[60, 60]], textJa: "", textEn: "60% increased effect of Socketed Augment Items", crafted: true } as never;
  const item = { ...it0, suffixes: [alloy] };
  const a = scaledAugment(item, item.augments![0]!);
  expect(a.stats.find((s) => s.id === "base_chaos_damage_resistance_%")?.value).toBe(20);
  expect(a.textEn).toContain("20%");
});
