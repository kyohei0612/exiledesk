/**
 * tree-shown-guard.probe.ts — 「最終チェックの知らせが指す箱は画面で行ける」の見張りの中身 (run B11・run B9・layout C11、12-04 オーナー「1」= ア。要望 ea0d6afb・e5cb3f11)。
 * 最終チェック (tree-check) の数え (未設定・要確認) と、描く側 (隠す外れ idealHidden・畳み / 兄弟の重ね stripHidden) の数えを同じ木で突き合わせる。× にする物:
 *  ① 知らせが指す箱 (要確認の「この先の未設定」は先の箱 unsetAt) が、完成を押すまで隠す外れ (idealHidden) = 人が開けない所
 *  ② 輪・届かない (要確認) の先 (下と ↩ の行き先) にある手の無い箱が隠す外れ = 直す箱が描かれず、未設定にも数えられない (今回の穴)
 *  ③ 指す先が畳み・重ねの裏 (開けば出る) なのに、文が「展開」を言わない = 直す所が見えない
 *  ④ 完成ありでレーンに未設定が残るのに、その箱が全部畳み・重ねの裏 = 隠す外れ (C11) がずっと出ない (12-05 に消した逃げ道の代わりの見張り)
 * 呼ぶのは scripts/tree-shown-guard.mjs。木 SG_TREES (; 区切り)、答え SG_OUT (JSON)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { loadPatch } from "../tests/helpers/patch";
import { unpackJson } from "../src/services/craft-stage/share";
import { migrateTreeDoc } from "../src/services/simulator/tree/tree-migrate";
import { openTree } from "../src/views/simulator/tree/tree-open-core";
import { checkTree } from "../src/services/simulator/tree/tree-check";
import { isConfirm, isUnset, backOf, deferHiddenConfirm } from "../src/services/simulator/tree/tree-confirm";
import { idealHidden } from "../src/services/simulator/tree/tree-ideal-hide";
import { lanePath } from "../src/services/simulator/tree/tree-ideal-first";
import { stripHidden } from "../src/services/simulator/tree/tree-strip-fold";
import { createHash } from "node:crypto";
import { toRecipeV1 } from "../src/services/simulator/tree/tree-recipe-v1";
import type { TreeDoc } from "../src/services/simulator/tree/tree-model";

(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);
const data = loadPatch();
// 開くのは木を開く口 openTree だけ (12-05 穴の案 v3.1): 重ねの鍵 (setMateData) と手を置くデータ (craftStage.data) を画面と同じにそろえてから組む。
// 前はここで手で入れていて、12-05 に空のまま数え、画面に無い未設定を数えていた (今の出題の hard p03: 台本は裏の未設定 6・画面は 0)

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

const hashOf = (s: string): string => createHash("sha1").update(s).digest("hex").slice(0, 12);
/** 手の形 = 保存の打ち方 (札と手・↩・完成の決め)。組む前に取る (組み直しが自動の完成を外す) */
const shapeOf = (saved: TreeDoc): string => JSON.stringify(toRecipeV1(JSON.parse(JSON.stringify(saved)) as TreeDoc).picks ?? []);

const undecided = (doc: TreeDoc, id: string): boolean => { const b = doc.boxes[id]; return !!b && id !== "start" && !b.hand && !b.back && !b.done && !b.split?.length; };

