/**
 * tree-step-memo.ts — (run F11 ⑦) 新しく置いた手のエンジンの数え上げ (stepOutcomes) を、手を置く前の洗い出し (tree-outcome の possibleOutsOf) と
 * 置いた後の配置の枝分け (tree-frame の splitRaw の outsOf) で 1 回にする。前は同じ代表の品・同じ手を 2 回数え上げていた (大の木の冷えた組み直しの 2 割前後)。
 * 共有するのはエンジンの数え上げだけ (品・手の鍵・お告げ・エンジンの設定で決まる)。結果の分け (当たりの札・側の鍵・削減の枠 = 箱の札 b.outs を見る所) は今どおり両方で別に分ける
 * = 枝の分け方は変わらない。同じ中身 (itemKeyOf) の行き先は 1 つにまとめた形 (配置の枝分けが前から使っている形)
 */
import { stageTuning, unrevealedOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { stepOutcomesByCard, stepOutcomesOrTooMany, type StepOutcome } from "../sim-engine/outcomes";
import { itemKeyOf } from "./tree-sample-key";
import { putCapped } from "./tree-sample";
import { floorKeyOf } from "./tree-whittle";
import { flag, type Flag } from "../../../web/release-flags";

/**
 * (hand A9d、スイッチ splitByKind) 同じ中身の行き先の鍵 = 付いた MOD と消えた MOD の並び。1 回の数え上げの行き先は同じ打つ前の品から作るので、
 * 付いた・消えた MOD の並びが同じなら品も同じ (前の itemKeyOf = 品を丸ごと JSON と同じまとまり)。偉大なる高貴の数千本で品を丸ごと文字にしていたのが重かった (置く 1 回の 1 位)
 */
// 付いた順は鍵に入れない (A → B と B → A で付いた品は同じ = 前の鍵でも 1 つにまとまっていた。順を入れると偉大なる高貴の行き先が倍近くに増えた)
// MOD の札は modId・段・側・印だけ (付く MOD の値は段の下限で段から決まる = エンジンの数え上げの LOW。消える MOD は下の値まで)。前は MOD を丸ごと JSON にして、置く 1 回の 60ms ほど
const modSig = (m: StageMod): string => `${m.modId}~${m.tierIndex}~${m.side}~${m.crafted ? 1 : 0}${m.desecrated ? 1 : 0}${m.fractured ? 1 : 0}${m.unrevealed ? 1 : 0}${m.abyssMark ? 1 : 0}`;
// 消える MOD だけは値も入れる (同じ MOD が 2 つ並ぶ品 = hand D14 で、段が同じで値の違う 2 つのどちらが消えたかを分ける。消えるのは 1〜2 個なので軽い)
const branchKeyOf = (x: StepOutcome): string => `${x.added.map(modSig).sort().join("+")}#${x.removed.map((m) => `${modSig(m)}~${m.values.join("/")}`).sort().join("+")}`;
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
  const r = stepOutcomesOrTooMany(data, item, key, omens, { merge: flag("splitByKind" as Flag) ? branchKeyOf : (x) => itemKeyOf(x.item) });
  putCapped(m, k, r, MAX);
  return r;
}
const CARD_MEMO = new WeakMap<PatchData, Map<string, StepOutcome[] | null | "tooMany">>();
/**
 * (スイッチ outsByCard + splitByKind、hand A9e) stepOutsShared の札まとめ版: エンジンの stepOutcomesByCard で、同じ札 (tree-outs-kind の kindCards) の行き先を 1 つに
 * (p は足す、品は一番重い 1 本の道)。鍵に札を決める狙いの一覧 sig を足す。行き先に未発現が出る手は undefined (呼ぶ側は 1 本ずつの道 stepOutsShared へ)
 */
export function stepOutsByCardShared(data: PatchData, item: StageItem, key: string, omens: readonly string[], c: { card: (m: StageMod) => string; sig: string }): StepOutcome[] | null | "tooMany" | undefined {
  let m = CARD_MEMO.get(data);
  if (!m) CARD_MEMO.set(data, (m = new Map()));
  const k = `${key}|${omens.join(",")}|${JSON.stringify(stageTuning())}|${floorKeyOf(item)}|${itemKeyOf(item)}|${c.sig}`;
  if (!m.has(k)) putCapped(m, k, stepOutcomesByCard(data, item, key, omens, { card: c.card }), MAX);
  const r = m.get(k)!;
  return Array.isArray(r) && r.some((o) => !o.void && unrevealedOf(o.item)) ? undefined : r;
}
