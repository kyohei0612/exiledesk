/**
 * tree-hand-done.ts — 「完成にする」を付けられる箱の決め (S-54) と、次に打つ手の窓の「完成」(S-145i) を出すかの決め。
 * 付けられる箱 = 手・戻り・分かれ目が無い結果の箱で、当たり・分かれ目・打った後の箱か、見本が完成形の狙いを全部持つ箱 (種類を問わない。狙いが消えた・外れの箱でも)。
 * 箱の「完成」のボタン (TreeBox) と窓の「完成」は同じ doneOffered を見る。
 * デイリーの挑戦の木は口 setHandDoneOk で物差し (完成を押した時の精査 D-35b ③ と同じ) を渡し、満たす箱だけ窓に出す。シミュは物差しを持たない
 */
import { shallowRef, toRaw } from "vue";
import type { PatchData } from "../../../services/craft-stage/engine";
import { holdDocSig } from "../../../services/simulator/tree/tree-sample";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { judgeMemo, type Judge } from "../../../services/simulator/tree/tree-judge";
import { craftStage } from "../../../state/craft-stage";
import { treeLoading } from "./tree-loading";

type DoneOk = (doc: TreeDoc, boxId: string) => boolean;
const gate = shallowRef<DoneOk | null>(null);
/** デイリーの挑戦の木が置く (外す時は null) */
export const setHandDoneOk = (fn: DoneOk | null): void => { gate.value = fn; };

/** 見本が完成形を満たすか: デイリーの挑戦の木はデイリーの物差し (口 setHandDoneOk、付けた手の違うエッセンスと普通の MOD も当たり = D-35b ①)、シミュは ☑ の印 (holdsAll) か品そのもの (fillsGoal) */
const fills = (j: Judge, ok: DoneOk | null, d: TreeDoc, id: string): boolean => (ok ? ok(d, id) : j.holdsAll(id) || j.fillsGoal(id));
/** 種類だけで完成にできる箱 (当たり・分かれ目・打った後) */
const DONE_OUTS = new Set(["hit", "branch", "any"]);

/**
 * その箱に「完成にする」を付けられるか (S-54)。当たり・分かれ目・打った後の箱は見本を見ずに付けられる (完成は任意、S-05)。
 * ほかの種類 (狙いが消えた・外れ など) は見本の品が完成形の狙いを全部持つ時だけ (☑ の印で見る精査の「狙いがそろっていますが」の holdsAll か、品そのもので見る fillsGoal。
 * 狙いが消えた箱は ☑ の印が消えているので、品に残った同じ狙い (2 本目の「いずれか」など) は fillsGoal で拾う)
 */
export function doneOffered(doc: TreeDoc, boxId: string): boolean {
  const b = doc.boxes[boxId];
  if (!b || b.hand || b.back || b.split || b.out === "start") return false;
  if (DONE_OUTS.has(b.out)) return true;
  const data = craftStage.data.value;
  return !!data && !treeLoading.value && filledOf(data, doc).has(boxId); // 開く途中 (組み直しの途中の木を描く間) は数えない = 途中の木ごとに見本を作り直さない
}
/** 種類で完成にできない手の無い箱のうち、見本が完成形を満たす箱 (木 1 本につき 1 回だけ数える。箱ごとに判定を作ると箱の数だけ木を数え直す) */
// 画面の木は手を置くたびに新しい木 (use-tree の edit) なので木で覚える。開く途中の組み直し (同じ木を書き換える) に備えて箱と手の数も見る
const FILLED = new WeakMap<TreeDoc, { data: PatchData; ok: DoneOk | null; sig: string; ids: ReadonlySet<string> }>();
const cheapSig = (d: TreeDoc): string => { let h = 0, k = 0; const bs = Object.values(d.boxes); for (const b of bs) { if (b.hand) h++; if (b.back) k++; } return `${bs.length}|${h}|${k}|${d.memoAims?.length ?? 0}`; };
function filledOf(data: PatchData, doc: TreeDoc): ReadonlySet<string> {
  const raw = toRaw(doc), had = FILLED.get(raw), sig = cheapSig(raw), ok = gate.value;
  if (had?.data === data && had.ok === ok && had.sig === sig) return had.ids;
  const ids = holdDocSig(raw, () => {
    const out = new Set<string>();
    const tips = Object.values(raw.boxes).filter((b) => !b.hand && !b.back && !b.split && b.out !== "start" && !DONE_OUTS.has(b.out));
    if (!tips.length) return out;
    const j = judgeMemo(data, raw);
    for (const b of tips) { try { if (fills(j, ok, raw, b.id)) out.add(b.id); } catch { /* 見本が作れない箱は出さない */ } }
    return out;
  });
  FILLED.set(raw, { data, ok, sig, ids });
  return ids;
}

