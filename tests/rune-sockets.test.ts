/**
 * ソケットの特別な MOD のルーン (コルの狩り = マークスマン / カトラの陰鬱 = 腐敗 など、2026-10-03)。
 * 差せる部位・穴の数・代・プールへの足し方・貼り付けからの狙い (src/services/htc/sockets.ts・paste.ts、vendor の runes.ts)。
 * 特別な MOD の重みはクライアントのデータに無いのでエンジンの仮の値 (1000)。
 * 2026-12-11: 消した htc-armour.test.ts から Web で使うコードを見る件だけ移した (計算機の画面だけの件は無し)
 */
import { describe, expect, it } from "vitest";
import { loadPatch } from "./helpers/patch";
import { itemBaseFor } from "../src/services/htc/bridge";
import { withRunes } from "../src/vendor/poe2htc/engine/runes";
import {
  NO_SOCKET, SOCKET_RUNES, SPECIAL_RUNE_ON_SCREEN, effectiveSocket, poolRuneIds, requiredRunes, socketBlock, socketCostOf,
  socketRunesFor, socketsNeeded, withRequired, type SocketPick,
} from "../src/services/htc/sockets";
import { parseJaItem, targetsFor } from "../src/services/htc/paste";
import { fillHashes, jaOfMod } from "../src/services/htc/mod-text";
import { tierDisplayRanges } from "../src/services/mods/stat-scale";
import type { ItemBase } from "../src/vendor/poe2htc/engine/types";
import type { Prices } from "../src/vendor/poe2htc/optimizer/cost";
import extra from "../src/services/htc/extra-bases.json";

const data = loadPatch();
const KOLR = "kolrs-hunt";
const PS = "Gloves_dex/Rune_marksman_ProjectileSpeed";

