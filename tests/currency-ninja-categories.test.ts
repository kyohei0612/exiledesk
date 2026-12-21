// カレンシーランキングの見せる分類 = コンテンツごと (A-18、2026-12-21 オーナー 足し 13「おすすめで」)。
// 並び・名前 (「城塞カレンシー」「アッツィリ神殿」)・取引所の全品が 1 か所に入る・ヴェリシウムのルーン・代表の品が取引所にある事を見る。
// 中 (poe.ninja から取る種類) は 15 個のまま (A-10)
import { describe, expect, it } from "vitest";
import exchange from "../src/i18n/currency-exchange.json";
import { NINJA_TYPES, SHOWN_CATEGORIES, isContentGroup, jaShownGroup, shownGroupOf, shownGroupOrder, shownGroupRep } from "../src/views/currency/ninja-categories";

const ITEMS = Object.keys((exchange as { items: Record<string, unknown> }).items);

describe("見せる分類 (A-18)", () => {
  it("並びと名前: カレンシー → コンテンツ → 種類", () => {
    expect(SHOWN_CATEGORIES.map((c) => c.ja)).toEqual([
      "カレンシー", "エッセンス", "デリリウム", "ブリーチ", "アビス", "アッツィリ神殿", "リチュアル", "エクスペディション", "城塞カレンシー",
      "ジェムの原石", "リネージュジェム", "ルーン", "ソウルコア", "アイドル", "フラグメント",
    ]);
    expect(shownGroupOrder("c:Currency")).toBe(0);
    expect(jaShownGroup("c:Fortress")).toBe("城塞カレンシー");
    expect(isContentGroup("c:Breach")).toBe(true);
    expect(isContentGroup("c:Runes")).toBe(false);
    expect(NINJA_TYPES).toHaveLength(15);
  });

  it("取引所の品はみなどれか 1 つに入る", () => {
    expect(ITEMS.filter((n) => shownGroupOf(n) === null)).toEqual([]);
  });

  it("コンテンツで落ちる物はそのコンテンツへ", () => {
    expect(shownGroupOf("Flesh Catalyst")).toBe("c:Breach");
    expect(shownGroupOf("Diluted Liquid Ire")).toBe("c:Delirium");
    expect(shownGroupOf("Raven-Touched Shard")).toBe("c:Delirium");
    expect(shownGroupOf("Preserved Cranium")).toBe("c:Abyss");
    expect(shownGroupOf("Omen of Light")).toBe("c:Abyss");
    expect(shownGroupOf("Omen of Whittling")).toBe("c:Ritual");
    expect(shownGroupOf("Architect's Orb")).toBe("c:Temple");
    expect(shownGroupOf("Verisium")).toBe("c:Expedition");
    expect(shownGroupOf("Perfect Ward Rune")).toBe("c:Expedition");
    expect(shownGroupOf("Iron Rune")).toBe("c:Runes");
    expect(shownGroupOf("Sanguar Thread", "Forgemarks")).toBe("c:Fortress");
    expect(shownGroupOf("Crimson Iron")).toBe("c:Fortress");
  });

  it("代表の品は取引所にある品", () => {
    for (const c of SHOWN_CATEGORIES) expect(ITEMS, c.ja).toContain(shownGroupRep(`c:${c.key}`));
  });
});
