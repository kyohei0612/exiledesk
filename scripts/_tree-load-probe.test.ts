/**
 * 大きな木の負荷の測り (シミュ部長 sim-tree-load、11-27 オーナー「枠の負荷チェックしないと…軽くする処理施さんとね」)。
 * 木を開く (組み直し)・配置 (枠)・整列・最終チェック・10 人回し・保存の形 (下書き / 共有 URL / 提出) の時間と大きさを区切って出し、
 * 区切りごとに CPU の記録から重い関数の上位を並べる。錬金のオーブは使わない (回すのは木の手のまま)。
 * 回し方: LOAD_TREES=<木の code の txt を ; で> [RUN100=1] pnpm -s exec vitest run -c scripts/_tree-load-probe.config.ts
 *   txt は #recipe= の後ろ (URL のままでも可) か、要望の json (context.treeDraft.code)
 */
import { readFileSync, appendFileSync, writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson, packJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { checkTree } from "../src/services/simulator/tree/tree-check";
import { frameTree, examplesOf, recipeOf } from "../src/services/simulator/tree/tree-frame";
import { placeTree } from "../src/services/simulator/tree/tree-place";
import { EST_H } from "../src/services/simulator/tree/tree-row-tops";
import { toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { toEleSlots } from "../src/services/simulator/tree/tree-ele-slot";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const data = loadPatch();
const LOG = process.env.LOAD_LOG ?? "C:/Users/kyohei/ExileDesk/progress/sim-tree-load-run.log";
const OUT = process.env.LOAD_OUT ?? "C:/Users/kyohei/ExileDesk/progress/sim-tree-load-result.md";
const log = (s: string): void => appendFileSync(LOG, `${new Date().toISOString().slice(11, 19)} ${s}\n`);
const lines: string[] = [];
const say = (s: string): void => { lines.push(s); console.log(s); };

function codeOf(path: string): string {
  const t = readFileSync(path, "utf8").trim();
  if (t.startsWith("{")) return (JSON.parse(t) as { context: { treeDraft: { code: string } } }).context.treeDraft.code;
  const m = /#recipe=([A-Za-z0-9_-]+)/.exec(t);
  return m ? m[1]! : t;
}

type Node = { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; hitCount: number; children?: number[] };
const session = new Session();
async function profiled<T>(label: string, f: () => T): Promise<T> {
  await session.post("Profiler.enable");
  await session.post("Profiler.setSamplingInterval", { interval: 200 });
  await session.post("Profiler.start");
  const t0 = performance.now();
  const v = f();
  const ms = performance.now() - t0;
  const { profile } = (await session.post("Profiler.stop")) as unknown as { profile: { nodes: Node[]; samples: number[] } };
  // 自分の時間 (self) の上位と、木の部品ごとの合計 (ファイル単位)
  const self = new Map<string, number>(), byFile = new Map<string, number>();
  const total = profile.nodes.reduce((s, n) => s + n.hitCount, 0) || 1;
  for (const n of profile.nodes) {
    const file = n.callFrame.url.replace(/^.*\/src\//, "src/").replace(/\?.*$/, "") || "(native)";
    const k = `${n.callFrame.functionName || "(anon)"} ${file}:${n.callFrame.lineNumber + 1}`;
    self.set(k, (self.get(k) ?? 0) + n.hitCount);
    byFile.set(file, (byFile.get(file) ?? 0) + n.hitCount);
  }
  say(`\n### ${label}: ${ms.toFixed(0)} ms`);
  say(`- 自分の時間の上位: ${[...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, c]) => `${k} ${(c / total * 100).toFixed(1)}%`).join(" / ")}`);
  // 呼び出しの合計 (子の時間込み、同じ関数が 1 本の流れに 2 度出ても 1 回だけ数える)
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map<number, number>();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const incl = new Map<string, number>();
  const keyOf = (n: Node): string => `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.replace(/^.*\/src\//, "src/").replace(/\?.*$/, "")}:${n.callFrame.lineNumber + 1}`;
  for (const n of profile.nodes) {
    if (!n.hitCount) continue;
    const seen = new Set<string>();
    for (let x: Node | undefined = n; x; x = byId.get(parent.get(x.id) ?? -1)) { const k = keyOf(x); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) ?? 0) + n.hitCount); } }
  }
  say(`- 合計 (子込み) の上位: ${[...incl].filter(([k]) => k.includes("src/")).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, c]) => `${k} ${(c / total * 100).toFixed(0)}%`).join(" / ")}`);
  say(`- ファイルごと:${[...byFile].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, c]) => `${k} ${(c / total * 100).toFixed(1)}%`).join(" / ")}`);
  log(`${label} 済み ${ms.toFixed(0)} ms`);
  return v;
}
const kb = (s: string): string => `${(s.length / 1024).toFixed(1)} KB`;

