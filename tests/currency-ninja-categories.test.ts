// カレンシーランキングの見せる分類 = コンテンツごと (A-18、2026-12-21 オーナー 足し 13「おすすめで」)。
// 並び・名前 (「城塞カレンシー」「アッツィリ神殿」)・取引所の全品が 1 か所に入る・ヴェリシウムのルーン・代表の品が取引所にある事を見る。
// 中 (poe.ninja から取る種類) は 15 個のまま (A-10)
import { describe, expect, it } from "vitest";
import exchange from "../src/i18n/currency-exchange.json";
import { lang } from "../src/i18n/lang";
import { categoryLabel } from "../src/views/currency/currency-ranking-cache";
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

// A-19 Web のランキングは同じ画面: 英語の画面の分類の名前はゲームの取引所の分類の英名 (城塞カレンシーは Conquerors)
describe("Web のランキングの英語の分類名 (A-19)", () => {
  it("どの分類にも英名があり、取引所の名前と同じ", () => {
    lang.value = "en";
    try {
      for (const c of SHOWN_CATEGORIES) expect(categoryLabel(`c:${c.key}`), c.ja).not.toMatch(/^c:|[ぁ-んァ-ヶ一-龠]/);
      expect(categoryLabel("c:Fortress")).toBe("Conquerors");
      expect(categoryLabel("c:Temple")).toBe("Atziri's Temple");
      expect(categoryLabel("c:Lineage")).toBe("Lineage Support Gems");
    } finally {
      lang.value = "ja";
    }
  });
});
