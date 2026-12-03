/**
 * tree-open-speed.probe.ts — 出しの見張り「木を開く速さ」(R-06b、11-29 オーナー「Gも台本に組み込む形で」) の中身。自動テストではない (tests/ に入れない)。
 * 呼ぶのは scripts/tree-open-speed.mjs だけ (vitest は TS とデータを読む道具として使う)。木ごとに: 打ち方から組み直す ms (2 回、速い方)・
 * 組み上がった木の写しで開く ms (S-104b の fromBuilt)・結果の指紋 (箱・代表の品・例・最終チェック・10 人回し) と、写しで開いた木の箱の指紋が組み直しと同じか。
 * 結果は TOS_OUT の JSON へ。止めるかどうかは呼ぶ側が決める
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import { frameTree, examplesOf, recipeOf } from "../src/services/simulator/tree/tree-frame";
import { checkTree, unsetIssues } from "../src/services/simulator/tree/tree-check";
import { runTree } from "../src/services/simulator/tree/tree-run";
import { fromBuilt } from "../src/services/simulator/tree/tree-built";
import { tidyJunk } from "../src/views/simulator/tree/tree-hand-plan";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

const h = (s: string): string => createHash("sha1").update(s).digest("hex").slice(0, 10);
const boxesKey = (d: TreeDoc): string => JSON.stringify(d.boxes, (k, v: unknown) => (k === "touched" || k === "redoAt" ? undefined : v));

it("tree-open-speed", async () => {
  const data = loadPatch();
  const rows: unknown[] = [];
  for (const path of (process.env.TOS_TREES ?? "").split(";").filter(Boolean)) {
    const t = readFileSync(path, "utf8").trim(), code = /#recipe=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? t;
    const saved = migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)!.doc;
    // 組み直しは 1 回 (2 回目はエンジンの覚えが温まって 4 割ほど速く出る = 画面で開く時の数でない)
    const t0 = performance.now(), d = rebuildTree(data, saved), rebuildMs = performance.now() - t0;
    // 手を決めるたびの整理 (use-tree の edit → tidyJunk、R-06b)。作り直した木で 2 回回す (1 回目は覚えを温める。画面で重いのは同じ木で続けて打つ 2 手目以降)
    const tw = structuredClone(d), u0 = performance.now(); tidyJunk(tw, true, data); const tidy1Ms = performance.now() - u0;
    const u1 = performance.now(); tidyJunk(tw, true, data); const tidy2Ms = performance.now() - u1;
    // 開く時の未設定の数え・最終チェック (R-06b、12-03 r/uC0pZjCS)。組み直した木は画面に知らせていない = 開く途中と同じ形で測る (段の数えが箱ごとに木全体を数え直す 2 乗の戻りを止める)
    const n0 = performance.now(); unsetIssues(d); const unsetMs = performance.now() - n0;
    const framesKey = (x: TreeDoc): string => JSON.stringify([...frameTree(data, x).frames].map(([id, f]) => [id, f.key, f.p, f.note, [...f.aimed].sort(), JSON.stringify(f.item)]));
    let checkMs = 0;
    const fp = {
      boxes: h(boxesKey(d)),
      frames: h(framesKey(d)),
      ex: h(JSON.stringify(examplesOf(data, d))),
      check: h(JSON.stringify((() => { const k0 = performance.now(), v = checkTree(data, d); checkMs = performance.now() - k0; return v; })())),
      run: h(JSON.stringify(runTree(data, d, { n: 10, seed: 1, price: () => 1, startCost: 0 }))),
    };
    // 写しで開く: 保存の形 (打ち方 + 例 + 写し) にしてから、開く時と同じ fromBuilt
    const stored = recipeOf(data, d);
    const c0 = performance.now(), copy = stored.built ? fromBuilt(stored) : null, copyMs = performance.now() - c0;
    rows.push({
      name: path.replace(/^.*[\\/]/, ""), boxes: Object.keys(d.boxes).length,
      rebuildMs: Math.round(rebuildMs), tidy1Ms: Math.round(tidy1Ms), tidy2Ms: Math.round(tidy2Ms), unsetMs: Math.round(unsetMs), checkMs: Math.round(checkMs), chars: (({ examples: _e, built: _b, ...x }) => JSON.stringify(x).length)(d),
      copyMs: copy ? Math.round(copyMs) : null, hasBuilt: !!stored.built, schema: d.schema ?? null, copySame: copy ? boxesKey(copy) === boxesKey(d) && h(framesKey(copy)) === fp.frames && h(JSON.stringify(examplesOf(data, copy))) === fp.ex : null, fp,
    });
  }
  writeFileSync(process.env.TOS_OUT!, JSON.stringify(rows));
});
