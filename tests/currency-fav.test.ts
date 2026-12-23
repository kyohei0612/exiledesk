import { beforeAll, describe, expect, it, vi } from "vitest";

// A-17c カレンシー相場の ★ お気に入り: 覚える口 (views/currency/currency-fav.ts) は apiId を足した順に 30 まで覚え、形の違う物は黙って落とす
describe("カレンシー相場の ★ お気に入り (A-17c)", () => {
  const store = new Map<string, string>();
  let fav: typeof import("../src/views/currency/currency-fav");

  beforeAll(async () => {
    // 読めない物・重なり・空の字は落とす (読み直しの形)
    store.set("exiledesk.currency.fav", JSON.stringify(["divine", "divine", "", 3, "chaos"]));
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    fav = await import("../src/views/currency/currency-fav");
  });

  it("覚えていた物を形をそろえて読む", () => {
    expect(fav.favs.value).toEqual(["divine", "chaos"]);
    expect(fav.isFav("divine")).toBe(true);
    expect(fav.isFav("mirror")).toBe(false);
  });

  it("★ を付け外すと localStorage にも書く", () => {
    expect(fav.toggleFav("mirror")).toBe("added");
    expect(JSON.parse(store.get("exiledesk.currency.fav")!)).toEqual(["divine", "chaos", "mirror"]);
    expect(fav.toggleFav("divine")).toBe("removed");
    expect(fav.favs.value).toEqual(["chaos", "mirror"]);
  });

  it("30 品を超えては足さない (full)", () => {
    for (let i = 0; fav.favs.value.length < fav.CURRENCY_FAV_MAX; i++) fav.toggleFav(`x${i}`);
    expect(fav.favs.value).toHaveLength(30);
    expect(fav.toggleFav("one-more")).toBe("full");
    expect(fav.isFav("one-more")).toBe(false);
  });

  it("左のカテゴリの「★ お気に入り」の値はゲームの分類と重ならない", () => {
    expect(fav.FAV_CATEGORY).not.toMatch(/^c:/);
    expect(fav.FAV_CATEGORY).not.toBe("all");
  });
});
