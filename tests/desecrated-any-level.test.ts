// 冒涜専用の MOD はアイテムレベルを見ない (段は全部 Lv 65 だが、アクト 2 の装備に保存された肋骨で T1 が出る。2026-10-10 要望 + reddit の動画)。
// 噛み切られた骨 (アイテムレベル 64 以下だけ) はアイテムレベルの決まりのまま = 出ない (2026-10-10 オーナー)
import { expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { startFrom } from "../src/services/craft-stage/run-plan";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { revealOffers } from "../src/services/craft-stage/apply-desecrate";
import { mulberry32 } from "../src/services/htc/rng";
import { minIlvlFor, isAnyLevelMod } from "../src/services/craft-stage/tier-rank";
import { GNAWED_MAX_ILVL } from "../src/services/craft-stage/stage-core";
import { forceKey } from "../src/services/craft-stage/apply-force";
import { itemLevelKey } from "../src/services/craft-stage/apply-currency";
import { desecrationOfferProbability } from "../src/vendor/poe2htc/engine/probability";
import { itemBaseFor } from "../src/services/htc/bridge";

const data = loadPatch();
const item = startFrom(data, "Champion Cuirass", 45, { rarity: "rare", mods: [{ mod: "Body_Armours_str/StunThreshold" }, { mod: "Body_Armours_str/LightningResistance" }] } as never, 1);
const exclusiveSeen = (bone: string): boolean => {
  for (let s = 1; s <= 60; s++) {
    const r = applyCurrency(data, item, bone, mulberry32(s));
    expect(r.applied, r.reason).toBe(true);
    if (revealOffers(data, r.item, mulberry32(s + 1000)).first.some((m) => data.mods.get(m.modId)?.source === "desecrated")) return true;
  }
  return false;
};

it("保存された骨: アイテムレベル 45 でも冒涜専用の MOD が候補に出る", () => {
  expect(exclusiveSeen("desecrate")).toBe(true);
});
it("噛み切られた骨: アイテムレベル 45 では冒涜専用の MOD は出ない", () => {
  expect(exclusiveSeen("desecrate_gnawed")).toBe(false);
});

// D47 #1 (オーナー 12-10「ゲームに合わせてくれ」、E-11b の例外・E-63): シミュの適正のアイテムレベル (minIlvlFor) も冒涜専用 MOD を数えない
const owBase = [...data.bases.values()].find((b) => (b.pools.otherworldly?.prefixes.length ?? 0) > 0)!;
const owId = owBase.pools.otherworldly!.prefixes[0];
const desecratedId = [...data.mods.values()].find((m) => m.source === "desecrated" && m.tiers.some((t) => t.ilvl > GNAWED_MAX_ILVL))!.id;
const normalId = "Body_Armours_str/LightningResistance";
const topIlvl = (id: string) => data.mods.get(id)!.tiers.at(-1)!.ilvl;

it("噛み切られた骨の別を入れない根拠: 冒涜専用 MOD の段はアイテムレベル 64 を超えるか 1 (ジュエルの深淵の MOD) だけ", () => {
  const exclusive = [...data.mods.values()].filter((m) => isAnyLevelMod(m) || [...data.bases.values()].some((b) => isAnyLevelMod(m, b)));
  expect(exclusive.length).toBeGreaterThan(0);
  for (const m of exclusive) for (const t of m.tiers) expect(t.ilvl === 1 || t.ilvl > GNAWED_MAX_ILVL, `${m.id} ${t.ilvl}`).toBe(true);
});
it("minIlvlFor: 冒涜専用 MOD は数えない (一般 MOD だけの値、冒涜専用だけなら null)", () => {
  expect(minIlvlFor(data, [{ modId: desecratedId, tier: 1 }])).toBeNull();
  expect(minIlvlFor(data, [{ modId: desecratedId, tier: 1 }, { modId: normalId, tier: 1 }])).toBe(topIlvl(normalId));
  expect(minIlvlFor(data, [{ modId: owId, tier: 1 }], owBase)).toBeNull();
});
it("isAnyLevelMod: 異界の置き場の MOD は部位 (cls) を渡せば出どころが無くても当たる", () => {
  expect(data.mods.get(owId)?.source).toBe("desecrated");
  expect(isAnyLevelMod({ id: owId })).toBe(false);
  expect(isAnyLevelMod({ id: owId }, owBase)).toBe(true);
  expect(isAnyLevelMod({ id: normalId }, owBase)).toBe(false);
});
it("指名 (force: の印 d、シミュの完成の MOD・デイリーの goalBlock の道): 冒涜専用 MOD はアイテムレベル 45 でも T1 が付き、一般 MOD はアイテムレベルを見る", () => {
  const ex = [...data.mods.values()].find((m) => m.id.startsWith("Body_Armours_str/") && m.source === "desecrated" && m.tiers.at(-1)!.ilvl > 45)!;
  const r = applyCurrency(data, item, forceKey(ex.id, "T1", "d"), mulberry32(1));
  expect(r.applied, r.reason).toBe(true);
  const hi = [...data.mods.values()].find((m) => m.id.startsWith("Body_Armours_str/") && m.source === "normal" && m.tiers.at(-1)!.ilvl > 45 && !m.id.endsWith("LightningResistance") && !m.id.endsWith("StunThreshold"))!;
  expect(applyCurrency(data, item, forceKey(hi.id, "T1", "d"), mulberry32(1)).applied).toBe(false);
});

// 監査の回し直し 12-10 の × 2・3 と残り (E-11b「判定は isAnyLevelMod の 1 か所」): 始めの状態の指名・アイテムレベルを下げた時の消し・確率の表も同じ判定
const bodyEx = [...data.mods.values()].find((m) => m.id.startsWith("Body_Armours_str/") && m.source === "desecrated" && m.tiers.at(-1)!.ilvl > 45)!;
const exStart = () => startFrom(data, "Champion Cuirass", 45, { rarity: "rare", mods: [{ mod: bodyEx.id, rank: "T1", desecrated: true }] } as never, 1);
it("始めの状態の指名 (startFrom): 冒涜専用 MOD はアイテムレベル 45 でも T1 が付く", () => {
  expect([...exStart().prefixes, ...exStart().suffixes].map((m) => m.modId)).toContain(bodyEx.id);
});
it("アイテムレベルを下げても冒涜専用 MOD は消えない", () => {
  const r = applyCurrency(data, exStart(), itemLevelKey(10), mulberry32(1));
  expect(r.applied, r.reason).toBe(true);
  expect([...r.item.prefixes, ...r.item.suffixes].map((m) => m.modId)).toContain(bodyEx.id);
});
it("確率の表: 部位の冒涜の置き場・異界の置き場の MOD は全部 isAnyLevelMod に当たる (判定を 1 か所にしても数は変わらない)", () => {
  for (const b of data.bases.values()) {
    for (const id of [...b.pools.desecrated.prefixes, ...b.pools.desecrated.suffixes, ...(b.pools.otherworldly?.prefixes ?? []), ...(b.pools.otherworldly?.suffixes ?? [])]) {
      const m = data.mods.get(id);
      if (m) expect(isAnyLevelMod(m, b), `${b.id} ${id}`).toBe(true);
    }
  }
  const base = itemBaseFor(data, "Champion Cuirass")!;
  const p = (level: number, gnawed = false) => desecrationOfferProbability(data, { base, level, rarity: "rare", prefixes: [], suffixes: [] } as never, bodyEx.id, { gnawed });
  expect(p(45)).toBeGreaterThan(0);
  expect(p(45, true)).toBe(0);
});
