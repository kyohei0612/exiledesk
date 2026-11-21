/**
 * tree-ideal-first.ts — 組む順 2 段の当たりの道と「次へ」の順 (S-142j ⑤、スイッチ buildHitsFirst)。
 * 前の S-142i (スイッチ treeIdealFirst、完成を押すまで組んでいる道の横の枝を灰色) は treeTidyOnDone (本番) の下で通らないので 11-16 に消した (整理 ①)。
 * 覚えておく物は無く、手の付き方だけで決まる (開き直しても同じ)
 */
import { bothOf, type TreeBox, type TreeDoc } from "./tree-model";
import { flag, type Flag } from "../../../web/release-flags";

export interface IdealPath {
  /** 組んでいる道の箱 (スタートから一番下の手の箱まで。道の先の結果の箱は含まない。buildHitsFirst の間は当たりの道の箱を全部) */ path: ReadonlySet<string>;
  /** (buildHitsFirst) 当たりの道の未設定の箱を左の枝から深くの順 (「次へ」の順、S-142j ⑤ ①)。② の後は空 */ order?: readonly string[];
}

const memo = new WeakMap<TreeDoc, { key: string; v: IdealPath | null }>();

/** 組む順 2 段 (S-142j ⑤、スイッチ buildHitsFirst、開発版だけ・実験)。treeTidyOnDone と一緒に効く */
export const hitsOn = (): boolean => flag("buildHitsFirst");
/** 組んでいる道 (buildHitsFirst の当たりの道。スイッチが閉じている・スタートが無い木は null) */
export function idealPath(d: TreeDoc): IdealPath | null {
  if (!hitsOn() || !d.boxes.start) return null;
  // 木の形と手の付き方だけで決まるので、それを鍵にして同じ木では 1 回だけ数える (箱ごとに呼ばれる)
  const key = Object.values(d.boxes).map((b) => `${b.id}:${b.outs.join(",")}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? "b" : ""}${b.done ?? ""}${b.doneNow ? "n" : ""}`).join("|");
  const m = memo.get(d);
  if (m?.key === key) return m.v;
  const v = hitsWalk(d);
  memo.set(d, { key, v });
  return v;
}
/** 描く所のレーンの道は「外れが消えた」も入れるか (S-142p ⑥、スイッチ laneGone、開発版だけ) */
export const laneGoneOn = (): boolean => flag("laneGone" as Flag);
const laneMemo = new WeakMap<TreeDoc, { key: string; v: IdealPath | null }>();
/**
 * (S-142p ⑥) 描く所 (レーン・1 列・隠す間) の道。laneGone の間は消去などの「外れが消えた」もたどる (理想手で狙った消去の後もレーンが続く)。
 * 自動の ↩・幹のまとめ (tree-judge-link) と「次へ」の順は idealPath のまま (前の実験 junkGoneHit は自動の ↩ まで変えて完成率が落ちた = S-50g)
 */
export function lanePath(d: TreeDoc): IdealPath | null {
  const ip = idealPath(d);
  if (ip && idealRuleOn()) return idealRoute(d);
  if (!ip || !laneGoneOn()) return ip;
  const key = Object.values(d.boxes).map((b) => `${b.id}:${b.out}:${b.outs.join(",")}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? "b" : ""}${b.done ?? ""}`).join("|");
  const m = laneMemo.get(d);
  if (m?.key === key) return m.v;
  const v = hitsWalk(d, true);
  laneMemo.set(d, { key, v });
  return v;
}
/** 箱の「次へ」の順 (buildHitsFirst の ① の間の当たりの道の未設定だけ。ほかは null = 今どおり上の段から) */
export function idealRank(d: TreeDoc, id: string): number | null {
  const o = idealPath(d)?.order;
  if (!o?.length) return null;
  const i = o.indexOf(id);
  return i < 0 ? null : i;
}

/** 「次へ」の並べ: ① の当たりの道の未設定を先に左の枝から深く、ほかは上の段から・同じ段は左から (S-89b のまま) */
export function nextCmp(d: TreeDoc): (a: string, z: string) => number {
  const r = (id: string): number => idealRank(d, id) ?? Infinity;
  return (a, z) => r(a) - r(z) || d.boxes[a]!.y - d.boxes[z]!.y || d.boxes[a]!.x - d.boxes[z]!.x;
}

