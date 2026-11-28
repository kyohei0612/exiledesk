/**
 * tree-hit-way.ts — 当たりの箱も外れの付き方で分ける (S-60e2 ②、スイッチ hitWay。11-28 やふさんの要望 7245e087、オーナー「まれにみる根本修正案件じゃん」)。
 * 前は外れの付き方の鍵 `w:` (tree-way-key) を外れ・打った後・狙いが消えたの箱にだけ付け、当たりの箱は付けなかった。同じ手で冒涜の外れが消えた人と
 * 残った人が 1 つの当たりの箱に混ざり、骨の手の箱 (冒涜は 1 つまで、E-60) と同じ枠と見てまとめた後で、残った人に骨が打てず ↩ が外れた (17 段目 4 つ目)。
 * 形は当たりの側の鍵 (S-65e) と同じ: 鍵は狙いの札・ほかの鍵の後ろに付け、洗い出しは同じ狙いで付き方が 2 通り以上の時だけ残し、
 * 回す時は同じ鍵の当たりの箱がある時だけ使う (1 通りの当たり・前に保存した木の当たりの箱は今のまま)。
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import { boxAims, type Aim, type Hand, type OutKind, type TreeBox, type TreeDoc } from "./tree-model";
import { revealedOf, veilPick } from "./tree-veil";
import { joinKeys, stripLv } from "./tree-whittle";
import { hitWayOn, wayKeyOf, wayPart, withoutWay } from "./tree-way-key";
import { sameAim } from "./tree-hand-core";
import { markOf } from "./tree-ele-mark";

type Oc = { out: OutKind; hits: Aim[]; junkKey?: string };
type Out = { out: OutKind; aim: Aim | null; junkKey?: string };

const setKey = <T extends { junkKey?: string }>(o: T, k: string | undefined): T => { const { junkKey: _k, ...rest } = o; return (k ? { ...rest, junkKey: k } : rest) as T; };

/** 手の結果の最後 (handOutcome): 狙いの付いた当たりに、打つ前 → 後の付き方の鍵を一番後ろに足す。kept = 打つ前の ☑ の印 (外れの数え方は外れの箱の鍵と同じ) */
export function hitWayTail<T extends Oc>(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, oc: T, before: StageItem, after: StageItem, kept: ReadonlySet<string> | null | undefined): T {
  // 狙い無しの手 (free) の当たりは「打った後」の箱になる (boxOutOf) ので付けない (枝の突き合わせ S-210 で、鍵付きの打った後の箱に誰も入らなかった)
  if (!hitWayOn() || h?.free || oc.out !== "hit" || !oc.hits.length) return oc;
  // この手で付いた狙いは外れに数えない (打った後の印 = 打つ前の印 + 当たりの札。削減の枠の lvKeyed と同じ)
  const am = kept ? new Set([...kept, ...oc.hits.map((a) => markOf(doc, a))]) : kept;
  const w = wayKeyOf(data, doc, before, after, am, veilPick(h) ? revealedOf(before, after) : null);
  return w ? setKey(oc, joinKeys(oc.junkKey, w)) : oc;
}
/** 当たりの付き方の鍵を外した結果と、外した鍵 (スイッチが閉じていれば外さない) */
export function splitHitWay<T extends Oc>(oc: T): [T, string | undefined] {
  // 外すのは狙いの付いた当たりだけ (札の空の当たり = 打った後の箱へ行く人の鍵は外れの側の鍵 S-60e2 のまま。外すと打った後の鍵付きの箱に入らなかった)
  const w = hitWayOn() && oc.out === "hit" && oc.hits.length ? wayPart(oc.junkKey) : undefined;
  return w ? [setKey(oc, withoutWay(oc.junkKey)), w] : [oc, undefined];
}
/** 鍵の中の付き方の部品 (スイッチが閉じていれば無し)。札の有無を見ない = 当たりの側の鍵 (S-65e) だけ外す所で付き方の鍵を残す (前は札の空で splitHitWay を呼び、付き方の鍵まで捨てた = やふさんの木の 4 つ目が 1 箱のまま) */
export const hitWayOf = (k: string | undefined): string | undefined => (hitWayOn() ? wayPart(k) : undefined);
/** 付き方の鍵を外して f (当たりの側の鍵 S-65e など) を当て、鍵を一番後ろへ戻す */
export const sideThenWay = <T extends Oc>(oc: T, f: (x: T) => T): T => { const [r, w] = splitHitWay(oc), s = f(r); return w ? setKey(s, joinKeys(s.junkKey, w)) : s; };
/** 箱の鍵から付き方の部品を外す (当たりの側の鍵の比べを付き方で割らない。スイッチが閉じていればそのまま) */
export const noHitWay = (k: string | undefined): string | undefined => (hitWayOn() ? withoutWay(k) : k);
/** 回す時: 付き方の鍵 w の付いた同じ狙いの当たりの箱がこの手の下にある時だけ、その鍵にする (無ければ鍵の無いまま = 今の当たりの箱へ) */
export function attachHitWay<T extends Oc>(data: PatchData, doc: TreeDoc, b: Pick<TreeBox, "outs">, oc: T, w: string | undefined): T {
  if (!w || oc.out !== "hit") return oc;
  const k = joinKeys(stripLv(oc.junkKey), w);
  return b.outs.some((id) => { const c = doc.boxes[id]; return c?.out === "hit" && stripLv(c.junkKey) === k && boxAims(c).some((x) => oc.hits.some((a) => sameAim(data, a, x))); }) ? setKey(oc, joinKeys(oc.junkKey, w)) : oc;
}
/** 洗い出し: 同じ狙い (MOD と段) の当たりで付き方が 1 通りだけなら付き方の鍵を外す (中で書き換える) */
export function pruneHitWays(found: Map<string, Out>): void {
  if (!hitWayOn()) return;
  const tag = (e: Out): string => `${e.aim?.modId ?? ""}/${e.aim?.tier ?? ""}`, ways = new Map<string, Set<string>>();
  for (const e of found.values()) if (e.out === "hit") ways.set(tag(e), (ways.get(tag(e)) ?? new Set()).add(wayPart(e.junkKey) ?? ""));
  for (const [k, e] of found) if (e.out === "hit" && wayPart(e.junkKey) && (ways.get(tag(e))?.size ?? 0) < 2) found.set(k, setKey(e, withoutWay(e.junkKey)));
}
/** 回す時の行き先 (outBoxOf の種類の合わせ)・箱の見本の選び: 当たりの箱と当たりの人の付き方の鍵が違えば入れない (鍵の付いた箱へは同じ付き方の人だけ、鍵の無い箱へ鍵の付いた人は入れない) */
export const hitWayBars = (c: Pick<TreeBox, "junkKey" | "out">, oc: { out: OutKind; junkKey?: string }): boolean => hitWayOn() && oc.out === "hit" && c.out === "hit" && wayPart(c.junkKey) !== wayPart(oc.junkKey);
/** setHand の当たりの箱を鍵ごとに分ける時の鍵: 側 (s:) と付き方 (w:) だけの鍵。スイッチが閉じていれば側だけ (今のまま) */
export const hitSplitKey = (k: string | undefined): boolean => { const r = hitWayOn() ? withoutWay(k) : k; return (!!k && !r) || /^s:-?\d+\|-?\d+$/.test(r ?? ""); };
/** setHand: 鍵で分ける当たりの狙いに鍵の無い当たりも並ぶ時は、鍵の無い箱も作る (スイッチの間だけ。付き方の鍵の無い = 付き方の変わらなかった人の箱) */
export const plainToo = (ks: readonly string[], only: readonly Out[] | null, a: Aim, key: (x: Aim) => string): readonly (string | undefined)[] => (hitWayOn() && ks.length && (only ?? []).some((o) => o.out === "hit" && !!o.aim && key(o.aim) === key(a) && !o.junkKey) ? [undefined, ...ks] : ks);