it("知らせが指す箱は画面で行ける", async () => {
  const rows: Array<{ name: string; shape?: string; boxes?: number; unset?: number; confirm?: number; drawn?: number; bad?: string[]; error?: string }> = [];
  for (const path of (process.env.SG_TREES ?? "").split(";").filter(Boolean)) {
    const name = path.replace(/^.*[\\/]/, "");
    try {
      const saved = await savedOf(path);
      if (!saved) { rows.push({ name, error: "読めない" }); continue; }
      const shape = shapeOf(saved);
      const doc = openTree(data, saved, { copies: "none" });
      const issues = deferHiddenConfirm(doc, checkTree(data, doc)); // 画面と同じ: レーンに未設定がある間は隠す外れを指す要確認を出さない (run B12)
      const ih = idealHidden(doc), hid = stripHidden(doc);
      const step = (id: string): number => { let n = 0; for (let b = doc.boxes[id]; b; b = doc.boxes[b.parent ?? ""]) n++; return n; };
      const bad = new Set<string>();
      const shown = issues.filter((x) => isConfirm(x) || isUnset(x));
      for (const x of shown) {
        const at = x.unsetAt ?? x.boxId, what = isConfirm(x) ? "要確認" : "未設定";
        if (ih.has(at)) bad.add(`① ${what} (${x.kind}) が ${step(at)} 段目の箱 ${at} を指すが、完成まで隠す外れで描かれない`);
        if (isConfirm(x) && (x.kind === "loop" || x.kind === "noDone")) {
          // ② 先 (下と ↩ の行き先) の手の無い箱
          const seen = new Set<string>([x.boxId]), q = [...(doc.boxes[x.boxId]?.outs ?? []), ...backOf(doc, x.boxId)];
          while (q.length) {
            const id = q.shift()!; if (seen.has(id)) continue; seen.add(id);
            const b = doc.boxes[id]; if (!b) continue;
            if (undecided(doc, id) && ih.has(id)) bad.add(`② 要確認 (${x.kind}, ${step(x.boxId)} 段目の ${x.boxId}) の先の ${step(id)} 段目の手の無い箱 ${id} が、完成まで隠す外れで描かれず未設定にも数えない`);
            if (!undecided(doc, id)) q.push(...b.outs, ...backOf(doc, id));
          }
        }
        if (x.unsetAt && hid.has(x.unsetAt) && !ih.has(x.unsetAt) && !/展開|open the stack/i.test(x.text)) bad.add(`③ 要確認 (${x.kind}, ${x.boxId}) の先の箱 ${x.unsetAt} は畳み・重ねの裏なのに、文が「展開」を言わない`);
        if (isConfirm(x) && x.kind === "loop" && !x.unsetAt) {
          // ③ 輪の文のまま、↩ の先が畳み・重ねの裏の手の無い箱 (開けば直せるのに言わない)
          for (const to of backOf(doc, x.boxId)) if (undecided(doc, to) && hid.has(to) && !ih.has(to)) bad.add(`③ 要確認 (loop, ${x.boxId}) の ↩ の先 ${to} は畳み・重ねの裏の手の無い箱なのに、文が「抜けられない」のまま`);
        }
      }
      // ④ (layout C11、12-05 逃げ道を消した代わり) 完成ありでレーンに未設定が残るのに、その箱が全部描かれない (畳み・重ねの裏) = 隠す外れがずっと出ず、置く所も見えない
      const rest = lanePath(doc)?.order ?? [];
      if (Object.values(doc.boxes).some((b) => b.done === "main") && rest.length && rest.every((id) => hid.has(id))) bad.add(`④ 完成ありでレーンの未設定 ${rest.map((id) => `${step(id)} 段目の ${id}`).join("・")} が全部描かれず、隠す外れ ${ih.size} 箱が出ない`);
      // (穴の案 v3.1 の 4) 数えが甘くなったかの控えの数: 箱と手の形・未設定・要確認・描く箱 (完成まで隠す外れ・畳み・重ねの裏でない箱)
      const box = Object.values(doc.boxes).map((b) => `${b.id}<${b.parent ?? ""}:${b.out ?? ""}`).sort().join(";");
      const drawn = Object.keys(doc.boxes).filter((id) => !ih.has(id) && !hid.has(id)).length;
      rows.push({ name, shape: hashOf(`${shape}|${box}`), boxes: Object.keys(doc.boxes).length, unset: issues.filter(isUnset).length, confirm: issues.filter(isConfirm).length, drawn, bad: [...bad] });
    } catch (e) { rows.push({ name, error: String((e as Error)?.stack ?? e).slice(0, 300) }); }
  }
  writeFileSync(process.env.SG_OUT!, JSON.stringify(rows));
});
