// Y-44b 本日の訪問者が急に減ったら控える (server/live/src/visit-watch.ts の visitDrop、2027-01-01 オーナー「おけすすめて」)
import { describe, expect, it } from "vitest";
import { visitDrop } from "../server/live/src/visit-watch";

// 相手 = 昨日・一昨日・7 日前 (毎時 50 訪問、7 日前だけ少ない)。真ん中は毎時 50
const flat = (n: number): number[] => Array.from({ length: 24 }, () => n);
const past = [flat(50), flat(55), flat(20)];
/** 毎時 perHour 訪問で k 時間たった時の帯の並び */
const cumOf = (k: number, perHour: number): number[] => Array.from({ length: k + 1 }, (_, i) => i * perHour);

describe("Y-44b 訪問の急な減り", () => {
  it("普通の日は鳴らない (相手とほぼ同じ)", () => {
    for (let k = 0; k <= 23; k++) expect(visitDrop({ today: k * 48, hours: k, cum: cumOf(k, 48), past })).toBeNull();
  });
  it("帯だけ 7 (12-29 の形) は 3 時間目から鳴る", () => {
    expect(visitDrop({ today: 7, hours: 2, cum: [0, 7, 7], past })).toBeNull();
    expect(visitDrop({ today: 7, hours: 3, cum: [0, 7, 7, 7], past })).toMatch(/急に少ない.*150/);
  });
  it("急に半分未満で鳴る (ちょうど半分は鳴らない)", () => {
    expect(visitDrop({ today: 67, hours: 3, cum: [0, 22, 45, 67], past })).toMatch(/急に少ない/);
    expect(visitDrop({ today: 75, hours: 3, cum: [0, 25, 50, 75], past })).toBeNull();
  });
  it("直近 3 時間が 0 件で鳴る", () => {
    const cum = [...cumOf(6, 50), 300, 300, 300];
    expect(visitDrop({ today: 300, hours: 8, cum, past })).toBeNull();
    expect(visitDrop({ today: 300, hours: 9, cum, past })).toMatch(/途切れた.*150/);
  });
  it("数えられない時は鳴る", () => {
    expect(visitDrop({ today: null, hours: 1, cum: [], past })).toMatch(/数えられない/);
  });
});
