/**
 * tree-mate-next.ts — 兄弟への写し (copyToMates、sim-rules-run E6) の比べに使う「次の箱の札」を、木を丸ごと写さずに作る。
 * 兄弟の箱の代表 (frame) から、その手の結果の箱 (子) だけを作って札にする (オーナー 12-08「また全写してる。5箱くらいやろ見るの」)。
 * 子の作りは applyPick と同じ (同じ手の箱へ戻る判定・触媒・setHand・行き先の無い結果の足し)。木は書き換えない
 */
import { frameTree, type Frame } from "../../../services/simulator/tree/tree-frame";
import { judgeMemo } from "../../../services/simulator/tree/tree-judge";
import { depthOf, sameHandByContent } from "../../../services/simulator/tree/tree-judge-link";
import { kidSigOf, nextSig } from "../../../services/simulator/tree/tree-mates";
import { addOut } from "../../../services/simulator/tree/tree-model-ops";
import { setHand, type Aim, type Hand, type HandKind, type TreeBox, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import type { PatchData } from "../../../services/craft-stage/engine";
import { holdsAimOf, onlyOf } from "./tree-hand-plan";
import { markOf } from "../../../services/simulator/tree/tree-ele-mark";
import { flag } from "../../../web/release-flags";

/** ids の箱を上から 1 段ずつ作り直した代表と、at の箱の行き先の無い結果 (ほかの箱は base の代表のまま) */
function kidsOf(data: PatchData, t: TreeDoc, ids: readonly string[], at: string, base: ReadonlyMap<string, Frame>): ReturnType<typeof frameTree> {
  return frameTree(data, t, { ids, at, base });
}

/**
 * 兄弟の箱 id に手 h を置いた時の次の箱の札 (nextSig と同じ形)。作れない時 (代表が無い) は null = 木を写して比べる。
 * base = 木の代表 (写しの頭で 1 回取る)。手のある箱は代表の選びが手で変わる (行き先の無い結果の少ない枝) ので、親の段から作り直す。
 * 手を消してから置く (rebornMates) も同じ = この箱の今の手と子は見ない
 */
export function mateNextSig(data: PatchData, d: TreeDoc, base: ReadonlyMap<string, Frame>, id: string, h: Hand, kind: HandKind, aims: Aim[], pre: string | null): string | null {
  const f = base.get(id), m = d.boxes[id];
  if (!f || f.note || !m?.parent) return null;
  // 同じ中身の箱が同じ手を持っていれば、そこへ ↩ (applyPick の sameHandByContent)。深い方なら自分が幹 = 子は自分で作る
  const j = judgeMemo(data, d), found = sameHandByContent(d, id, h, j);
  if (found && !(depthOf(d, found) > depthOf(d, id))) return nextSig(data, d, found);
  // 浅い写しの木: この箱は手も子も無い形。この箱へ戻る控え (handBack) は setHand が書き換えるので写す
  const boxes: Record<string, TreeBox> = { ...d.boxes, [id]: { ...m, outs: [], hand: null, back: null } };
  for (const x of Object.values(d.boxes)) if (x.handBack && x.autoBack) boxes[x.id] = { ...x };
  const t: TreeDoc = { ...d, boxes };
  let at = id;
  if (pre) { setHand(t, id, { currency: pre, omens: [], catalyst: null, quality: 0 }, "quality"); at = t.boxes[id]!.outs[0]!; }
  setHand(t, at, h, kind, aims, onlyOf(data, d, id, h, pre, aims), undefined, holdsAimOf(d, id));
  // 残したい MOD はこの箱の代表に付いている物だけ (applyPick の最後の foldAround → keepToBox と同じ、end D4b・スイッチ liftKeepTo)
  const k = t.boxes[at]!.hand?.keep, held = k?.length && flag("liftKeepTo") && t.boxes[at]!.out !== "lost" ? j.heldAt(id, k) : null;
  if (k && held && !k.every((a) => held.has(markOf(d, a)))) t.boxes[at]!.hand = { ...t.boxes[at]!.hand!, keep: k.filter((a) => held.has(markOf(d, a))) };
  const ids = pre ? [m.parent, id, at] : [m.parent, id];
  // 行き先の無い結果の箱を足す (applyPick の fillMissOuts)。当たりは足さない
  const seen = new Set<string>();
  for (const x of kidsOf(data, t, ids, at, base).miss) { const k = `${x.oc.out}|${x.oc.junkKey ?? ""}`; if (x.box !== at || x.from || x.oc.out === "hit" || seen.has(k)) continue; seen.add(k); addOut(t, at, x.oc.out, x.oc.junkKey); }
  return kidSigOf(data, t, at, kidsOf(data, t, ids, at, base).frames);
}
