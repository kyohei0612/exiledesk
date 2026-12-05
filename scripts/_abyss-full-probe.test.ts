/**
 * アビスのエッセンスのフルチェック (11-27 sim-abyss-full) の読み台本。tests/ の自動テストには入れない。
 * 木の code (#recipe= の後ろ) のファイルを読み、組み直して最終チェック (checkTree) を回し、
 * frameMix (中身の違う形が着く) の箱ごとに、着く形の数と、その箱の下の手が各形で打てるか (cantUse / frameMiss) を出す。
 * 回し方: ABYSS_CODES=<code のファイル;…> pnpm -s exec vitest run -c scripts/_abyss-full-probe.config.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { checkTree, blocksRun } from "../src/services/simulator/tree/tree-check";
import { frameIssues } from "../src/services/simulator/tree/tree-frame-check";
import { frameOfDoc } from "../src/services/simulator/tree/tree-frame";
import { runTree } from "../src/services/simulator/tree/tree-run";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const FILES = (process.env.ABYSS_CODES ?? "").split(";").filter(Boolean);
const OUT = process.env.ABYSS_OUT ?? "progress/abyss-probe.json";

it("frameMix の箱の読み", async () => {
  const res: unknown[] = [];
  for (const f of FILES) {
    const code = readFileSync(f, "utf8").trim().replace(/^.*#recipe=/, "");
    const p = (await unpackJson(code)) as { v: number; n: string; t: TreeDoc };
    const src = migrateTreeDoc(p.t)!.doc;
    const dbg: Record<string, unknown> = {};
    (globalThis as unknown as { __mixDbg?: (o: string, x: unknown) => void }).__mixDbg = (o, x) => { dbg[o] = x; };
    const doc = openTree(data, src, { copies: "none" });
    const issues = checkTree(data, doc);
    const txt = (m: { modId: string; tierIndex?: number; side?: string; fractured?: boolean; unrevealed?: unknown }) => `${m.side?.[0] ?? ""}:${m.modId}${m.fractured ? "✦" : ""}${m.unrevealed ? "(未)" : ""}`;
    const itemTxt = (it: { prefixes: Parameters<typeof txt>[0][]; suffixes: Parameters<typeof txt>[0][] }) => [...it.prefixes, ...it.suffixes].map(txt).join(" , ");
    const mixShow = Object.fromEntries(Object.entries(dbg).map(([o, x]) => { const y = x as { from: Parameters<typeof itemTxt>[0]; all: { k: string; item: Parameters<typeof itemTxt>[0]; aimed: string[]; p: number }[] }; return [o, { from: itemTxt(y.from), all: y.all.map((a) => ({ k: a.k, item: itemTxt(a.item), aimed: a.aimed, p: a.p })) }]; }));
    const fi = frameIssues(data, doc);
    const mix = fi.filter((x) => x.kind === "frameMix").map((x) => x.boxId);
    const byBox = (id: string) => fi.filter((x) => x.boxId === id && x.kind !== "frameMix").map((x) => `${x.kind}: ${x.text}`);
    const boxes = mix.map((id) => {
      const b = doc.boxes[id]!;
      return { id, out: b.out, hand: b.hand?.currency ?? null, omens: b.hand?.omens ?? null, back: b.back ?? null, split: !!b.split, parent: b.parent, parentHand: doc.boxes[b.parent ?? ""]?.hand?.currency ?? null, parentOmens: doc.boxes[b.parent ?? ""]?.hand?.omens ?? null, junkKey: b.junkKey ?? null, other: byBox(id) };
    });
    const fr = frameOfDoc(data, doc), trouble = (o: string): string[] => [...fr.miss.filter((m) => m.box === o || m.from === o).map((m) => `miss:${m.out}`), ...fr.cant.filter((c) => c.box === o || c.from === o).map((c) => `cant:${c.why}`)];
    const hurt = mix.filter((id) => trouble(id).length).map((id) => `${id}:${trouble(id).join("/")}`);
    const run = runTree(data, doc, { n: 10, seed: 20261127, price: () => 1, startCost: 0 });
    const runSum = { done: (run as unknown as { done?: number }).done, stuck: run.stuck, stuckAt: run.stuckAt, failed: run.failed, stuckMix: Object.keys(run.stuckAt).filter((k) => mix.includes(k)), why: Object.fromEntries(Object.entries(run.stuckWhy).map(([k, w]) => [k, { reason: w.reason, short: w.short, from: w.from, to: w.to, diff: w.diff, backs: w.backs, moved: w.moved, item: [...w.item.prefixes, ...w.item.suffixes].map((m) => `${m.side[0]}:${m.modId.split("/")[1]}${m.unrevealed ? "(未)" : ""}${m.desecrated ? "(冒)" : ""}`).join(" ") }])) };
    const kinds: Record<string, number> = {};
    for (const x of issues) kinds[x.kind + (blocksRun(x.kind) ? "(止め)" : "")] = (kinds[x.kind + (blocksRun(x.kind) ? "(止め)" : "")] ?? 0) + 1;
    res.push({ file: f, name: p.n, boxes: Object.keys(doc.boxes).length, kinds, hurt, runSum, open: issues.filter((x) => x.kind === "open").map((x) => { const b = doc.boxes[x.boxId]!, pb = doc.boxes[b.parent ?? ""]; return { id: b.id, out: b.out, key: b.junkKey, parent: b.parent, ph: pb?.hand?.currency, pom: pb?.hand?.omens, paim: pb?.aim?.modId, text: x.text }; }), mixed: boxes, mixShow, memoAims: doc.memoAims, goal: (doc as unknown as { goal?: unknown }).goal, hands: Object.fromEntries([...new Set(boxes.map((b) => b.parent))].map((pid) => [pid, { hand: doc.boxes[pid ?? ""]?.hand, aim: doc.boxes[pid ?? ""]?.aim, out: doc.boxes[pid ?? ""]?.out, parent: doc.boxes[pid ?? ""]?.parent }])) });
  }
  writeFileSync(OUT, JSON.stringify(res, null, 1));
});