/**
 * 自動の完成 (S-54 ③): 人が木に 1 つ完成を押した後は、手・戻り・分かれ目の無い箱で見本が完成形を満たす箱を完成にする (2 箱目以降。付き方 @冒・@E の違いは問わない)。
 * 人が外した箱 (noAutoDone) は付け直さない。デイリーの挑戦の木は物差しの口 (setHandDoneOk) も満たす箱だけ。箱は増やさない。変えたら true
 */
export function autoDone(data: PatchData, d: TreeDoc): boolean {
  const bs = Object.values(d.boxes);
  if (!bs.some((b) => b.done === "main" && !b.autoDone)) { for (const b of bs) if (b.autoDone && !b.done) delete b.autoDone; return false; }
  const tips = bs.filter((b) => b.out !== "start" && !b.hand && !b.back && !b.split && !b.done && !b.noAutoDone);
  const ok = gate.value, hit: string[] = [];
  holdDocSig(d, () => { const j = judgeMemo(data, d); for (const b of tips) { try { if (fills(j, ok, d, b.id)) hit.push(b.id); } catch { /* 見本が作れない箱は付けない */ } } });
  for (const b of bs) if (b.autoDone && !b.done) delete b.autoDone; // 前の自動の印で今回は満たさない・手や戻りが付いた箱
  for (const id of hit) { const b = d.boxes[id]!; b.done = "main"; b.autoDone = true; }
  return hit.length > 0;
}
/**
 * 自動の完成を外して付け直す前の形にする (手を置く前・組み直しの前)。自動の完成は木の今の形から毎回決め直す = 途中で付いた完成が後の ↩ のつなぎや手の置き場を塞がない
 * (画面で 1 手ずつ置いた木と開き直した木が同じになる、R-06c)。印 autoDone は残す (人が外した時の noAutoDone の目印、setDone)
 */
export function clearAutoDone(d: { boxes?: TreeDoc["boxes"] }): void {
  for (const b of Object.values(d.boxes ?? {})) if (b.autoDone && b.done === "main") b.done = null;
}

/**
 * (S-190d × S-54 ③) 人の完成がある木で、この箱に自動の完成が付くか (完成形を満たす)。兄弟の手の写しはこの箱へ写さない
 * (写すと手を置いた瞬間だけ外れている自動の完成より写しが先になり、完成形の箱が先へ伸びた = 12-02 の 1 本化 F10)。手・戻りの有無は呼ぶ側で見る
 */
export function autoDoneDue(data: PatchData, d: TreeDoc, id: string): boolean {
  const b = d.boxes[id];
  if (!b || b.out === "start" || b.noAutoDone || !Object.values(d.boxes).some((x) => x.done === "main" && !x.autoDone)) return false;
  const ok = gate.value;
  try { return holdDocSig(d, () => fills(judgeMemo(data, d), ok, d, id)); } catch { return false; }
}
/** その箱に窓の「完成」を出すか */
export function handDoneShown(doc: TreeDoc, boxId: string): boolean {
  const b = doc.boxes[boxId];
  if (!b || b.done === "main" || !doneOffered(doc, boxId)) return false;
  const ok = gate.value;
  return !ok || ok(doc, boxId);
}
