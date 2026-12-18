// M-21c 棚のカードの頭の MOD レベルの帯 (骨・城塞の素材)。要望 c13faa5d、src/views/craft-stage/stage-level-line.ts
// 値はエンジンの物 (古代の骨 = ANCIENT_BONE_FLOOR、印の素材 = minModLevel)。1.0 の表 (CLIENT100=1) の時だけ素材 17 品で見る
import { describe, expect, it } from "vitest";
import { levelLineOf } from "../src/views/craft-stage/stage-level-line";
import { markKeys, markRow } from "../src/services/craft-stage/apply-mark";
import { ANCIENT_BONE_FLOOR } from "../src/services/craft-stage/engine";

describe("M-21c 骨と城塞の素材の MOD レベルの帯", () => {
  it("骨: 古代は下限の黄色の帯、ほかは下限なし", () => {
    expect(levelLineOf("desecrate_ancient")).toMatchObject({ kind: "floor", text: expect.stringContaining(String(ANCIENT_BONE_FLOOR)) });
    for (const k of ["desecrate", "desecrate_gnawed", "desecrate_altered"]) expect(levelLineOf(k)?.kind).toBe("plain");
  });
  it("カレンシー (上級・完全も) はここでは出さない (今までの stageFloor)", () => {
    expect(levelLineOf("exalted_greater")).toBeNull();
    expect(levelLineOf("chaos")).toBeNull();
  });
  it("印の素材: 下限のある物は黄色の帯にその数、無い物・アップグレードは目立たない帯", () => {
    for (const k of markKeys()) {
      const r = markRow(k)!, line = levelLineOf(k)!;
      if (r.mark !== "upgrade" && r.minModLevel != null) expect(line).toMatchObject({ kind: "floor", text: expect.stringContaining(String(r.minModLevel)) });
      else expect(line.kind).toBe("plain");
    }
  });
});
