// カレンシーランキングの分類 = poe.ninja の 15 個 (A-18、2026-12-21 オーナー 足し 12)。
// 並び・名前 (Forgemarks &… は「城塞カレンシー」)・取引所の全品の振り分け・代表の品が取引所にある事を見る。
// 数の照らし: poe.ninja の Currency 53・SoulCores 52・Essences 82 (12-21 に取った写しの品を取引所の分類で数えた物)
import { describe, expect, it } from "vitest";
import exchange from "../src/i18n/currency-exchange.json";
import { NINJA_CATEGORIES, jaNinjaGroup, ninjaGroupOf, ninjaGroupOrder, ninjaGroupRep } from "../src/views/currency/ninja-categories";

const ITEMS = Object.keys((exchange as { items: Record<string, unknown> }).items);

describe("poe.ninja の 15 分類 (A-18)", () => {
  it("並びと名前が poe.ninja の左の一覧と同じ", () => {
    expect(NINJA_CATEGORIES.map((c) => c.ja)).toEqual([
      "カレンシー", "フラグメント", "アビサルボーン", "ジェムの原石", "リネージュジェム", "エッセンス", "ソウルコア", "アイドル",
      "ルーン", "お告げ", "エクスペディション", "液化した感情", "カタリスト", "ヴェリシウム", "城塞カレンシー",
    ]);
    expect(ninjaGroupOrder("n:Currency")).toBe(0);
    expect(jaNinjaGroup("n:Forgemarks")).toBe("城塞カレンシー");
    expect(ninjaGroupOrder("x:Currency")).toBe(-1);
  });

  it("取引所の品はみな 15 分類のどれかに入る", () => {
    expect(ITEMS.filter((n) => ninjaGroupOf(n) === null)).toEqual([]);
  });

  it("poe.ninja と数が合う分類", () => {
    const count = (id: string): number => ITEMS.filter((n) => ninjaGroupOf(n) === id).length;
    expect(count("n:Currency")).toBe(53);
    expect(count("n:SoulCores")).toBe(52);
    expect(count("n:Essences")).toBe(82);
  });

  it("取引所に無い城塞の品 (Sanguar) とソウルコアに入る欠片", () => {
    expect(ninjaGroupOf("Sanguar Thread")).toBe("n:Forgemarks");
    expect(ninjaGroupOf("Crimson Iron")).toBe("n:Forgemarks");
    expect(ninjaGroupOf("Raven-Touched Shard")).toBe("n:SoulCores");
    expect(ninjaGroupOf("Omen of Light")).toBe("n:Ritual");
  });

  it("代表の品は取引所にある品", () => {
    for (const c of NINJA_CATEGORIES) expect(ITEMS, c.ja).toContain(ninjaGroupRep(`n:${c.id}`));
  });
});
