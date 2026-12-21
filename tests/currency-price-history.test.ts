import { describe, expect, it } from "vitest";
import { MIN_DAILY, runPoints, spanPoints, sparkPoints, type PriceHistory } from "../src/views/currency/price-history";

// A-17b 値段の推移: サーバーの貯め (毎時 48 点 / 日ごと) を期間の札ごとに。貯まるまでは 7 日を表の 7 日の線で埋め、ほかの札は効かない
describe("値段の推移の期間 (A-17b)", () => {
  const H = 3_600_000, D = 86_400_000;
  const spark7 = sparkPoints([0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.0, 1.0], 10, 100 * D);

  it("表の 7 日の線 × 今の値段で、最後が今の値段", () => {
    expect(spark7).toHaveLength(8);
    expect(spark7[7]).toEqual({ t: 100 * D, v: 10 });
    expect(spark7[0]!.v).toBeCloseTo(5);
    expect(spark7[0]!.t).toBe(93 * D);
  });

  it("サーバーに無い時は 7 日だけ (表の線)、48 時間・30 日・リーグは効かない", () => {
    const s = spanPoints(null, 1, spark7);
    expect(s["7d"]).toBe(spark7);
    expect(s["48h"]).toBeNull();
    expect(s["30d"]).toBeNull();
    expect(s.league).toBeNull();
  });

  it("毎時の点が 2 つ以上で 48 時間が効き、神建てを表示の通貨に換える。値の無い点は飛ばす", () => {
    const h: PriceHistory = { league: "L", id: "x", hourly: { t0: 0, step: H, v: [1, null, 2] }, daily: null };
    const s = spanPoints(h, 24, spark7);
    expect(s["48h"]).toEqual([{ t: 0, v: 24 }, { t: 2 * H, v: 48 }]);
    expect(s["7d"]).toBe(spark7);
  });

  it(`日ごとが ${MIN_DAILY} 点以上で 7 日・30 日・リーグはサーバーの点`, () => {
    const v = Array.from({ length: 40 }, (_, i) => i + 1);
    const h: PriceHistory = { league: "L", id: "x", hourly: null, daily: { t0: 0, step: D, v } };
    const s = spanPoints(h, 1, spark7);
    expect(s["7d"]).toHaveLength(8);
    expect(s["7d"]![7]!.v).toBe(40);
    expect(s["30d"]).toHaveLength(31);
    expect(s.league).toHaveLength(40);
    expect(runPoints(null, 1)).toEqual([]);
  });
});
