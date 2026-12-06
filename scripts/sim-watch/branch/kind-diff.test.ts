// 結果の箱の数えの前と後 (sim-rules-hand A9、スイッチ outsByKind = tree-outs-kind) の突き合わせ。枝の突き合わせ (sweep.ts) と同じ部位 × 枠の形 × 棚の手 × お告げ × ☑ で、
// 手を置く時の数え (planPick の only = possibleOutsOf) を「1 通りずつ仕分け」と「種類ごとに 1 本」で出し、箱の一覧が同じかを見る。違いが 1 つでもあれば落ちる。
// 回し方: node node_modules/vitest/vitest.mjs run -c scripts/sim-watch/branch/kind-diff.config.ts  (BASE=・SHAPE=・KEY=・PART=i/n・LOG=・OUT= は branch と同じ)
import fs from "node:fs";
import { afterAll, describe, expect, it } from "vitest";
import { loadPatch } from "../../../tests/helpers/patch";
import { omenSets } from "../../../tests/step-outcomes-all/sweep";
import { heldOmensOf } from "../../../src/components/for-share/shelf/held-omens";
import { sampleOf } from "../../../src/services/simulator/tree/tree-sample";
import { withTreeTune } from "../../../src/services/simulator/tree/tree-tune";
import { setOutsByKindOff } from "../../../src/services/simulator/tree/tree-outs-kind";
import { isBone } from "../../../src/services/simulator/tree/tree-hands";
import { planPick, shelfKeysOf } from "../../../src/views/simulator/tree/tree-hand-plan";
import { BASES, docOf, shapesOf } from "./sweep";

const data = loadPatch();
const log = (line: string): void => { if (process.env.LOG) fs.appendFileSync(process.env.LOG, `${new Date().toTimeString().slice(0, 5)} [数えの前後] ${line}\n`); };
const [pi, pn] = (process.env.PART ?? "0/1").split("/").map(Number) as [number, number];
const bases = BASES.filter((b, i) => i % pn === pi && (!process.env.BASE || b.includes(process.env.BASE)));
const wantKey = (k: string): boolean => !process.env.KEY || process.env.KEY.split(",").some((x) => (x.endsWith(":") ? k.startsWith(x) : k === x));
type Row = { base: string; shape: string; hand: string; old: string; now: string; oldMs: number; nowMs: number };
const diffs: Row[] = [], slow: Row[] = [];
let hands = 0, same = 0;

/** 箱の一覧を比べられる文字に (並びは見ない) */
const norm = (l: unknown): string => (Array.isArray(l) ? JSON.stringify(l.map((e: { out: string; aim?: { modId: string; tier: number; anyEle?: number; eleOne?: boolean } | null; junkKey?: string }) => `${e.out}:${e.aim ? `${e.aim.modId}/${e.aim.tier}/${e.aim.anyEle ?? ""}/${e.aim.eleOne ? 1 : ""}` : ""}:${e.junkKey ?? ""}`).sort()) : String(l));

afterAll(() => {
  const sum = `部位 ${bases.length} / 置いた手 ${hands} / 同じ ${same} / 違い ${diffs.length}`;
  console.log(`数えの前後: ${sum}`);
  log(`済み ${sum}`);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ sum, diffs, slow: slow.sort((a, b) => b.oldMs - a.oldMs).slice(0, 40) }, null, 1));
});

for (const base of bases) {
  describe(`数えの前後 ${base}`, () => {
    for (const shape of shapesOf()) {
      it(shape, async () => {
        const doc = docOf(data, base, shape);
        if (!doc) return;
        const it0 = sampleOf(data, doc, "start", 1).item;
        const mine: Row[] = [];
        for (const key of shelfKeysOf(data, it0).filter(wantKey)) {
          const can = heldOmensOf(key);
          for (const om of omenSets(key).filter((s) => s.every((x) => can.includes(x)))) {
            for (const none of [false, true]) {
              const hand = `${key} [${om.join("+") || "-"}]${none ? " 狙い無し" : ""}`;
              const run = (off: boolean): { s: string; ms: number } => {
                setOutsByKindOff(off);
                const d = structuredClone(doc), t0 = performance.now();
                try { const p = withTreeTune(d, () => planPick(data, d, "start", it0, key, om, { echo: isBone(key), ...(none ? { hitAims: [] } : {}) }, d.memoAims ?? [])); return { s: `${norm(p.only)}|${p.problem ?? ""}`, ms: performance.now() - t0 }; }
                catch (e) { return { s: `落ちた: ${(e as Error).message.slice(0, 120)}`, ms: performance.now() - t0 }; }
              };
              const a = run(true), b = run(false);
              setOutsByKindOff(false);
              hands++;
              const row = { base, shape, hand, old: a.s, now: b.s, oldMs: Math.round(a.ms), nowMs: Math.round(b.ms) };
              if (a.s === b.s) same++; else mine.push(row);
              if (a.ms > 200) slow.push(row);
            }
          }
          await new Promise((r) => setImmediate(r));
        }
        diffs.push(...mine);
        log(`${base} / ${shape}: 違い ${mine.length}`);
        expect(mine.map((r) => `${r.hand}: ${r.old.slice(0, 200)} → ${r.now.slice(0, 200)}`)).toEqual([]);
      });
    }
  });
}
