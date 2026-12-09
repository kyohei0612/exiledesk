/**
 * _tree-100-probe.test.ts — 1.0 の決まり (patch100a) で木の形・止まり・費用がどう変わるかを洗う中身 (シミュ部長 12-09、ブラック 266 の頼み)。自動テストではない (tests/ に入れない)。
 * 呼ぶのは scripts/tree-100-sweep.mjs だけ。PATCH100=0 / 1 を替えて 2 回呼び、比べは呼ぶ側。
 * 木の読みと開き方は tree-drift-guard.probe と同じ (共有 URL と同じ組み直しの道 openTree、100 人 = 25 人 × 種 1〜4)。
 * 入力 T100_TREES (";" 区切りのパス)、出力 T100_OUT (JSON)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { unsetBoxes } from "../src/services/simulator/tree/tree-unset";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);

async function savedOf(path: string): Promise<TreeDoc | null> {
  const t = readFileSync(path, "utf8").trim();
  let code: string | null = null;
  if (t.startsWith("{")) {
    const j = JSON.parse(t) as { recipe?: unknown; context?: { treeDraft?: { code?: unknown } } };
    if (typeof j.recipe === "string") return migrateTreeDoc(JSON.parse(j.recipe))?.doc ?? null;
    if (j.recipe && typeof j.recipe === "object") return migrateTreeDoc(j.recipe)?.doc ?? null;
    if (typeof j.context?.treeDraft?.code === "string") code = j.context.treeDraft.code;
  } else code = /#recipe=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? t;
  if (!code) return null;
  return migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
}

it("1.0 の決まりで木を洗う", async () => {
  const data = loadPatch();
  const rows: unknown[] = [];
  for (const path of (process.env.T100_TREES ?? "").split(";").filter(Boolean)) {
    const name = path.replace(/^.*data-cache[\\/]/, "").replace(/\\/g, "/");
    const t0 = performance.now();
    try {
      const saved = await savedOf(path);
      if (!saved) { rows.push({ name, skip: "読めない" }); continue; }
      const { built: _b, oldBuilt: _o, builtZ: _z, dailyPast: _p, ...src } = saved;
      const d = openTree(data, src as TreeDoc, { copies: "none" });
      await new Promise((ok) => setTimeout(ok, 0));
      const r = { finished: 0, stuck: 0, capped: 0, failed: 0, cost: 0 };
      const stuckAt: Record<string, number> = {};
      const why: Record<string, string> = {};
      for (let seed = 1; seed <= 4; seed++) {
        await new Promise((ok) => setTimeout(ok, 0));
        const x = runTree(data, d, { n: 25, seed, price: () => 1, startCost: 0 });
        r.finished += x.finished; r.stuck += x.stuck; r.capped += x.capped; r.failed += x.failed;
        r.cost += x.persons.reduce((s, p) => s + p.cost, 0);
        for (const [k, v] of Object.entries(x.stuckAt)) stuckAt[k] = (stuckAt[k] ?? 0) + v;
        for (const [k, v] of Object.entries(x.stuckWhy)) why[k] ??= (v.short ?? v.reason ?? "").slice(0, 120);
      }
      const ids = Object.keys(d.boxes).sort();
      const kinds = ids.map((id) => { const h = d.boxes[id].hand; return `${id}:${h ? [h.currency, ...h.omens].join("+") : "-"}`; });
      rows.push({
        name, boxes: ids.length, unset: unsetBoxes(d).length, ...r, perItem: r.finished ? r.cost / r.finished : null,
        stuckAt, why, kinds, ms: Math.round(performance.now() - t0),
      });
    } catch (e) { rows.push({ name, error: String((e as Error)?.stack ?? e).slice(0, 600) }); }
  }
  writeFileSync(process.env.T100_OUT!, JSON.stringify(rows));
});
