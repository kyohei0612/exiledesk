// シミュの木の手の窓: 錬金が無い訳の 1 行 (hand A1c、要望 fb-8afe6ed4・オーナー 12-21「C 案内 1 行」)
import { describe, expect, it } from "vitest";
import { noAlchemyNoteOn, spamLinkOn } from "../src/views/simulator/tree/tree-no-alchemy";

describe("hand A1c 錬金が無い訳の 1 行", () => {
  it("見本がノーマルで何も持っていない時だけ出す", () => {
    expect(noAlchemyNoteOn("normal", null)).toBe(true);
  });
  it("カレンシーを持ったら消す", () => {
    expect(noAlchemyNoteOn("normal", "transmute")).toBe(false);
  });
  it("マジック・レア・見本が無い時は出さない", () => {
    expect(noAlchemyNoteOn("magic", null)).toBe(false);
    expect(noAlchemyNoteOn("rare", null)).toBe(false);
    expect(noAlchemyNoteOn(undefined, null)).toBe(false);
  });
  it("スパムシミュレーターへのリンクは 1 行目が出る時だけ、デイリーの木では出さない", () => {
    expect(spamLinkOn(true, false)).toBe(true);
    expect(spamLinkOn(true, true)).toBe(false);
    expect(spamLinkOn(false, false)).toBe(false);
  });
});
