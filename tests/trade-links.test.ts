/**
 * 取引所で探す URL の条件 (src/services/pob-check/trade-links.ts) と、部位 → 取引所のカテゴリ (src/services/htc/buy-or-craft.ts)。
 * 2026-12-11: 消した pob-build-diff.test.ts・htc-armour.test.ts から Web で使うコードを見る件だけ移した
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { prepareTradeLinks, rareModsSearchQuery, uniqueSearchQuery } from "../src/services/pob-check/trade-links";
import { tradeCategoryOf } from "../src/services/htc/buy-or-craft";
import type { ItemBase } from "../src/vendor/poe2htc/engine/types";
import bases from "../src/vendor/poe2htc/data/base_items.json";
import extra from "../src/services/htc/extra-bases.json";

describe("trade-links (取引所で探す = URL の条件だけ、API は叩かない)", () => {
  it("ユニークは名前 + ベース", () => {
    expect(uniqueSearchQuery({ title: "Mageblood", base: "Utility Belt" })).toMatchObject({ query: { name: { option: "Mageblood" }, type: "Utility Belt" } });
  });
  it("レアの足りない行は取引所の条件の番号に引いて数値を下限に。引けない行は missing", async () => {
    await prepareTradeLinks();
    const r = rareModsSearchQuery("Sapphire Ring", ["+101 to maximum Life", "+58% to Lightning Resistance", "this line does not exist"]);
    expect(r).not.toBeNull();
    expect(r!.missing).toEqual(["this line does not exist"]);
    const q = r!.query as { query: { type: string; stats: Array<{ type: string; value?: { min: number }; filters: Array<{ id: string; value?: { min?: number } }> }> } };
    expect(q.query.type).toBe("Sapphire Ring");
    // 明示の MOD は「普通 / 冒涜 / 固定済み のどれでも」(count 1) の組に。数値はそのまま下限
    const mins = q.query.stats.flatMap((g) => g.filters.map((f) => f.value?.min)).filter((v) => v != null);
    expect(mins).toEqual(expect.arrayContaining([101, 58]));
    expect(rareModsSearchQuery("Sapphire Ring", ["nothing here"])).toBeNull();
  });
});

// 取引所のフィルタ表 (data-cache/trade2-filters-jp.json) は git に入っていない手元の写し。CI では無いので、その時は飛ばす
const FILTERS = "data-cache/trade2-filters-jp.json";
describe("取引所のカテゴリ (buy-or-craft の TRADE_CATEGORY)", () => {
  it.skipIf(!existsSync(FILTERS))("エンジンの全クラスが埋まっていて、取引所の選択肢にある値", () => {
    const raw = JSON.parse(readFileSync(FILTERS, "utf-8")) as unknown;
    const ids = new Set<string>();
    const walk = (x: unknown): void => {
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (x && typeof x === "object") {
        const o = x as Record<string, unknown>;
        if (o.id === "category" && o.option) for (const op of (o.option as { options: Array<{ id: string | null }> }).options) if (op.id) ids.add(op.id);
        Object.values(o).forEach(walk);
      }
    };
    walk(raw);
    type Items = { items: Array<{ category: string }> };
    const cats = new Set([...(bases as unknown as Items).items, ...(extra as unknown as Items).items].map((x) => x.category));
    expect(cats.size).toBeGreaterThanOrEqual(21);
    for (const c of cats) {
      const v = tradeCategoryOf({ category: c } as ItemBase);
      expect(v, c).not.toBeNull();
      expect(ids.has(v!), `${c} → ${v}`).toBe(true);
    }
  });
});
