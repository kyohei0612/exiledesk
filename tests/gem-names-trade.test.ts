// ジェムの日本語名はトレードに合わせる (2026-12-25 ジン、オーナー「トレード優先で合わせて欲しい」「テスト足して」)。
// トレードの写し (data-cache/trade2-items.json = en、trade2-items-jp.json = jp の data/items) がある時だけ見る (data-cache は git の外。無い PC では飛ばす)。
// スキルの表示名 (skills-ja-client.json) はジェムの名前と別の訳 (アークメイジ / アーチメイジ、skills-ja.ts がジェムの名前を先に引く) なので見ない。
// 並びは使わない: トレードの英語にあるジェムなら、うちの表の日本語名がトレードの日本語の一覧にあること。違えば src/i18n/gem-names-trade-ja.json に足して台本を回す
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import gemsClient from "../src/i18n/gems-client.json";
import gemHoverJa from "../src/i18n/gem-hover-ja.json";
import itemsJa from "../src/i18n/items-ja-client.json";
import tradeFix from "../src/i18n/gem-names-trade-ja.json";

const EN = "data-cache/trade2-items.json", JP = "data-cache/trade2-items-jp.json";
const has = existsSync(EN) && existsSync(JP);
const gemsOf = (p: string): Set<string> => {
  const j = JSON.parse(readFileSync(p, "utf8")) as { result: Array<{ id: string; entries: Array<{ type?: string; name?: string }> }> };
  return new Set(j.result.find((c) => c.id === "gem")!.entries.map((e) => e.type ?? e.name ?? ""));
};

describe.skipIf(!has)("ジェムの日本語名 = トレードの名前", () => {
  const en = has ? gemsOf(EN) : new Set<string>(), jp = has ? gemsOf(JP) : new Set<string>();
  const names = (tradeFix as { names: Record<string, { trade: string; client: string }> }).names;
  const tables: Array<[string, Array<[string, string]>]> = [
    ["gems-client.json", (gemsClient as Array<{ en: string; ja: string }>).map((g) => [g.en, g.ja])],
    ["gem-hover-ja.json", Object.entries(gemHoverJa as Record<string, { n?: string }>).flatMap(([k, v]): Array<[string, string]> => (v?.n ? [[k, v.n]] : []))],
    ["items-ja-client.json", Object.entries(itemsJa as Record<string, string>)],
  ];
  for (const [file, rows] of tables) {
    it(`${file}: トレードにあるジェムの日本語名がトレードと同じ`, () => {
      const bad = rows.filter(([e, j]) => en.has(e) && !jp.has(j)).map(([e, j]) => `${e}「${j}」`);
      expect(bad).toEqual([]);
    });
  }
  it("上書きの表の名前はトレードにある (クライアントの名前とは違う)", () => {
    for (const [e, v] of Object.entries(names)) {
      expect(en.has(e)).toBe(true);
      expect(jp.has(v.trade)).toBe(true);
      expect(v.trade).not.toBe(v.client);
    }
  });
});
