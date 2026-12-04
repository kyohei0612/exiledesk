/**
 * _visual-guard-tree-entry.ts — 見た目の見張り (shared-ui U-87) の見本の木を、共有の中身 (#recipe= の後ろ) から
 * デイリーの控えの木の文字 (daily-trees.ts の treeTextOf と同じ形) に直す。scripts/visual-guard.mjs が bundleEntry で読む
 */
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import { toEleSlots } from "../src/services/simulator/tree/tree-ele-slot";

export async function treeTextOf(code: string): Promise<string | null> {
  const p = (await unpackJson(code)) as { t?: unknown } | null;
  const m = migrateTreeDoc(p?.t);
  return m ? JSON.stringify(toEleSlots(toRecipeV1(m.doc))) : null;
}
