/**
 * tree-ideal-first.ts — 組む順 2 段の当たりの道と「次へ」の順 (S-142r、スイッチ buildHitsFirst)。
 * 前の置き方 (スイッチ treeIdealFirst、完成を押すまで組んでいる道の横の枝を灰色) は treeTidyOnDone (本番) の下で通らないので 11-16 に消した (整理 ①)。
 * 覚えておく物は無く、手の付き方だけで決まる (開き直しても同じ)
 */
import { bothOf, type TreeBox, type TreeDoc } from "./tree-model";
import { flowOnce } from "./tree-flow-once";
import { flag } from "../../../web/release-flags";

/**
 * (スイッチ idealOne、辞書 12 節・view D12・layout B10・B11・end D4、12-06) 理想手の道を 1 本に: 「次へ」の順・幹・D4 の移しの守りも消す系で狙った結果を辿る。
 * 外れが消えた (消去の狙い) と避けられない狙いが消えた (手の結果の箱が全部狙いが消えた = 削減・抹消・結晶化で ☑ を狙って消す) を通す。
 * 箱の種類と自動の ↩ (end D1・E4) は変えない (11-16 の junkGoneHit は ↩ の付き方まで変えて完成率が落ちた)
 */
const oneOn = (): boolean => flag("idealOne");
/** 全部「狙いが消えた」の子を道に通すのは sureGone の前だけ (sureGone は餌の消えを狙いが消えたにしないので、外れを通さない。hand C2・view D12、オーナー 12-06 r/d-e9e07f0b55) */
const lostPass = (): boolean => !flag("sureGone");
/** 手の結果の箱が全部「狙いが消えた」(どの人も ☑ を失う = その消え方が手の狙い) */
const allLost = (d: TreeDoc, b: TreeBox): boolean => { const p = d.boxes[b.parent ?? ""]; const os = (p?.outs ?? []).filter((o) => !!d.boxes[o]); return os.length > 0 && os.every((o) => d.boxes[o]!.out === "lost"); };
/** 狙いが消えたの箱のうち ☑ の付いた物 (札の g:) を先に辿る */
const gotFirst = (b: TreeBox): number => (b.out === "lost" && /(^|;)g:/.test(b.junkKey ?? "") ? 0 : 1);

export interface IdealPath {
  /** 組んでいる道の箱 (スタートから一番下の手の箱まで。道の先の結果の箱は含まない。buildHitsFirst の間は当たりの道の箱を全部) */ path: ReadonlySet<string>;
  /** (buildHitsFirst) 当たりの道の未設定の箱を左の枝から深くの順 (「次へ」の順、S-142r ①)。② の後は空 */ order?: readonly string[];
}

const memo = new WeakMap<TreeDoc, { key: string; v: IdealPath | null }>();

/** 組んでいる道 (buildHitsFirst の当たりの道。スイッチが閉じている・スタートが無い木は null) */
export const idealPath = (d: TreeDoc): IdealPath | null => (d.boxes.start ? flowOnce("path", d, null, () => (oneOn() ? oneRaw(d) : pathRaw(d))) : null);
/** (idealOne) 当たりの道 + 外れが消えた + 避けられない狙いが消えた。2 つ狙いの片方だけ当たりは今の当たりの道のまま入れる (幹・次への順を変えない) */
const oneMemo = new WeakMap<TreeDoc, { key: string; v: IdealPath }>();
function oneRaw(d: TreeDoc): IdealPath {
  const key = routeKey(d), m = oneMemo.get(d);
  if (m?.key === key) return m.v;
  const v = hitsWalk(d, true, false, lostPass());
  oneMemo.set(d, { key, v });
  return v;
}
function pathRaw(d: TreeDoc): IdealPath | null {
  // 木の形と手の付き方だけで決まるので、それを鍵にして同じ木では 1 回だけ数える (箱ごとに呼ばれる)
  const key = Object.values(d.boxes).map((b) => `${b.id}:${b.outs.join(",")}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? "b" : ""}${b.done ?? ""}${b.doneNow ? "n" : ""}`).join("|");
  const m = memo.get(d);
  if (m?.key === key) return m.v;
  const v = hitsWalk(d);
  memo.set(d, { key, v });
  return v;
}
/**
 * (S-142p ⑥) 描く所 (レーン・1 列・隠す間) の道 = 理想手の道 (idealRoute。消去などの「外れが消えた」もたどる)。スタートの無い木は null。
 * 自動の ↩・幹のまとめ (tree-judge-link) と「次へ」の順は idealPath のまま (前の実験 junkGoneHit は自動の ↩ まで変えて完成率が落ちた)。
 * 後半の通らない道 (laneMemo・hitsWalk(d, true)) は 12-03 に消した (死蔵の片付け)
 */
export function lanePath(d: TreeDoc): IdealPath | null {
  return idealPath(d) ? idealRoute(d) : null;
}
/** 箱の「次へ」の順 (buildHitsFirst の ① の間の当たりの道の未設定だけ。ほかは null = 今どおり上の段から) */
export function idealRank(d: TreeDoc, id: string): number | null {
  const o = idealPath(d)?.order;
  if (!o?.length) return null;
  const i = o.indexOf(id);
  return i < 0 ? null : i;
}

