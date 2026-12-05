/**
 * tree-step-same.probe.ts — 見張り「段に分けて開いた木と一気に開いた木の数えが同じ」の中身 (12-05 穴の案 v3.1 の 2、オーナー「作ろう」)。
 * 画面の開き方は 2 本: レシピ・共有 URL = 段に分けて開く (stepped、完成の道を先に打つ) / デイリーの枠・チュートリアル = 一気に開く。
 * 見張りの probe (shown・reopen・drift・速さ) は一気に開く道で数えるので、置き場の木ごとに 2 本の道の 箱の数・未設定・要確認・最終チェックの知らせの種類ごとの数 が
 * 同じかを見る (同じなら見張りは一気に開く道のままでよい)。開くのは木を開く口 tree-open-core の openTree だけ。
 * 呼ぶのは scripts/tree-step-same.mjs。木 SS_TREES (; 区切り)、答え SS_OUT (JSON)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { checkTree } from "../src/services/simulator/tree/tree-check";
import { isConfirm, isUnset, deferHiddenConfirm } from "../src/services/simulator/tree/tree-confirm";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);
const data = loadPatch();

/** 置き場のファイル 1 つから保存の形 (tree-shown-guard.probe と同じ読み) */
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

type Count = { boxes: number; unset: number; confirm: number; kinds: string };
function countOf(doc: TreeDoc): Count {
  const issues = deferHiddenConfirm(doc, checkTree(data, doc)); // 画面と同じ数え (tree-shown-guard.probe と同じ)
  const by = new Map<string, number>();
  for (const x of issues) by.set(x.kind, (by.get(x.kind) ?? 0) + 1);
  return { boxes: Object.keys(doc.boxes).length, unset: issues.filter(isUnset).length, confirm: issues.filter(isConfirm).length, kinds: [...by].sort().map(([k, n]) => `${k} ${n}`).join("・") };
}

it("段に分けて開いた木と一気に開いた木の数えが同じ", async () => {
  const rows: Array<{ name: string; flat?: Count; stepped?: Count; error?: string }> = [];
  for (const path of (process.env.SS_TREES ?? "").split(";").filter(Boolean)) {
    const name = path.replace(/^.*[\\/]/, "");
    try {
      const saved = await savedOf(path);
      if (!saved) { rows.push({ name, error: "読めない" }); continue; }
      const json = JSON.stringify(saved);
      const flat = countOf(openTree(data, JSON.parse(json) as TreeDoc, { copies: "none" }));
      const stepped = countOf(openTree(data, JSON.parse(json) as TreeDoc, { copies: "none", stepped: true }));
      rows.push({ name, flat, stepped });
    } catch (e) { rows.push({ name, error: String((e as Error)?.stack ?? e).slice(0, 300) }); }
  }
  writeFileSync(process.env.SS_OUT!, JSON.stringify(rows));
});
