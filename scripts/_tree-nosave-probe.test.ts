/**
 * S-100c の確かめ (12-02): 共有のレシピ (#recipe=) を開いただけでは、自分のレシピの一覧 (tree-recipes の置き場) に足さない。
 * ① 一覧が空の時に開く → 一覧は空のまま・置き場の字も変わらない・開いているレシピは無し
 * ② 同じ中身を人が保存した後に開く → 一覧は 1 つのまま・そのレシピを開く・置き場の字は変わらない
 * ③ (S-100c ⑤) 自分のレシピに手を足して保存せず離れた後に戻る → 保存した時のレシピで開く (下書きを被せない)
 * 回し方: pnpm -s exec vitest run -c scripts/_tree-nosave-probe.config.ts
 */
import { expect, it } from "vitest";
import { DEV_RECIPES } from "../src/views/simulator/dev-recipes";
import { openSharedRecipe } from "../src/views/simulator/recipe-share";
import { currentTreeRecipeId, saveTreeRecipe, treeRecipes } from "../src/state/simulator/tree-recipes";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";
import { toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { prepTreeData } from "../src/views/simulator/tree/tree-open-core";
import { noteTreeDraft } from "../src/web/feedback-tree";
import { treeCodeOf } from "../src/views/simulator/recipe-share";
import { resumeTree } from "../src/views/simulator/tree/tree-save";
import { useTree } from "../src/views/simulator/tree/use-tree";
import { treeLoading } from "../src/views/simulator/tree/use-tree-open";
import { loadPatch } from "../tests/helpers/patch";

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

/**
 * S-100c ⑤: 自分のレシピに手を足して「保存せず進む」で離れた後 (端末の作りかけの木 = 足した後の木がレシピより新しい)、戻ると保存した時のレシピで開く。
 * 下書きの無い時に戻って開いた木と打ち方 (v1) が同じで、下書きの書き足しが無い・置き場は変わらない
 */
it("保存せずに離れて戻るとレシピの中身のまま", async () => {
  prepTreeData(loadPatch()); // 木を開く口 tree-open-core でデータをそろえる (手を置くデータ・重ねの鍵)
  const r = treeRecipes.value[0]!, t = useTree();
  const v1 = (d: TreeDoc): string => JSON.stringify(toRecipeV1(d));
  const back = async (): Promise<string> => {
    t.resetAll();
    sessionStorage.setItem("exiledesk.tree.resume", r.id);
    (location as { hash: string }).hash = "";
    expect(resumeTree()).toBe(true);
    for (let i = 0; i < 600 && (treeLoading.value || Object.keys(t.doc.value.boxes).length <= 1); i++) await new Promise((ok) => setTimeout(ok, 50));
    await new Promise((ok) => setTimeout(ok, 300)); // 前の作りの下書きの開き (非同期) が来るなら来る間
    return v1(t.doc.value);
  };
  const plain = await back(); // 下書きの無い時に戻った木
  const edited = { ...r.tree, note: "保存していない書き足し" } as TreeDoc;
  await new Promise((ok) => setTimeout(ok, 5));
  noteTreeDraft(await treeCodeOf({ name: "", tree: edited })); // 下書きはレシピの最後の保存より新しい
  const saved = disk();
  const got = await back();
  console.log("③ 開いている = レシピ", currentTreeRecipeId.value === r.id, "打ち方 = 下書き無しで戻った木", got === plain, "下書きの書き足し", t.doc.value.note ?? "(無し)", "置き場同じ", disk() === saved);
  expect(currentTreeRecipeId.value).toBe(r.id);
  expect(t.doc.value.note).not.toBe("保存していない書き足し");
  expect(got).toBe(plain);
  expect(disk()).toBe(saved);
});