/** 「次へ」の並べ: ① の当たりの道の未設定を先に左の枝から深く、ほかは上の段から・同じ段は左から (end A8 のまま) */
export function nextCmp(d: TreeDoc): (a: string, z: string) => number {
  const r = (id: string): number => idealRank(d, id) ?? Infinity;
  return (a, z) => r(a) - r(z) || d.boxes[a]!.y - d.boxes[z]!.y || d.boxes[a]!.x - d.boxes[z]!.x;
}

/** 完成への道の結果 (end D1 と同じ当たり・打った後に、通り抜け・分かれ目) */
const HIT_SIDE: ReadonlySet<string> = new Set(["hit", "any", "pass", "branch"]);
/** 当たりの道に入る結果か (消去などの「外れが消えた」は入れない。実験 junkGoneHit は 11-16 にやめた) */
export const onHitSide = (out: string | undefined): boolean => !!out && HIT_SIDE.has(out);
const RANK = ["hit", "any", "pass", "branch", "lost", "junkGone", "junk", "blocked"];

/**
 * (S-142r) 当たりの道 = スタートから完成への道の結果だけをたどった箱を全部。灰色は無し (どの箱も押せる)。
 * 当たりの道に未設定が残る間 (①) の「次へ」の順は、当たりの道を左の枝から深く → その後に残りを上の段から。道は左端の幹のために返す
 */
function hitsWalk(d: TreeDoc, gone = false, part = false, lost = false): IdealPath {
  const onSide = (k: string): boolean => { const b = d.boxes[k]!; return (onHitSide(b.out) || (gone && b.out === "junkGone") || (lost && b.out === "lost" && allLost(d, b))) && !(part && bothPartOf(d, b)); };
  const path = new Set<string>(), order: string[] = [];
  const open = (id: string): boolean => { const b = d.boxes[id]; return !!b && !b.hand && !b.back && !b.done && !b.split?.length; };
  const kids = (id: string): string[] => (d.boxes[id]?.outs ?? []).filter((o) => !!d.boxes[o]).map((o, i) => ({ o, i })).sort((a, z) => RANK.indexOf(d.boxes[a.o]!.out) - RANK.indexOf(d.boxes[z.o]!.out) || (lost ? gotFirst(d.boxes[a.o]!) - gotFirst(d.boxes[z.o]!) : 0) || a.i - z.i).map((x) => x.o);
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
 * (S-142t、sim-tree.md 有効。スイッチ idealRule は見ず常に効く) 理想手の道を 1 か所で決める (11-21 オーナー「理想手で狙った通りの道はすべて表示するんよ普通。」
 * 「理想手のルールしっかり作らんと非表示になるぞ偉大に見たいに」)。理想手の道 = スタートから狙いどおりの結果だけを辿った箱。
 * 狙いどおり = 当たり・打った後・通り抜け・分かれ目・外れが消えた (消去の狙い)。ただし 2 つ狙いの片方だけ当たり (hand C8 ②) は外れの道。
 * レーン・1 列・理想手だけの表示・畳み・重ね・隠すが全部この組を見る。自動の ↩・幹のまとめ (end D1・D4) と「次へ」の順は idealPath (当たりの道) のまま
 */
const routeMemo = new WeakMap<TreeDoc, { key: string; v: IdealPath }>();
/** 画面の木・並べ直しの間 (flowScope) は 1 回の描きで 1 回 (箱ごとに木全体の鍵を作ると 184 箱で 0.75 秒)。ほかは木の形の鍵で覚える */
export const idealRoute = (d: TreeDoc): IdealPath => flowOnce("route", d, null, () => routeRaw(d));
const routeKey = (d: TreeDoc): string => Object.values(d.boxes).map((b) => `${b.id}:${b.out}:${b.outs.join(",")}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? "b" : ""}${b.done ?? ""}:${b.junkKey ?? ""}`).join("|");
function routeRaw(d: TreeDoc): IdealPath {
  const key = routeKey(d);
  const m = routeMemo.get(d);
  if (m?.key === key) return m.v;
  const v = d.boxes.start ? hitsWalk(d, true, true, oneOn() && lostPass()) : { path: new Set<string>(), order: [] };
  routeMemo.set(d, { key, v });
  return v;
}
/** 理想手の道の箱 (スイッチ idealRule が閉じている・スタートが無い木は null = 今までの見方のまま) */
export const routeSet = (d: TreeDoc): ReadonlySet<string> | null => (d.boxes.start ? idealRoute(d).path : null);
/**
 * (hand C8 ②) 2 つ狙いの片方だけ当たり = 同じ手の結果に「2 つとも付いた」の箱があり、自分は狙い 1 つだけの当たり (もう 1 つは外れ MOD)。外れの道。
 * 11-21 オーナー「２ＭＯＤ狙いＭＯＤとしてねらってんなら1個ハズレＭＯＤの道はハズレの道としてだから非表示では　１ＭＯＤで狙ってんなら理想手通りだから表示」
 */
export function bothPartOf(d: TreeDoc, b: TreeBox): boolean {
  if (b.out !== "hit" || bothOf(b.junkKey).length) return false;
  return (d.boxes[b.parent ?? ""]?.outs ?? []).some((o) => { const c = d.boxes[o]; return c?.out === "hit" && bothOf(c.junkKey).length > 0; });
}