/** 完成への道の結果 (S-50g と同じ当たり・打った後に、通り抜け・分かれ目) */
const HIT_SIDE: ReadonlySet<string> = new Set(["hit", "any", "pass", "branch"]);
/** 当たりの道に入る結果か (消去などの「外れが消えた」は入れない。実験 junkGoneHit は 11-16 にやめた = S-50g) */
export const onHitSide = (out: string | undefined): boolean => !!out && HIT_SIDE.has(out);
const RANK = ["hit", "any", "pass", "branch", "lost", "junkGone", "junk", "blocked"];

/**
 * (S-142j ⑤) 当たりの道 = スタートから完成への道の結果だけをたどった箱を全部。灰色は無し (どの箱も押せる)。
 * 当たりの道に未設定が残る間 (①) の「次へ」の順は、当たりの道を左の枝から深く → その後に残りを上の段から。道は左端の幹のために返す
 */
function hitsWalk(d: TreeDoc, gone = false, part = false): IdealPath {
  const onSide = (k: string): boolean => { const b = d.boxes[k]!; return (onHitSide(b.out) || (gone && b.out === "junkGone")) && !(part && bothPartOf(d, b)); };
  const path = new Set<string>(), order: string[] = [];
  const open = (id: string): boolean => { const b = d.boxes[id]; return !!b && !b.hand && !b.back && !b.done && !b.split?.length; };
  const kids = (id: string): string[] => (d.boxes[id]?.outs ?? []).filter((o) => !!d.boxes[o]).map((o, i) => ({ o, i })).sort((a, z) => RANK.indexOf(d.boxes[a.o]!.out) - RANK.indexOf(d.boxes[z.o]!.out) || a.i - z.i).map((x) => x.o);
  const dfs = (id: string): void => {
    if (path.has(id)) return;
    path.add(id);
    if (open(id) && id !== "start") order.push(id);
    for (const k of kids(id)) if (onSide(k)) dfs(k);
  };
  dfs("start");
  if (open("start")) order.unshift("start");
  // 灰色にはしない (S-142k の「組んでいる間は自由に手を置ける」のまま。11-14 ブラック 105 の直し)。組む順は「次へ」の案内の順だけ
  return { path, order };
}


/**
 * (S-142t 案、スイッチ idealRule、開発版だけ) 理想手の道を 1 か所で決める (11-21 オーナー「理想手で狙った通りの道はすべて表示するんよ普通。」
 * 「理想手のルールしっかり作らんと非表示になるぞ偉大に見たいに」)。理想手の道 = スタートから狙いどおりの結果だけを辿った箱。
 * 狙いどおり = 当たり・打った後・通り抜け・分かれ目・外れが消えた (消去の狙い)。ただし 2 つ狙いの片方だけ当たり (S-22d ②) は外れの道。
 * レーン・1 列・理想手だけの表示・畳み・重ね・隠すが全部この組を見る。自動の ↩・幹のまとめ (S-50g) と「次へ」の順は idealPath (当たりの道) のまま
 */
export const idealRuleOn = (): boolean => flag("idealRule" as Flag);
const routeMemo = new WeakMap<TreeDoc, { key: string; v: IdealPath }>();
export function idealRoute(d: TreeDoc): IdealPath {
  const key = Object.values(d.boxes).map((b) => `${b.id}:${b.out}:${b.outs.join(",")}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? "b" : ""}${b.done ?? ""}:${b.junkKey ?? ""}`).join("|");
  const m = routeMemo.get(d);
  if (m?.key === key) return m.v;
  const v = d.boxes.start ? hitsWalk(d, true, true) : { path: new Set<string>(), order: [] };
  routeMemo.set(d, { key, v });
  return v;
}
/** 理想手の道の箱 (スイッチ idealRule が閉じている・スタートが無い木は null = 今までの見方のまま) */
export const routeSet = (d: TreeDoc): ReadonlySet<string> | null => (idealRuleOn() && d.boxes.start ? idealRoute(d).path : null);
/**
 * (S-22d ②) 2 つ狙いの片方だけ当たり = 同じ手の結果に「2 つとも付いた」の箱があり、自分は狙い 1 つだけの当たり (もう 1 つは外れ MOD)。外れの道。
 * 11-21 オーナー「２ＭＯＤ狙いＭＯＤとしてねらってんなら1個ハズレＭＯＤの道はハズレの道としてだから非表示では　１ＭＯＤで狙ってんなら理想手通りだから表示」
 */
export function bothPartOf(d: TreeDoc, b: TreeBox): boolean {
  if (b.out !== "hit" || bothOf(b.junkKey).length) return false;
  return (d.boxes[b.parent ?? ""]?.outs ?? []).some((o) => { const c = d.boxes[o]; return c?.out === "hit" && bothOf(c.junkKey).length > 0; });
}
