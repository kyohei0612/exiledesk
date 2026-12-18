// 軽蔑の「サフィックス +1 個」の扱いを、エミュレーターと同じ打ち方 (applyCurrency) で見る
// 元は参考動画 2 本のジュエルクラフトの再現 (2026-10-11)。流れのテストは 12-09 に、使わなくなった関数 jpFlow / enFlow は 12-10 に消した
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { freshItem } from "../src/services/craft-stage/run-plan";
import { applyCurrency } from "../src/services/craft-stage/apply-currency";
import { allMods } from "../src/services/craft-stage/stage-core";
import { mulberry32 } from "../src/services/htc/rng";
import type { StageItem, StageMod } from "../src/services/craft-stage/types";

const data = loadPatch();
const has = (ms: readonly StageMod[], id: string): boolean => ms.some((m) => m.modId.endsWith("/" + id));

// 参考動画の流れ (左の消去で侮蔑を外す) の最後までの再現は 12-09 に消した。1.0 で固定になるのは古代の軽蔑だけ (E-73 の 1.0 の行、オーナー 12-09)
/** 軽蔑がプレに「サフィックス +1 個」を付けた品を作り、その MOD を返す */
function contemptOnPrefix(base: string, key: string): { item: StageItem; mod: StageMod } {
  for (let k = 0; k < 2000; k++) {
    let b = applyCurrency(data, freshItem(data, base, 82), "alchemy", mulberry32(k)).item;
    for (let e = 0; e < 3 && allMods(b).length < 4; e++) b = applyCurrency(data, b, "exalt", mulberry32(k * 13 + e)).item;
    if (b.prefixes.length !== 2) continue;
    const c = applyCurrency(data, b, key, mulberry32(k));
    if (!c.applied || !has(c.item.prefixes, "Emotion_CraftedJewelAdditionalSuffixAllowed")) continue;
    return { item: c.item, mod: c.item.prefixes.find((x) => x.modId.endsWith("/Emotion_CraftedJewelAdditionalSuffixAllowed"))! };
  }
  throw new Error(`${key} がプレに当たる ${base} が作れなかった`);
}
const annulKeeps = (item: StageItem): boolean[] =>
  Array.from({ length: 20 }, (_, t) => applyCurrency(data, item, "annul", mulberry32(t), ["OmenofSinistralAnnulment"]))
    .filter((a) => a.applied).map((a) => has(a.item.prefixes, "Emotion_CraftedJewelAdditionalSuffixAllowed"));
describe("1.0 (E-73): 古代の軽蔑の MOD だけフラクチャー扱い", () => {
  it("古代の強力な液化した軽蔑 (時を失ったジュエル) の「サフィックス +1 個」は固定で、左の消去で外せない", () => {
    const { item, mod } = contemptOnPrefix("Time-Lost Sapphire", "emotion:Ancient Potent Liquid Contempt");
    expect(mod.fractured).toBe(true);
    expect(annulKeeps(item).every(Boolean)).toBe(true);
  });
  // 1.0 の行の下 (オーナー 12-11、クライアント 1.0.0.1 の説明文): エミュで打つ時は古代でない強力な液化した軽蔑の物も固定。シミュの数え上げは古代だけのまま (オーナーの確かめ待ち)
  it("古代でない強力な液化した軽蔑 (基本ジュエル) の物も、エミュで打つと固定で、左の消去で外せない", () => {
    const { item, mod } = contemptOnPrefix("Sapphire", "emotion:Potent Liquid Contempt");
    expect(mod.fractured).toBe(true);
    expect(mod.crafted).toBe(true);
    expect(annulKeeps(item).every(Boolean)).toBe(true);
  });
});
