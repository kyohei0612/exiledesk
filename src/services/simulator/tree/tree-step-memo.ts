/**
 * tree-step-memo.ts — (S-196l ⑦、スイッチ outsShare) 新しく置いた手のエンジンの数え上げ (stepOutcomes) を、手を置く前の洗い出し (tree-outcome の possibleOutsOf) と
 * 置いた後の配置の枝分け (tree-frame の splitRaw の outsOf) で 1 回にする。前は同じ代表の品・同じ手を 2 回数え上げていた (大の木の冷えた組み直しの 2 割前後)。
 * 共有するのはエンジンの数え上げだけ (品・手の鍵・お告げ・エンジンの設定で決まる)。結果の分け (当たりの札・側の鍵・削減の枠 = 箱の札 b.outs を見る所) は今どおり両方で別に分ける
 * = 枝の分け方は変わらない。同じ中身 (itemKeyOf) の行き先は 1 つにまとめた形 (配置の枝分けが前から使っている形)
 */
import { stageTuning, type PatchData, type StageItem } from "../../craft-stage/engine";
import { stepOutcomesOrTooMany, type StepOutcome } from "../sim-engine/outcomes";
import { itemKeyOf } from "./tree-sample-key";
import { putCapped } from "./tree-sample";
import { floorKeyOf } from "./tree-whittle";

/** 覚えの上限 (データごと) */
const MAX = 20000;
const MEMO = new WeakMap<PatchData, Map<string, StepOutcome[] | null | "tooMany">>();
/**
 * 品 item に手 key (お告げ omens) を 1 回打った行き先 (同じ中身の行き先は 1 つ、p は足す)。答えはエンジンの stepOutcomesOrTooMany そのまま (void も入る)。
 * 鍵は品の中身・下限 (削減の持ち回り)・手・お告げ・エンジンの設定。返す一覧と品は使い回すので書き換えない (下限の持ち回りは品ごとの別表で、同じ鍵なら同じ答え)
 */
export function stepOutsShared(data: PatchData, item: StageItem, key: string, omens: readonly string[]): StepOutcome[] | null | "tooMany" {
  let m = MEMO.get(data);
  if (!m) MEMO.set(data, (m = new Map()));
  const k = `${key}|${omens.join(",")}|${JSON.stringify(stageTuning())}|${floorKeyOf(item)}|${itemKeyOf(item)}`;
  if (m.has(k)) return m.get(k)!;
  const r = stepOutcomesOrTooMany(data, item, key, omens, { merge: (x) => itemKeyOf(x.item) });
  putCapped(m, k, r, MAX);
  return r;
}
