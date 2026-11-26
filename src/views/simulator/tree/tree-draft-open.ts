/**
 * tree-draft-open.ts — 端末に残る作りかけの木 (web/feedback-tree.ts の置き場、use-tree-draft が書く) を開く (S-02、11-08)。
 * tree-open-first (どれも無い時の ③) と tree-save の resumeTree (このタブのレシピより新しい時の ①) の両方から呼ぶ
 */
import { useTree } from "./use-tree";
import { treeDraftNow } from "../../../web/feedback-tree";
import { unpackJson } from "../../../services/craft-stage/share";
import { migrateTreeDoc } from "../../../services/simulator/tree/tree-migrate";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { setCurrentTreeRecipe, type TreeRecipe } from "../../../state/simulator/tree-recipes";
import { treeCodeOf } from "../recipe-share";

/** 何も置いていない木 (作りかけの木を上に開いてよい) */
export const blankTree = (d: TreeDoc): boolean => !d.memoAims?.length && Object.keys(d.boxes).length <= 1;

/** 作りかけの木の code (since より後に書いた物だけ。無い・古い・大きすぎる時は null) */
export function draftCode(since = 0): string | null {
  const dr = treeDraftNow();
  if (!dr || !("code" in dr)) return null;
  return Date.now() - dr.ageSec * 1000 > since ? dr.code : null;
}

/** 開きの番号。ツリーのページを離れると進め、待っている途中の openDraftTree を捨てる */
let gen = 0;
/**
 * 待っている作りかけの木の開きを捨てる (SimTreePage を外す時、resetAll の前に呼ぶ)。
 * ツリーのページを 3 秒以内に離れると、遅れて開く作りかけの木が白紙に戻した共有の木 (デイリーの木) へ入り、
 * デイリーの始め方の画面のカードが別の品になった (11-27 ののの さんの要望 48c1057b)
 */
export function dropDraftOpens(): void { gen++; }

/**
 * 作りかけの木を開く。recipe = このタブで開いていたレシピ (そのレシピのまま開く = 保存は上書き、名前の横の ● は付く)。
 * 中身がレシピと同じならレシピの木を開く (開いただけで ● を付けない)。読めない時は false、待つ間にほかの木が開いた時は何もせず true
 */
export async function openDraftTree(code: string, recipe: TreeRecipe | null = null): Promise<boolean> {
  const t = useTree(), my = gen;
  // 待つ間にツリーのページを離れた (dropDraftOpens) = 何もしない。true を返して呼び元の「代わりにレシピを開く」も止める
  const dropped = (): boolean => my !== gen;
  try {
    // 待つ間にほかの木 (共有のレシピなど) が開いていたら上書きしない (11-14 デイリーの順位から今日の物を押すと昨日の物が出た)
    if (recipe && code === (await treeCodeOf({ name: "", tree: recipe.tree }))) { if (dropped() || !blankTree(t.doc.value)) return true; setCurrentTreeRecipe(recipe.id); t.open(recipe.tree, true); return true; }
    if (dropped()) return true;
    const p = (await unpackJson(code)) as { v?: unknown; t?: unknown } | null;
    if (dropped()) return true;
    const d = p?.v === 2 ? migrateTreeDoc(p.t)?.doc : null;
    if (!d) return false;
    if (!blankTree(t.doc.value)) return true;
    setCurrentTreeRecipe(recipe?.id ?? null);
    t.open(d, true);
    return true;
  } catch { return dropped(); }
}
