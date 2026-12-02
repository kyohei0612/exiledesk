/**
 * S-100c の確かめ (12-02): 共有のレシピ (#recipe=) を開いただけでは、自分のレシピの一覧 (tree-recipes の置き場) に足さない。
 * ① 一覧が空の時に開く → 一覧は空のまま・置き場の字も変わらない・開いているレシピは無し
 * ② 同じ中身を人が保存した後に開く → 一覧は 1 つのまま・そのレシピを開く・置き場の字は変わらない
 * 回し方: pnpm -s exec vitest run -c scripts/_tree-nosave-probe.config.ts
 */
import { expect, it } from "vitest";
import { DEV_RECIPES } from "../src/views/simulator/dev-recipes";
import { openSharedRecipe } from "../src/views/simulator/recipe-share";
import { currentTreeRecipeId, saveTreeRecipe, treeRecipes } from "../src/state/simulator/tree-recipes";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";

const disk = (): string => JSON.stringify(Object.keys(localStorage).sort().filter((k) => k.startsWith("exiledesk.tree.recipes")).map((k) => [k, localStorage.getItem(k)]));
const open = async (code: string): Promise<void> => { (location as { hash: string }).hash = `#recipe=${code}`; await openSharedRecipe(); };

it("共有のレシピを開いても一覧へ足さない", async () => {
  const code = DEV_RECIPES[0]!.code;
  const before = disk();
  await open(code);
  console.log("① 一覧", treeRecipes.value.length, "開いている", currentTreeRecipeId.value, "置き場同じ", disk() === before);
  expect(treeRecipes.value.length).toBe(0);
  expect(currentTreeRecipeId.value).toBe(null);
  expect(disk()).toBe(before);

  const t = migrateTreeDoc(((await unpackJson(code)) as { t: unknown }).t)!.doc;
  const r = saveTreeRecipe("人が保存", t);
  const saved = disk();
  await open(code);
  console.log("② 一覧", treeRecipes.value.length, "開いている = 保存した物", currentTreeRecipeId.value === r.id, "置き場同じ", disk() === saved);
  expect(treeRecipes.value.length).toBe(1);
  expect(currentTreeRecipeId.value).toBe(r.id);
  expect(disk()).toBe(saved);
});
