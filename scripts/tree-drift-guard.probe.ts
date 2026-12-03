/**
 * tree-drift-guard.probe.ts — 出しの見張り「前の版から結果が大きく動いた木」(R-06d、12-04 オーナー「ならアで一緒に進めて」) の中身。自動テストではない (tests/ に入れない)。
 * 呼ぶのは scripts/tree-drift-guard.mjs だけ。木ごとに、保存の形を共有 URL と同じ組み直しの道 (rebuildTree、開き直しの見張りの ② と同じ) で開き、
 * 未設定の箱 (手の無い箱、unsetBoxes) の数・100 人回し (25 人 × 種 1〜4) の完成・止まり・打ち止め・失敗を数える。前の版との比べは呼ぶ側。
 * 訳: 0.1.863 の lowTierNet で r/uC0pZjCS が組み直しの道で完成 13% → 2% (手の無い箱) になったが、開き直しの見張り (R-06c、今の版どうしの比べ) では見えなかった。
 * 結果は DG_OUT の JSON へ
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { craftStage } from "../src/state/craft-stage";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { unsetBoxes } from "../src/services/simulator/tree/tree-unset";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);

/** 置き場のファイル 1 つから保存の形 (tree-reopen-guard.probe と同じ読み: 要望の控え code・#recipe= の URL・デイリーの { recipe }・要望の JSON) */
async function savedOf(path: string): Promise<TreeDoc | null> {
  const t = readFileSync(path, "utf8").trim();
  let code: string | null = null;
  if (t.startsWith("{")) {
    const j = JSON.parse(t) as { recipe?: unknown; context?: { treeDraft?: { code?: unknown } } };
    if (typeof j.recipe === "string") return migrateTreeDoc(JSON.parse(j.recipe))?.doc ?? null;
    if (typeof j.context?.treeDraft?.code === "string") code = j.context.treeDraft.code;
  } else code = /#recipe=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? t;
  if (!code) return null;
  return migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
}

it("前の版から結果が大きく動いた木", async () => {
  const data = loadPatch();
  craftStage.data.value = data;
  const rows: unknown[] = [];
  for (const path of (process.env.DG_TREES ?? "").split(";").filter(Boolean)) {
    const name = path.replace(/^.*[\\/]/, "");
    const t0 = performance.now();
    try {
      const saved = await savedOf(path);
      if (!saved) { rows.push({ name, skip: "読めない" }); continue; }
      const { built: _b, oldBuilt: _o, builtZ: _z, dailyPast: _p, ...src } = saved;
      const d = rebuildTree(data, src as TreeDoc);
      await new Promise((ok) => setTimeout(ok, 0));
      // 100 人を 25 人 × 4 回 (種 1〜4) に分け、間で一息つく (重い木の 100 人を 1 回で回すと vitest の作業員が 60 秒返事をせず落ちた)
      const r = { finished: 0, stuck: 0, capped: 0, failed: 0 };
      for (let seed = 1; seed <= 4; seed++) {
        await new Promise((ok) => setTimeout(ok, 0));
        const x = runTree(data, d, { n: 25, seed, price: () => 1, startCost: 0 });
        r.finished += x.finished; r.stuck += x.stuck; r.capped += x.capped; r.failed += x.failed;
      }
      rows.push({ name, boxes: Object.keys(d.boxes).length, unset: unsetBoxes(d).length, ...r, ms: Math.round(performance.now() - t0) });
    } catch (e) { rows.push({ name, error: String((e as Error)?.stack ?? e) }); }
  }
  writeFileSync(process.env.DG_OUT!, JSON.stringify(rows));
});
