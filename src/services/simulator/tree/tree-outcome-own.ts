/**
 * tree-outcome-own.ts — 箱の当たりの札と g: の箱の狙いの覚え (tree-outcome の plainOutcomeOf が分岐 1 つごとに引く)。
 * 12-18 に tree-outcome から分けた (置いた瞬間の固まり、オーナーの要望 538c296b。tree-outcome が 500 行を超えるため)
 */
import { sameModId } from "../../craft-stage/engine";
import { aimKey, bothOf, boxAims, type Aim, type TreeBox, type TreeDoc } from "./tree-model";
import { gotOf } from "./tree-keep";

/** 箱の当たりの札 (v) = この手の当たりの箱の ☑ と、g: の箱を作った時の ☑ で付いた狙い (got。tree-outcome から移した物) */
// 「2 つとも付いた」の箱 (鍵 a:、hand C8) の組の狙いも札に入れる: 同じ段の「いずれか」2 本は 2 本目だけの当たりの箱が無いので、
// 箱の狙い (1 本目) だけだと 2 本目が札に無く、2 つ付いた人も 1 本目の当たりになって「2 つとも付いた」の箱の見本が作れなかった (start E8 の「いずれか」、11-15 夜)
// 分岐 1 つごとに呼ばれる: 同じ箱・下の箱 (札・鍵)・完成形の狙いなら前の答え (比べは参照と modId だけ、変われば作り直す)。重なり外しは 1 回の通し (前は札の数の 2 乗で、
// 結果の箱 18 個のリフォージの手を置いた瞬間に 2〜3 秒固まった、オーナーの要望 538c296b 12-18。中身と並びは前と同じ = 最初に出た物を残す)。g: の箱の狙い (got) も同じ覚えに
const OWN_MEMO = new WeakMap<object, { snap: unknown[]; v: Aim[]; got: Aim[] }>();
const snapOf = (doc: TreeDoc, b: Pick<TreeBox, "outs">): unknown[] => {
  const snap: unknown[] = [doc, b.outs.length, doc.memoAims, ...(doc.memoAims ?? []).map((g) => g.modId)];
  for (const id of b.outs) { const c = doc.boxes[id]; snap.push(id, c, c?.out, c?.aim, c?.aim?.modId, c?.aim?.tier, c?.anyOf, c?.junkKey); }
  return snap;
};
/** 覚えた時と同じか (snapOf と同じ並びを、配列を作らずに比べる) */
const sameSnap = (s: unknown[], doc: TreeDoc, b: Pick<TreeBox, "outs">): boolean => {
  const gs = doc.memoAims ?? [];
  if (s.length !== 3 + gs.length + b.outs.length * 8 || s[0] !== doc || s[1] !== b.outs.length || s[2] !== doc.memoAims) return false;
  for (let i = 0; i < gs.length; i++) if (!Object.is(s[3 + i], gs[i]!.modId)) return false; // 覚えた時の値と同じか (当たりの比べではない)
  let o = 3 + gs.length;
  for (const id of b.outs) {
    const c = doc.boxes[id];
    if (s[o] !== id || s[o + 1] !== c || s[o + 2] !== c?.out || s[o + 3] !== c?.aim || !Object.is(s[o + 4], c?.aim?.modId) || s[o + 5] !== c?.aim?.tier || s[o + 6] !== c?.anyOf || s[o + 7] !== c?.junkKey) return false;
    o += 8;
  }
  return true;
};
export const ownMemoOf = (doc: TreeDoc, b: Pick<TreeBox, "outs">): { v: Aim[]; got: Aim[] } => {
  const was = OWN_MEMO.get(b);
  if (was && sameSnap(was.snap, doc, b)) return was;
  const goal = new Map((doc.memoAims ?? []).map((g) => [g.modId, g] as const)), seen = new Set<string>();
  const xs = b.outs.flatMap((id) => { const c = doc.boxes[id]; return c?.out === "hit" && c.aim ? [...boxAims(c), ...bothOf(c.junkKey).flatMap((m) => { const g = goal.get(m); return g ? [g] : []; })] : []; });
  const v = xs.filter((a) => { const k = `${aimKey(a)}#${a.anyEle ?? 0}`; if (seen.has(k)) return false; seen.add(k); return true; });
  const got = b.outs.flatMap((id) => gotOf(doc.boxes[id]?.junkKey).map((m) => (doc.memoAims ?? []).find((g) => sameModId(g.modId, m)) ?? { modId: m, tier: 99 }));
  const r = { snap: snapOf(doc, b), v, got };
  OWN_MEMO.set(b, r);
  return r;
};
