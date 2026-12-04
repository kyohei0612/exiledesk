/**
 * tree-ideal-hide.ts — 完成を押すまで、まだ手を決めていない外れの箱を隠す (end A3、スイッチ idealHide)。
 * オーナー 11-15「ハズレMODは非表示の方が分かりやすい…完成の理想ルートだけ表示させておいて、どんどん作っていく方が多分いい」
 * 「理想形以外は一旦全部非表示で理想MODが全て終わった後に未設定をばーん」「ライトアップ削除でグレーアウトを非表示で行こうか」
 * 「狙い無しは自分で付けてるから非表示扱いじゃないよね」(ブラック 121 経由)。
 * 隠す = 外れ・狙いが消えた・塞がったの結果の箱で、手・分かれ目・完成 / 失敗・人の付けた ↩ が無い物 (自動の ↩ だけの箱も隠す)。
 * 狙い無しの手の結果 (打った後・外れが消えた) と当たりの箱は隠さない。完成 (main) の印が 1 つでも付いた木は何も隠さない (完成を押すと一気に出る)。
 * 木の中身は変えず、描かない・数えないだけ (消去の続きを畳む stripHidden と同じ口で効かせる)
 */
import type { TreeBox, TreeDoc } from "./tree-model";
import { bothPartOf, lanePath, routeSet } from "./tree-ideal-first";
import { flowOnce } from "./tree-flow-once";
import { foldAwayRaw, stripOpen } from "./tree-strip-fold";

/** 隠す結果の種類 (狙いを持って打って狙い通りにいかなかった結果) */
const HIDE_OUT: ReadonlySet<string> = new Set(["junk", "lost", "blocked"]);
const NONE: ReadonlySet<string> = new Set();
const memo = new WeakMap<TreeDoc, { key: string; v: ReadonlySet<string> }>();
/** (C11 の直し) レーンの残りが畳みの裏かを見ている間の仮の答え (畳みはこの答えを読むので、同じ木の 2 回目はこれを返して輪にしない) */
const trying = new Map<TreeDoc, ReadonlySet<string>>();

/** 今隠す箱 (スイッチが閉じている・完成の印がある木は空) */
export function idealHidden(d: TreeDoc): ReadonlySet<string> {
  const t = trying.get(d);
  if (t) return t;
  return flowOnce("ideal", d, null, () => hiddenRaw(d)); // 画面の木は同じ流れで 1 回 (run F11、スイッチ drawOnce)
}
function hiddenRaw(d: TreeDoc): ReadonlySet<string> {
  const bs = Object.values(d.boxes);
  // (S-142p、sim-tree-i2.md 有効。スイッチ laneBuild は見ず常に効く) 完成を押した後も、理想手のレーン (当たりの道) に未設定が残る間は隠したまま。
  // レーンを全部組み終えた時に未設定をまとめて出す (11-21 オーナー「完成させたツリーはグレーアウトさせずに残しておく。を繰り返したら」「そのあとに未設定が多分右側に出現する」)
  const main = bs.some((b) => b.done === "main"), rest = lanePath(d)?.order ?? [];
  if (main && !rest.length) return NONE;
  // (view D14) 完成の印が無くてもレーンを移さず、組んだ枝はそのまま描く (11-25 オーナー r/hq6tgo6r「実際完成しないからそのまま表示したら？」)
  const key = (main ? `${rest.join(",")}#${[...stripOpen.value].join(",")}#` : "") + bs.map((b) => `${b.id}:${b.out}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? (b.autoBack ? "a" : "b") : ""}${b.done ?? ""}`).join("|");
  const m = memo.get(d);
  if (m?.key === key) return m.v;
  const part = true, route = routeSet(d);
  // (S-142t 案、スイッチ idealRule) 理想手の道の箱は隠さない
  const v = new Set(bs.filter((b) => (HIDE_OUT.has(b.out) || (part && bothPart(d, b))) && !b.hand && !b.split?.length && !b.done && (!b.back || !!b.autoBack) && !route?.has(b.id)).map((b) => b.id));
  // (view D14) 結果が全部隠す箱になる手 (☑ の無い古の冒涜など) は、その結果を未設定で出す (最後に置いた手の行き先が消えない)
  for (const b of bs) if (b.hand && b.outs.length && b.outs.every((o) => v.has(o))) for (const o of b.outs) v.delete(o);
  // (sim-rules-layout C11・end A4、要望 ea0d6afb・e5cb3f11 12-04) レーンの残りが全部畳み・兄弟の重ねの裏 (未設定に数えない箱) なら、レーンは組み終えた = 隠した外れを出す。
  // 前は重ねの裏の手の無い箱でいつまでも隠し、外れへ戻る ↩ の要確認が描かない箱を指して直す所が無かった (ごめんねさん「要確認が出るも、その後の対処が見当たらない」)
  const out = main && done(d, v, rest) ? NONE : v;
  memo.set(d, { key, v: out });
  return out;
}
/** レーンの残り rest が全部、v を隠した時の畳みの裏か (覚えを使わずに畳みを作る。畳みが読む idealHidden はその間 v を返す) */
function done(d: TreeDoc, v: ReadonlySet<string>, rest: readonly string[]): boolean {
  trying.set(d, v);
  try { const away = foldAwayRaw(d); return rest.every((id) => away.has(id)); } finally { trying.delete(d); }
}
/**
 * (hand C8 ②、スイッチ bothPartHide) 2 つ狙いの片方だけ当たり = 同じ手の結果に「2 つとも付いた」の箱があり、自分は狙い 1 つだけの当たり (もう 1 つは外れ MOD)。
 * 外れの道として隠す。11-21 オーナー「２ＭＯＤ狙いＭＯＤとしてねらってんなら1個ハズレＭＯＤの道はハズレの道としてだから非表示では　１ＭＯＤで狙ってんなら理想手通りだから表示」
 */
export const bothPart = (d: TreeDoc, b: TreeBox): boolean => bothPartOf(d, b);

