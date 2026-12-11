// シミュの木の札の帯 (12-11): 左の段の札の帯 (layout I15、laneClear) と上の列の札の帯 (layout I15b、colClear・colTopAt) に箱を行かせない計算
import { describe, expect, it } from "vitest";
import { colClear, colTopAt, laneClear, LANE_GAP, TOP_TAG } from "../src/views/simulator/tree/tree-cam-math";

describe("layout I15 左の段の札の帯 (laneClear)", () => {
  it("帯にかかる箱は横に送って帯の右 + 間へ出す", () => {
    const x = laneClear([{ x: 0, y: 0, h: 100 }], { x: 10, y: 0, zoom: 1 }, 50, 1000);
    expect(x).toBe(50 + LANE_GAP);
  });
  it("帯にかからなければ動かさない", () => {
    expect(laneClear([{ x: 0, y: 0, h: 100 }], { x: 80, y: 0, zoom: 1 }, 50, 1000)).toBe(80);
  });
});

describe("layout I15b 上の列の札の帯 (colClear・colTopAt)", () => {
  const vp = { x: 100, y: 10, zoom: 1 };
  it("帯の下に隠れる箱は縦に送り、箱の上の札の上 = 帯の下 + 間にする", () => {
    expect(colClear([{ x: 0, y: 0, h: 100 }], vp, 30, 0, 2000)).toBe(30 + LANE_GAP + TOP_TAG);
  });
  it("帯より下の箱・横に見ている範囲の外の箱・帯が無い時は動かさない", () => {
    expect(colClear([{ x: 0, y: 200, h: 100 }], vp, 30, 0, 2000)).toBe(10);
    expect(colClear([{ x: 0, y: 0, h: 100 }], vp, 30, 5000, 6000)).toBe(10);
    expect(colClear([{ x: 0, y: 0, h: 100 }], vp, 0, 0, 2000)).toBe(10);
  });
  it("上の止め位置は倍率で変わる (帯の高さ + 札のはみ出し + 間)", () => {
    expect(colTopAt(10, 1)).toBe(15 + TOP_TAG + LANE_GAP);
    expect(colTopAt(20, 1.5)).toBeGreaterThan(colTopAt(10, 1));
  });
});