describe("ソケット: 特別な MOD のルーン", () => {
  const pick = (p: Partial<SocketPick>): SocketPick => ({ ...NO_SOCKET, ...p });
  it("6 種ともソケットバウンド、差せる部位はエンジンのルーンの表", () => {
    const sp = SOCKET_RUNES.filter((r) => r.pool);
    expect(sp.map((r) => r.key).sort()).toEqual(["katla", "kolr", "medved", "thrud", "uhtred", "vorana"]);
    expect(sp.every((r) => r.bound && !r.corruptOk)).toBe(true);
    expect(sp.find((r) => r.key === "kolr")!.categories).toEqual(["Gloves"]);
    expect(sp.find((r) => r.key === "kolr")!.effect).toContain("マークスマン");
  });
  it("2 ソケットに コル + カトラ + セール は穴が足りない / コル + アストリッドは 2 つ使う", () => {
    const kk = pick({ kolr: true, katla: true });
    expect(socketsNeeded(kk)).toBe(2);
    expect(socketBlock("Gloves", false, kk, "serle")).toContain("穴が足りない");
    expect(socketBlock("Gloves", false, pick({ kolr: true, serle: true }), "katla")).toContain("穴が足りない");
    // 1.0 でアストリッドはソケットバウンド (E-77a、置き換えられない) なので、コルと別の穴が要る
    const ka = pick({ kolr: true, astrid: true });
    expect(socketsNeeded(ka)).toBe(2);
    expect(socketBlock("Gloves", false, pick({ kolr: true }), "astrid")).toBeNull();
    expect(socketBlock("Gloves", false, pick({ kolr: true, astrid: true }), "serle")).toContain("穴が足りない");
  });
  it("盾・指輪には差せず、コルは兜にも差せない。画面には差せる部位ごとのルーンが出る (2026-10-04 に手袋から全部位へ)", () => {
    expect(socketBlock("Shields", false, NO_SOCKET, "kolr")).toContain("差せない");
    expect(socketBlock("Rings", false, NO_SOCKET, "kolr")).not.toBeNull();
    expect(socketBlock("Helmets", false, NO_SOCKET, "kolr")).toContain("差せない");
    expect(effectiveSocket("Shields", false, pick({ kolr: true })).kolr).toBeUndefined();
    expect(socketRunesFor("Gloves").map((r) => r.key)).toEqual(["astrid", "serle", "kolr", "katla"]);
    expect(socketRunesFor("Helmets").map((r) => r.key)).toEqual(["astrid", "serle", "vorana"]);
    expect(socketRunesFor("Body_Armours").map((r) => r.key)).toEqual(["astrid", "serle", "medved"]);
    expect(socketRunesFor("Boots").map((r) => r.key)).toEqual(["astrid", "serle", "uhtred"]);
    expect(socketRunesFor("Spears").map((r) => r.key)).toEqual(["astrid", "serle", "thrud"]);
    expect(socketRunesFor("Shields").map((r) => r.key)).toEqual(["astrid", "serle"]);
    for (const c of ["Gloves", "Helmets", "Body_Armours", "Boots", "Wands", "Bows", "Quarterstaves"]) expect(SPECIAL_RUNE_ON_SCREEN.has(c), c).toBe(true);
  });
  it("狙いに特別な MOD があれば、そのルーンは差したまま (外せない)", () => {
    const req = requiredRunes(data, [PS, "Gloves_dex/IncreasedLife"]);
    expect(req).toEqual(["kolr"]);
    const on = effectiveSocket("Gloves", false, withRequired(NO_SOCKET, req));
    expect(on.kolr).toBe(true);
    expect(poolRuneIds(on)).toEqual([KOLR]);
  });
  it("代はルーンの相場 (rune:<id>)、規格外 (2 ソケット) なら熟練工のオーブは要らない。相場に無ければ作れない扱い", () => {
    const p = { currency: { "rune:kolrs-hunt": 30, artificer: 1 }, omens: {} } as unknown as Prices;
    const c = socketCostOf(p, pick({ kolr: true }));
    expect(c.total).toBe(30);
    expect(c.lines.length).toBe(1);
    expect(socketCostOf({ currency: {}, omens: {} } as unknown as Prices, pick({ katla: true })).total).toBe(Infinity);
  });
  it("withRunes でマークスマンの MOD が高貴・カオスのプールに入る (差さなければ入らない)", () => {
    const raw = itemBaseFor(data, "Barbed Bracers")!;
    const cls: ItemBase = withRunes(raw, [KOLR]);
    expect(raw.pools.normal.prefixes).not.toContain(PS);
    expect(cls.pools.normal.prefixes).toContain(PS);
    expect(cls.pools.normal.prefixes.length).toBe(raw.pools.normal.prefixes.length + raw.pools.rune![KOLR]!.prefixes.length);
  });
});

describe("貼り付け: ルーンの MOD は「そのルーンを差したまま作る」狙いに", () => {
  it("手袋の投射物速度 (コル) は狙いに入り、狙いからコルが要ると分かる", () => {
    const m = data.mods.get(PS)!;
    const t = m.tiers[m.tiers.length - 1]!;
    const line = fillHashes(jaOfMod(m), tierDisplayRanges(t).map(([lo]) => [lo!, lo!]));
    const text = [
      "アイテムクラス: 手袋",
      "レアリティ: レア",
      "テストの手",
      (extra as unknown as { baseInfo: Record<string, { ja: string }> }).baseInfo["Barbed Bracers"]?.ja ?? "Barbed Bracers",
      "--------",
      "アイテムレベル: 82",
      "--------",
      line.replace(/[()]/g, "").replace(/(\d+)-\1/, "$1"),
    ].join("\n");
    const item = parseJaItem(text);
    expect(item.baseType).toBe("Barbed Bracers");
    const got = targetsFor(data, item);
    expect(got.targets.map((x) => x.modId)).toContain(PS);
    expect(requiredRunes(data, got.targets.map((x) => x.modId))).toEqual(["kolr"]);
  });
});
