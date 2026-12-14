/**
 * 保存を開いただけで「保存していない」の点が付くか (12-14 sim-all1214 節 B)。vitest では組み方の版 TREE_BUILD が空 = 保存に控え built が付かない
 * (本番で控えの無い保存 = 20 万字を超える大きい木・11-10 より前の保存と同じ形)。置き場の木を保存 → 一覧から開くのと同じ口 (setCurrentTreeRecipe + open(tree, true))
 * → 読み込みを待つ → unsaved を見る。点が付いた木は、開いた時の控え (openedMark) と今の打ち方・保存の比べ (sameTree) のどこで外れたかを出す。
 * 回し方: pnpm -s exec vitest run -c scripts/_tree-opendot-probe.config.ts   (木を絞る時は OD_ONLY=r-s0hIXAlm)
 */
import { expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { currentTreeRecipe, saveTreeRecipe, sameTree, setCurrentTreeRecipe } from "../src/state/simulator/tree-recipes";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";
import { toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { prepTreeData } from "../src/views/simulator/tree/tree-open-core";
import { unsaved } from "../src/views/simulator/tree/tree-save";
import { openedMark } from "../src/views/simulator/tree/tree-tab-recipe";
import { useTree } from "../src/views/simulator/tree/use-tree";
import { treeLoading } from "../src/views/simulator/tree/use-tree-open";
import { loadPatch } from "../tests/helpers/patch";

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
const wait = (ms: number): Promise<void> => new Promise((ok) => setTimeout(ok, ms));
const v1 = (d: TreeDoc): string => JSON.stringify(toRecipeV1(d));

it("保存を開いただけで点が付くか", async () => {
  prepTreeData(loadPatch());
  const dirs = ["data-cache/tree-reopen-guard", "data-cache/tree-drift-guard"].filter(existsSync);
  const only = process.env.OD_ONLY ?? "";
  const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(txt|json)$/.test(f) && f.includes(only)).map((f) => join(d, f)));
  const t = useTree(), rows: string[] = [];
  let dots = 0;
  for (const f of files) {
    const tree = await savedOf(f).catch((e: unknown) => { rows.push(`${f}: ${String(e).slice(0, 200)}`); return null; });
    if (!tree) { rows.push(`${f}: 読めない`); continue; }
    t.resetAll();
    const r = saveTreeRecipe(`見本 ${f}`, tree);
    const rec = currentTreeRecipe.value!;
    setCurrentTreeRecipe(r.id);
    t.open(rec.tree, true);
    for (let i = 0; i < 1200 && (treeLoading.value || Object.keys(t.doc.value.boxes).length <= 1); i++) await wait(50);
    await wait(500);
    const d = t.doc.value, m = openedMark.v;
    const dot = unsaved(d);
    if (dot) dots++;
    rows.push(`${f}: 箱 ${Object.keys(d.boxes).length} 点 ${dot ? "あり" : "なし"} | 控え ${m ? (m.id === r.id ? "あり" : "別の id") : "無し"}・控えの打ち方 = 今 ${m ? m.v1 === v1(d) : "-"}・at = 保存 ${m ? m.at === currentTreeRecipe.value?.updatedAt : "-"}・保存と同じ (sameTree) ${sameTree(d, currentTreeRecipe.value!.tree)}`);
    // 控え (openedMark・タブの間の控え) が無い時 = 控えの比べに頼らず保存と同じか (sameTree) だけで決まる
    openedMark.v = null; sessionStorage.removeItem("exiledesk.treeOpenedAs");
    rows.push(`  控え無しなら 点 ${unsaved(d) ? "あり" : "なし"}`);
    // 今の決まりで保存し直した木 (ふつうの利用者が今の版で保存した形) を開き直す
    const r2 = saveTreeRecipe(`保存し直し ${f}`, d), rec2 = currentTreeRecipe.value!;
    t.resetAll(); setCurrentTreeRecipe(r2.id); t.open(rec2.tree, true);
    for (let i = 0; i < 1200 && (treeLoading.value || Object.keys(t.doc.value.boxes).length <= 1); i++) await wait(50);
    await wait(500);
    const d2 = t.doc.value, same2 = sameTree(d2, rec2.tree);
    openedMark.v = null; sessionStorage.removeItem("exiledesk.treeOpenedAs");
    const dot2 = unsaved(d2);
    if (dot2) dots++;
    const k1 = JSON.stringify(toRecipeV1(d2)), k0 = JSON.stringify(toRecipeV1(rec2.tree));
    let i0 = 0; while (i0 < k1.length && k1[i0] === k0[i0]) i0++;
    rows.push(`  保存し直して開く: 保存と同じ ${same2}・控え無しで 点 ${dot2 ? "あり" : "なし"}${same2 ? "" : ` | 違う所 保存 …${k0.slice(Math.max(0, i0 - 60), i0 + 120)} / 開いた …${k1.slice(Math.max(0, i0 - 60), i0 + 120)}`}`);
  }
  console.log(rows.join("\n"));
  console.log(`点が付いた木 ${dots} / ${files.length}`);
  expect(files.length).toBeGreaterThan(0);
});
