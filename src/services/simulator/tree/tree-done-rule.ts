/**
 * tree-done-rule.ts — 完成の判定の置き場 1 つ (sim-rules-end B1〜B4・B10 ⚠6 勧・C1〜C6、S-54)。見た目と動きは 12-03 の前と同じ。
 * 前は 箱の「完成」のボタン (TreeBox の canDone・parentCant)・窓の「完成」と自動の完成 (views/tree-hand-done)・setDone の守り (tree-model) に分かれていた。
 * ここは見本の作り方や画面の状態を持たない: 見本の判定 (judgeMemo)・デイリーの物差し (ok) は呼ぶ側が渡す
 */
import type { PatchData } from "../../craft-stage/engine";
import type { TreeBox, TreeDoc } from "./tree-model";
import { judgeMemo, type Judge } from "./tree-judge";
import { holdDocSig } from "./tree-sample";
import { cantHandOf } from "./tree-frame-check";
import { BOX_OUTS, OUT_END } from "./tree-box-table";
import { autoFailReforge } from "./tree-reforge";

/** デイリーの挑戦の木の物差し (シミュは null) */
export type DoneOk = (doc: TreeDoc, boxId: string) => boolean;
/** 種類だけで完成にできる箱 (当たり・分かれ目・打った後、B1) */
export const DONE_OUTS: ReadonlySet<string> = new Set(BOX_OUTS.filter((o) => OUT_END[o].done)); // 正は表 tree-box-table の OUT_END (紙 end F1)
/** 末端 = 完成のボタンを出せる形 (手・↩・分かれ目が無い・スタートでない、B3) */
export const doneTip = (b: TreeBox): boolean => !b.hand && !b.back && !b.split && b.out !== "start";
/** 見本が完成形を満たすか (B2): デイリーは物差し ok、シミュは ☑ の印 (holdsAll) か品そのもの (fillsGoal) */
export const doneFills = (j: Judge, ok: DoneOk | null, d: TreeDoc, id: string): boolean => (ok ? ok(d, id) : j.holdsAll(id) || j.fillsGoal(id));
/**
 * 「完成にする」を付けられるか (B1・B2)。filled = 見本で満たす箱か (種類で決まらない箱だけ聞く。見本を作れない間は false を返す口)
 */
export function doneOfferedBy(doc: TreeDoc, boxId: string, filled: (id: string) => boolean): boolean {
  const b = doc.boxes[boxId];
  if (!b || !doneTip(b)) return false;
  return DONE_OUTS.has(b.out) || filled(boxId);
}
/** 種類で完成にできない末端のうち、見本が完成形を満たす箱 (木 1 本につき 1 回) */
export function filledTips(data: PatchData, doc: TreeDoc, ok: DoneOk | null): Set<string> {
  return holdDocSig(doc, () => {
    const out = new Set<string>();
    const tips = Object.values(doc.boxes).filter((b) => doneTip(b) && !DONE_OUTS.has(b.out));
    if (!tips.length) return out;
    const j = judgeMemo(data, doc);
    for (const b of tips) { try { if (doneFills(j, ok, doc, b.id)) out.add(b.id); } catch { /* 見本が作れない箱は出さない */ } }
    return out;
  });
}
/** 自動の完成 (C1〜C3): 人の完成がある木で、印の無い末端のうち見本が完成形を満たす箱。変えたら true */
export function autoDoneBy(data: PatchData, d: TreeDoc, ok: DoneOk | null): boolean {
  const bs = Object.values(d.boxes), rf = autoFailReforge(d); // リフォージの外れの箱の自動の失敗 (hand I6)
  if (!bs.some((b) => b.done === "main" && !b.autoDone)) { for (const b of bs) if (b.autoDone && !b.done) delete b.autoDone; return rf; }
  const tips = bs.filter((b) => doneTip(b) && !b.done && !b.noAutoDone), hit: string[] = [];
  holdDocSig(d, () => { const j = judgeMemo(data, d); for (const b of tips) { try { if (doneFills(j, ok, d, b.id)) hit.push(b.id); } catch { /* 見本が作れない箱は付けない */ } } });
  for (const b of bs) if (b.autoDone && !b.done) delete b.autoDone; // 前の自動の印で今回は満たさない・手や戻りが付いた箱
  for (const id of hit) { const b = d.boxes[id]!; b.done = "main"; b.autoDone = true; }
  return hit.length > 0 || rf;
}
/** 人の完成がある木で、この箱に自動の完成が付くか (手・戻りの有無は呼ぶ側で見る) */
export function autoDoneDueBy(data: PatchData, d: TreeDoc, id: string, ok: DoneOk | null): boolean {
  const b = d.boxes[id];
  if (!b || b.out === "start" || b.noAutoDone || !Object.values(d.boxes).some((x) => x.done === "main" && !x.autoDone)) return false;
  try { return holdDocSig(d, () => doneFills(judgeMemo(data, d), ok, d, id)); } catch { return false; }
}
/** 親の手が見本に打てない箱 (結果が作れていない。完成の印を金で出さない、recipe E15) */
export const parentCantOf = (data: PatchData | null | undefined, doc: TreeDoc, id: string): boolean => { const p = doc.boxes[id]?.parent; return !!data && !!p && !!cantHandOf(data, doc, p); };
/** 完成・失敗の印を見せるか (完成は親の手が打てない箱では見せない) */
export const doneShownOf = (b: TreeBox, parentCant: boolean): boolean => !!b.done && !(b.done === "main" && parentCant);

/** 完成・失敗の印 (次の手・戻りの矢印とは一緒に持たない) */
export function setDone(d: TreeDoc, id: string, v: TreeBox["done"]): void {
  const b = d.boxes[id];
  if (!b || b.hand || b.back || b.split) return;
  // 完成を付けられる箱 (当たり・分かれ目・打った後か、見本が完成形を満たす箱 = 種類を問わない、S-54) は見本を見る側 (画面の doneOffered) が決める。ここはスタートだけ断る
  if (v && b.out === "start") return;
  if (!v && (b.done || b.autoDone)) b.noAutoDone = true; else if (v) delete b.noAutoDone; // 自動の完成は手を置く前に一度外れている (clearAutoDone) ので印 autoDone も見る
  b.done = v; delete b.autoDone;
  if (v === "main") { for (const o of Object.values(d.boxes)) if (o !== b && !o.done) delete o.doneNow; b.doneNow = true; } // 前に外した完成の印 (doneNow だけ残った箱) は消す = 完成を外した後の道 (end B11) は一番新しく外した箱から (11-13 最終チェック 11: 2 回外すと古い道に戻った)
}
