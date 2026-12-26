// _waystone-check-entry.ts — check-waystone.mjs が束ねる入口 (2026-12-26 ジン、E-18g〜E-18j の見張り)。本番と同じ関数・データでウェイストーンに打って数えを返す。比べるのは台本の側
import { revealOffers, unrevealedOf, applyCurrency, baseCatalog, freshItem, useReason, omensAllowedFor, hasQuality, type PatchData, type StageItem } from "../src/services/craft-stage/engine";
import { loadPatchSync } from "./_htc-bridge-entry";
import { applyExtras } from "../src/services/htc/patch";
import tablets from "../src/services/htc/tablet-bases.json";
import waystones from "../src/services/htc/waystone-bases.json";
import { grantsReward, waystoneRewardsOf, waystoneTierOf, WAYSTONE_REWARDS } from "../src/services/craft-stage/apply-waystone";
import { mulberry32 } from "../src/services/craft-stage/engine";

export function run(): Record<string, unknown> {
  type Ex = Parameters<typeof applyExtras>;
  const data: PatchData = applyExtras(loadPatchSync(), { mods: [], items: [] } as unknown as Ex[1], undefined, tablets as unknown as Ex[3], waystones as unknown as Ex[4]);
  const out: Record<string, unknown> = {};
  const emu = baseCatalog(data, false, { waystones: true }).filter((b) => b.cls.startsWith("Waystones_"));
  out.catalog = { withFlag: emu.length, without: baseCatalog(data, false).filter((b) => b.cls.startsWith("Waystones_")).length, tablets: baseCatalog(data, false, { tablets: true }).filter((b) => b.cls.startsWith("Tablets_")).length };
  let seed = 1;
  const hit = (it: StageItem, key: string, omens: string[] = [], hint = {}) => applyCurrency(data, it, key, mulberry32(seed++), omens, hint);
  const t16 = freshItem(data, "Waystone (Tier 16)", 80);
  out.fresh = { rarity: t16.rarity, cls: t16.cls.id, tier: waystoneTierOf(t16), rewards: waystoneRewardsOf(t16), quality: hasQuality(t16) };
  // 打てる / 打てない (白・マジック・レア)
  const magic = hit(t16, "transmute").item;
  const rare = hit(hit(magic, "augment").item, "regal").item;
  const keys = ["transmute", "transmute_greater", "transmute_perfect", "augment", "augment_greater", "regal", "regal_greater", "alchemy", "exalt", "exalt_greater", "exalt_perfect", "chaos", "chaos_greater", "chaos_perfect", "annul", "divine", "fracture", "vaal", "desecrate", "desecrate_ancient", "desecrate_gnawed", "essence_greater_haste", "artificer", "qset:10", "jeweller_lesser", "wisdom", "ancient_infuser"];
  out.reasons = Object.fromEntries(["normal", "magic", "rare"].map((r) => [r, Object.fromEntries(keys.map((k) => [k, useReason(data, r === "normal" ? t16 : r === "magic" ? magic : rare, k) ?? "OK"]))]));
  // レアの満杯まで高貴 → ご褒美の合計
  let full = rare;
  for (let i = 0; i < 6; i++) { const r = hit(full, "exalt"); if (r.applied) full = r.item; }
  out.full = { n: full.prefixes.length + full.suffixes.length, p: full.prefixes.length, s: full.suffixes.length, rewards: waystoneRewardsOf(full), mods: [...full.prefixes, ...full.suffixes].map((m) => m.modId) };
  // カオスのお告げ 4 つ: 1000 回ずつ、付いた MOD にそのご褒美が 0 本・数が同じ・お告げが減る
  const om: Record<string, unknown> = {};
  for (const [o, k] of [["OmenofChaoticRarity", "rarity"], ["OmenofChaoticQuantity", "packSize"], ["OmenofChaoticMonsters", "monsterRarity"], ["OmenofChaoticEffectiveness", "effectiveness"]] as const) {
    let bad = 0, cnt = 0, used = 0, notApplied = 0;
    for (let i = 0; i < 1000; i++) {
      const r = hit(full, "chaos", [o]);
      if (!r.applied) { notApplied++; continue; }
      if (r.omensUsed?.includes(o)) used++;
      const ms = [...r.item.prefixes, ...r.item.suffixes];
      if (ms.length !== 6) cnt++;
      if (ms.some((m) => grantsReward({ id: m.modId }, k))) bad++;
    }
    om[o] = { bad, wrongCount: cnt, used, notApplied, poolLeft: data.bases.get("Waystones_highest")!.pools.normal.prefixes.concat(data.bases.get("Waystones_highest")!.pools.normal.suffixes).filter((id) => !grantsReward({ id }, k)).length };
  }
  out.omens = om;
  // 装備ではお告げが効かず減らない
  const ring0 = freshItem(data, "Gold Ring", 82);
  const ring = hit(hit(hit(ring0, "transmute").item, "augment").item, "regal").item;
  const rr = hit(ring, "chaos", ["OmenofChaoticRarity"]);
  out.ringOmen = { applied: rr.applied, used: rr.omensUsed, removed: rr.removed.length, added: rr.added.length, shelfRing: omensAllowedFor("chaos", ring).filter((x) => x.includes("Chaotic")).length, shelfNoItem: omensAllowedFor("chaos").filter((x) => x.includes("Chaotic")).length, shelfWay: omensAllowedFor("chaos", full).filter((x) => x.includes("Chaotic")).length };
  // ヴァール: 4000 回の割合と形
  const vaal: Record<string, number> = {};
  const t5 = freshItem(data, "Waystone (Tier 5)", 80);
  let r5 = hit(hit(hit(t5, "transmute").item, "augment").item, "regal").item;
  for (let i = 0; i < 3; i++) { const r = hit(r5, "exalt"); if (r.applied) r5 = r.item; }
  for (let i = 0; i < 4000; i++) {
    const r = hit(r5, "vaal");
    const tag = !r.applied ? `skip:${r.reason}` : (r.note ?? "?").replace(/\d+ 本/, "N 本");
    vaal[tag] = (vaal[tag] ?? 0) + 1;
    if (r.applied && !r.item.corrupted) vaal.notCorrupt = (vaal.notCorrupt ?? 0) + 1;
    const n = r.item.prefixes.length + r.item.suffixes.length;
    vaal[`n=${n}`] = (vaal[`n=${n}`] ?? 0) + 1;
    if (r.item.suffixes.length === 0 && r.applied) vaal["suffix0"] = (vaal["suffix0"] ?? 0) + 1;
  }
  out.vaal = { start: { p: r5.prefixes.length, s: r5.suffixes.length }, ...vaal };
  const t1v = hit(hit(freshItem(data, "Waystone (Tier 1)", 80), "transmute").item, "vaal", [], { outcome: "tier_change" });
  out.vaalTier1 = { note: t1v.note, base: t1v.item.base, again: useReason(data, t1v.item, "vaal") };
  // 背骨: レアのウェイストーンに打てて、発現の候補に冒涜のウェイストーン MOD が出る
  const d1 = hit(full, "annul");
  const spine = hit(d1.item, "desecrate");
  const offers: string[] = [];
  if (spine.applied) for (let i = 0; i < 300; i++) { const o = revealOffers(data, spine.item, mulberry32(i + 7)); offers.push(...o.first.map((m) => m.modId)); }
  const rv = spine.applied ? hit(spine.item, "reveal:1") : null;
  out.spine = { applied: spine.applied, reason: spine.reason, hidden: unrevealedOf(spine.item)?.modId, reveal1: rv && { applied: rv.applied, reason: rv.reason, added: rv.added.map((m) => m.modId), rewards: waystoneRewardsOf(rv.item) }, revealed: new Set(offers).size, desecratedSeen: [...new Set(offers)].filter((x) => x.includes("Desecrated_")).length, sample: [...new Set(offers)].slice(0, 3) };
  // 神のオーブはご褒美を変えない
  const dv = hit(full, "divine");
  out.divine = { applied: dv.applied, same: JSON.stringify(waystoneRewardsOf(dv.item)) === JSON.stringify(waystoneRewardsOf(full)) };
  out.rewardKinds = WAYSTONE_REWARDS;
  return out;
}