it("大きな木の負荷", async () => {
  session.connect();
  const paths = (process.env.LOAD_TREES ?? "").split(";").filter(Boolean);
  for (const path of paths) {
    const name = path.replace(/^.*[\\/]/, "");
    say(`\n## ${name}`);
    log(`${name} 開始`);
    const code = codeOf(path);
    const p = (await unpackJson(code)) as { t: unknown };
    const saved = migrateTreeDoc(p.t)!.doc;
    say(`- 共有の code ${kb(code)} / 打ち方 ${saved.picks?.length ?? 0} 手 / 写し (built) ${saved.built ? "あり" : "なし"}`);
    const doc = await profiled("組み直し (開く)", () => openTree(data, saved, { copies: "none" }));
    const boxes = Object.keys(doc.boxes).length;
    say(`- 箱 ${boxes} 個 / 木の JSON ${kb(JSON.stringify(doc))}`);
    await profiled("配置 (枠 frameTree)", () => frameTree(data, doc));
    await profiled("配置 2 回目 (覚えが効くか)", () => frameTree(data, doc));
    await profiled("整列 (placeTree、箱の高さは見込み EST_H。前の tidy は 12-03 に消した)", () => placeTree(doc, () => EST_H));
    // 保存の形
    await profiled("例のアイテム (examplesOf)", () => examplesOf(data, doc));
    const rec = await profiled("保存の形 (recipeOf、写し込み)", () => recipeOf(data, doc));
    const t0 = performance.now();
    const withBuilt = await packJson({ v: 2, n: "", t: rec });
    const t1 = performance.now();
    const noBuilt = await packJson({ v: 2, n: "", t: recipeOf(data, doc, false) });
    const t2 = performance.now();
    say(`- 共有 URL の code: 写し込み ${kb(withBuilt)} (${(t1 - t0).toFixed(0)} ms) / 写し無し ${kb(noBuilt)} (recipeOf 込み ${(t2 - t1).toFixed(0)} ms)。16,500 字を超えると下書き・共有のたびに 2 回作る`);
    const sendTree = JSON.stringify(toEleSlots(toRecipeV1(doc)));
    const { examples: _e, built: _b, ...bz } = doc;
    const builtZ = await packJson(bz);
    say(`- 提出の木: 打ち方 ${kb(sendTree)} + 組み上がった写し builtZ ${kb(builtZ)} = ${kb(sendTree + builtZ)} (保存の写し built の JSON ${kb(JSON.stringify(rec.built ?? {}))})`);
    await profiled("最終チェック (checkTree)", () => checkTree(data, doc));
    const r10 = await profiled("10 人回し", () => runTree(data, doc, { n: 10, seed: 1, price: () => 1, startCost: 0 }));
    const hands = Object.values(r10.uses).reduce((s, x) => s + x, 0);
    say(`- 10 人: 1 人あたり使った物 ${hands.toFixed(0)} 個 (手の数の目安)、完成 ${r10.finished} / 作り直し 1 人 ${r10.restarts.toFixed(1)} 回`);
    if (process.env.RUN100) {
      const r = await profiled("100 人回し", () => runTree(data, doc, { n: 100, seed: 1, price: () => 1, startCost: 0 }));
      say(`- 100 人: 完成 ${r.finished}`);
    }
    log(`${name} 済み`);
  }
  writeFileSync(OUT, lines.join("\n") + "\n");
  session.disconnect();
});
