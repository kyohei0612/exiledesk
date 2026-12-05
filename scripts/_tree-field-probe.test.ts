/**
 * D-58d の確かめ (11-26、スイッチ dailyField): デイリーの回しの運を「打つ直前の品の場 × 打つ手」で引くと、
 * 冒涜の後に神を 1 手挟んだ木 (11-25 のお題の Ru) と挟まない木 (バナナ) で、同じ場に同じ手で来た時の目 (付いた MOD) が揃うか。
 * 10 人の試走。比べるのは「打つ前の場 × 手 × その人の k 回目」が両方の木にある組で、すぐ下の箱に着いた結果の場 (数値は入れない)。
 * 道筋の鍵 (perBox = true、D-58d) でも同じ数えをして、揃わない組があること (= 前の作りの食い違い) を並べて出す。
 * 木は本番の GET /daily/recipe.json?id=d2026-11-25&name=… の写し (FIELD_DIR に ru.json・banana.json)。錬金のオーブは使わない木。
 * 回し方: FIELD_DIR=<写しの場所> pnpm -s exec vitest run -c scripts/_tree-field-probe.config.ts
 */
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { healRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { fieldKeyOf, itemFieldSig } from "../src/services/simulator/tree/tree-run-field";
import type { StageItem } from "../src/services/craft-stage/types";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const DIR = process.env.FIELD_DIR ?? "progress/sim-fluxrune2";
const N = 10, SEED = 20261125;

const docOf = (name: string): TreeDoc => {
  const raw = JSON.parse((JSON.parse(readFileSync(`${DIR}/${name}.json`, "utf8")) as { recipe: string }).recipe) as Record<string, unknown>;
  return openTree(data, healRecipeV1(raw), { copies: "none" });
};

/** 1 人ごとに「場 × 手 #k → すぐ下の箱の結果の場」 */
function eyes(doc: TreeDoc, perBox: boolean | "field"): Map<string, string>[] {
  const out: Map<string, string>[] = [];
  let seq: { box: string; key: string; sig: string }[] = [];
  const flush = (): void => {
    const m = new Map<string, string>(), seen = new Map<string, number>();
    for (let j = 0; j + 1 < seq.length; j++) {
      const a = seq[j]!, b = seq[j + 1]!;
      const k = (seen.get(a.key) ?? 0) + 1; seen.set(a.key, k);
      if (doc.boxes[b.box]?.parent !== a.box) continue; // すぐ下の箱に着いた時だけ (↩ の輪・やり直しの始めは数えない)
      m.set(`${a.key}#${k}`, b.sig);
    }
    out.push(m); seq = [];
  };
  runTree(data, doc, {
    n: N, seed: SEED, price: () => 1, startCost: 0, perBox,
    onHand: (box: string, item: StageItem) => { seq.push({ box, key: fieldKeyOf(item, doc.boxes[box]?.hand ?? null), sig: itemFieldSig(item) }); },
    onPerson: () => flush(),
  });
  return out;
}

function compare(perBox: boolean | "field"): { both: number; same: number; afterDivine: number; afterDivineSame: number } {
  const ru = eyes(docOf("ru"), perBox), ba = eyes(docOf("banana"), perBox);
  let both = 0, same = 0, afterDivine = 0, afterDivineSame = 0;
  for (let i = 0; i < N; i++) {
    for (const [k, v] of ru[i]!) {
      const w = ba[i]!.get(k);
      if (w === undefined) continue;
      both++; if (v === w) same++;
      if (!k.includes('"desecrate"') && !k.includes('"transmute_perfect"') && !k.includes('"augment') && !k.includes('"regal"')) { afterDivine++; if (v === w) afterDivineSame++; }
    }
  }
  return { both, same, afterDivine, afterDivineSame };
}

it("場の鍵なら神を挟んでも挟まない木と同じ目 (10 人)", () => {
  const f = compare("field"), p = compare(true);
  console.log(`場の鍵 (D-58d): 両方にある組 ${f.both} / 揃った ${f.same}  (冒涜より後の手 ${f.afterDivine} / 揃った ${f.afterDivineSame})`);
  console.log(`道筋の鍵 (D-58d): 両方にある組 ${p.both} / 揃った ${p.same}  (冒涜より後の手 ${p.afterDivine} / 揃った ${p.afterDivineSame})`);
  expect(f.both).toBeGreaterThan(0);
  expect(f.afterDivine).toBeGreaterThan(0);
  expect(f.same).toBe(f.both);
});
