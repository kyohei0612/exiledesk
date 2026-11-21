/**
 * _recipe-reopen-probe.test.ts — 共有 URL のレシピを開き直した時に外れる決め (S-107b の droppedOld)・要確認を並べる台本 (11-21 シミュ部長)。合否は付けない。
 *
 *   RECIPES=<owner-recipes.md のパス> pnpm exec vitest run -c scripts/_recipe-reopen-probe.config.ts
 */
import { it } from "vitest";
import { readFileSync } from "node:fs";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { rebuildInSteps, rebuildTree } from "../src/views/simulator/tree/tree-rebuild";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";
import { tidyEleAny } from "../src/services/simulator/tree/tree-ele-any";
import { tidyJunk } from "../src/views/simulator/tree/tree-hand-plan";
import { migrateStart } from "../src/services/simulator/tree/tree-model";
import { pathKeysOf, toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";

const data = loadPatch();
it("reopen", async () => {
  const md = readFileSync(process.env.RECIPES!, "utf8");
  const codes = [...md.matchAll(/^## (r\d)[^\n]*\n([A-Za-z0-9_-]{50,})/gm)].map((m) => [m[1]!, m[2]!] as const);
  const only = process.env.ONLY;
  for (const [name, code] of codes) {
    if (only && only !== name) continue;
    const p = (await unpackJson(code)) as { t: TreeDoc; n: string };
    const t = migrateTreeDoc(p.t)!.doc;
    const rec = toRecipeV1(t);
    console.log(`\n==== ${name} ${p.n} picks=${rec.picks?.length}`);
    if (process.env.DUMP) for (const pk of rec.picks ?? []) console.log("  pick", pk.at, pk.hand ? `${pk.hand.currency} ${(pk.hand.omens ?? []).join(",")}` : "", pk.done ?? "", pk.back ?? "");
    const d = process.env.STEPPED ? (await rebuildInSteps(data, t, () => {}, () => true))! : rebuildTree(data, t);
    if (process.env.TIDY) { const c = JSON.parse(JSON.stringify(d)) as TreeDoc; migrateStart(c); tidyEleAny(data, c); tidyJunk(c, true, data); for (const k of Object.keys(d)) delete (d as any)[k]; Object.assign(d, c); }
    const keys = new Set(pathKeysOf(d).values());
    if (process.env.BOXES) for (const [id, k] of pathKeysOf(d)) { const b = d.boxes[id]!; if (process.env.BOXES === "all" || k.length < 400) console.log("  box", id, b.out, b.hand ? b.hand.currency + "[" + (b.hand.omens ?? []).join(",") + "]" : "-", b.done ?? "", b.back ? "->" + b.back : "", "|", (process.env.FULL ? k : k.slice(-90))); }
    if (process.env.FOLDS) {
      // 畳み (S-28h・S-28i) と描かない箱を並べる。FOLDS=<段> でその段の箱も
      const { stripFolds, stripHidden } = await import("../src/services/simulator/tree/tree-strip-fold");
      const { flowDepth } = await import("../src/services/simulator/tree/tree-flow-once");
      const fs = stripFolds(d), hid = stripHidden(d), dep = (id: string) => flowDepth(d, id);
      const nm = (id: string) => { const b = d.boxes[id]; return b ? `${id}@${dep(id)}:${b.out}${b.aim ? "/" + b.aim.modId : ""}${b.hand ? "[" + b.hand.currency + "]" : ""}${b.autoAnnul ? "A" : ""}${b.back ? "->" + b.back : ""}${hid.has(id) ? "(隠)" : ""}` : id; };
      for (const [k, f] of fs) if (f.stack || f.kind) console.log("  fold", k, f.kind ?? "annul", f.stack ? "stack" : "", "keep", f.keep, "cols", (f.cols ?? []).join(","), "\n     mids", f.mids.map(nm).join(" "), "\n     stops", f.stops.map(nm).join(" "));
      const row = Number(process.env.FOLDS);
      if (row) for (const b of Object.values(d.boxes)) if (dep(b.id) === row || dep(b.id) === row + 1) console.log("  row", nm(b.id), "parent", b.parent && nm(b.parent), "outs", b.outs.map(nm).join(" "));
    }
    const miss = (rec.picks ?? []).filter((pk) => !keys.has(pk.at));
    console.log("droppedOld", d.droppedOld ?? 0, "orphans", d.orphans?.length ?? 0, "midDropped", d.midDropped ?? 0, "boxes", Object.keys(d.boxes).length);
    for (const pk of miss) console.log("  MISS", pk.at, pk.hand ? `${pk.hand.currency} [${(pk.hand.omens ?? []).join(",")}]` : "", pk.done ?? "");
    for (const o of d.orphans ?? []) console.log("  ORPHAN", o.why, o.at);
    for (const pk of miss) {
      const ks = [...keys]; let best = ""; for (const k of ks) { let i = 0; while (i < k.length && k[i] === pk.at[i]) i++; if (i > best.length) best = pk.at.slice(0, i); }
      console.log("   common", best.length, "/", pk.at.length, "| saved tail:", pk.at.slice(best.length));
      for (const k of ks.filter((k) => k.startsWith(best) && k.length > best.length).slice(0, 6)) console.log("     now:", k.slice(best.length));
    }
  }
});
