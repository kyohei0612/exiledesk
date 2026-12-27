import { beforeAll, describe, expect, it, vi } from "vitest";
import { DEFAULT_PARAMS, evaluateRoutes } from "../src/views/gem-corrupt/model";
import { rowQueryOptions } from "../src/views/gem-corrupt/row-query";

// A-31s ヴァールの天秤の売るソケット: 既定は 5、変えたジェムだけ 2。2 の時は自作で宝飾職人のオーブ (完全) を使わない
describe("売るソケット 5 / 2 (A-31s)", () => {
  const store = new Map<string, string>();
  let gs: typeof import("../src/views/gem-corrupt/gem-sockets");
  const m = { baseGem: 3, gcp: 10, perfectJeweller: 5, vaal: 6, crystal: 12, uncut20: 4 };
  const s = { level21: 500, quality23: 400, finished: 3000 };

  beforeAll(async () => {
    // 5 や形の違う値は覚えに入れない (既定の 5 で開く)
    store.set("exiledesk.gem.sockets", JSON.stringify({ Comet: 2, Arc: 5, Spark: "2" }));
    vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });
    gs = await import("../src/views/gem-corrupt/gem-sockets");
  });

  it("覚えの無いジェムは 5、2 を選んだジェムだけ 2", () => {
    expect(gs.socketsOf("Fireball")).toBe(5);
    expect(gs.socketsOf("Arc")).toBe(5);
    expect(gs.socketsOf("Spark")).toBe(5);
    expect(gs.socketsOf("Comet")).toBe(2);
  });

  it("5 に戻すと覚えの行が消える・売値の行はソケットごとに別", () => {
    gs.setSockets("Fireball", 2);
    expect(JSON.parse(store.get("exiledesk.gem.sockets")!)).toEqual({ Comet: 2, Fireball: 2 });
    expect(gs.saleBookKey("Fireball")).not.toBe(gs.saleBookKey("Fireball", 5));
    gs.setSockets("Fireball", 5);
    expect(JSON.parse(store.get("exiledesk.gem.sockets")!)).toEqual({ Comet: 2 });
    expect(gs.saleBookKey("Fireball")).toBe("Fireball");
  });

  it("渡さなければ 5。2 は自作の 2 つの道だけ宝飾職人の分だけ安い", () => {
    const five = evaluateRoutes(m, s, DEFAULT_PARAMS);
    const two = evaluateRoutes(m, s, DEFAULT_PARAMS, undefined, 2);
    expect(evaluateRoutes(m, s, DEFAULT_PARAMS, undefined, 5)).toEqual(five);
    expect(five.map((r, i) => r.upfront - two[i].upfront)).toEqual([m.perfectJeweller, m.perfectJeweller, 0, 0]); // 道は 4 本 (自作 2・23% を買う・完成品を買う、12-27)
  });

  it("2 は宝飾職人の相場が無くても自作を計算できる (5 は不足)", () => {
    const none = { ...m, perfectJeweller: null };
    expect(evaluateRoutes(none, s, DEFAULT_PARAMS)[0].ok).toBe(false);
    expect(evaluateRoutes(none, s, DEFAULT_PARAMS, undefined, 2)[0].ok).toBe(true);
  });

  it("取引所の条件は選んだソケット以上 (既定 5)", () => {
    for (const k of ["level21", "quality23", "finished"] as const) {
      expect(rowQueryOptions(k, false).socketsMin).toBe(5);
      expect(rowQueryOptions(k, false, 2).socketsMin).toBe(2);
    }
  });
});
