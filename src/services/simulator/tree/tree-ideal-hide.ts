/**
 * tree-ideal-hide.ts — 完成を押すまで、まだ手を決めていない外れの箱を隠す (S-142n、スイッチ idealHide)。
 * オーナー 11-15「ハズレMODは非表示の方が分かりやすい…完成の理想ルートだけ表示させておいて、どんどん作っていく方が多分いい」
 * 「理想形以外は一旦全部非表示で理想MODが全て終わった後に未設定をばーん」「ライトアップ削除でグレーアウトを非表示で行こうか」
 * 「狙い無しは自分で付けてるから非表示扱いじゃないよね」(ブラック 121 経由)。
 * 隠す = 外れ・狙いが消えた・塞がったの結果の箱で、手・分かれ目・完成 / 失敗・人の付けた ↩ が無い物 (自動の ↩ だけの箱も隠す)。
 * 狙い無しの手の結果 (打った後・外れが消えた) と当たりの箱は隠さない。完成 (main) の印が 1 つでも付いた木は何も隠さない (完成を押すと一気に出る)。
 * 木の中身は変えず、描かない・数えないだけ (消去の続きを畳む stripHidden と同じ口で効かせる)
 */
import type { TreeBox, TreeDoc } from "./tree-model";
import { DEV_BUILD, flag } from "../../../web/release-flags";
import { bothPartOf, lanePath, routeSet } from "./tree-ideal-first";
import { flowOnce } from "./tree-flow-once";
import { outRank } from "./tree-layout";

/** 隠す結果の種類 (狙いを持って打って狙い通りにいかなかった結果) */
const HIDE_OUT: ReadonlySet<string> = new Set(["junk", "lost", "blocked"]);
const NONE: ReadonlySet<string> = new Set();
const memo = new WeakMap<TreeDoc, { key: string; v: ReadonlySet<string> }>();

/** 今隠す箱 (スイッチが閉じている・完成の印がある木は空) */
export function idealHidden(d: TreeDoc): ReadonlySet<string> {
  return flowOnce("ideal", d, null, () => hiddenRaw(d)); // 画面の木は同じ流れで 1 回 (S-196i、スイッチ drawOnce)
}
function hiddenRaw(d: TreeDoc): ReadonlySet<string> {
  const bs = Object.values(d.boxes);
  // (S-142p、スイッチ laneBuild、開発版だけ・案) 完成を押した後も、理想手のレーン (当たりの道) に未設定が残る間は隠したまま。
  // レーンを全部組み終えた時に未設定をまとめて出す (11-21 オーナー「完成させたツリーはグレーアウトさせずに残しておく。を繰り返したら」「そのあとに未設定が多分右側に出現する」)
  if (bs.some((b) => b.done === "main") && !((lanePath(d)?.order?.length ?? 0) > 0)) return NONE;
  // (S-142n4、スイッチ idealHideAll、開発版だけ・案) 完成の印が 1 つも無い間は、理想手の左のレーン 1 本の外を手のある箱も枝ごと全部隠す = 左の木を先に組む形 (11-24)。
  // 戻すで完成の前まで戻った時に、完成の後に組んだ外れの道 (手のある外れの箱とその下) が出たままだった (11-22 オーナー「ハズレMDOも表示されない理想手を組む形に戻して」)
  // (S-142n4 ②、スイッチ builtShow) 完成の印が無くてもレーンを移さず、組んだ枝はそのまま描く (11-25 オーナー r/hq6tgo6r「実際完成しないからそのまま表示したら？」)
  if (!bs.some((b) => b.done === "main") && d.boxes.start && !flag("builtShow")) return leftLaneOff(d);
  const key = bs.map((b) => `${b.id}:${b.out}:${b.hand ? 1 : 0}${b.split?.length ? 1 : 0}${b.back ? (b.autoBack ? "a" : "b") : ""}${b.done ?? ""}`).join("|");
  const m = memo.get(d);
  if (m?.key === key) return m.v;
  const part = true, route = routeSet(d);
  // (S-142t 案、スイッチ idealRule) 理想手の道の箱は隠さない
  const v = new Set(bs.filter((b) => (HIDE_OUT.has(b.out) || (part && bothPart(d, b))) && !b.hand && !b.split?.length && !b.done && (!b.back || !!b.autoBack) && !route?.has(b.id)).map((b) => b.id));
  // (S-142n4 ②、スイッチ builtShow) 結果が全部隠す箱になる手 (☑ の無い古の冒涜など) は、その結果を未設定で出す (最後に置いた手の行き先が消えない)
  if (flag("builtShow")) for (const b of bs) if (b.hand && b.outs.length && b.outs.every((o) => v.has(o))) for (const o of b.outs) v.delete(o);
  memo.set(d, { key, v });
  return v;
}
/**
 * (S-22d ②、スイッチ bothPartHide) 2 つ狙いの片方だけ当たり = 同じ手の結果に「2 つとも付いた」の箱があり、自分は狙い 1 つだけの当たり (もう 1 つは外れ MOD)。
 * 外れの道として隠す。11-21 オーナー「２ＭＯＤ狙いＭＯＤとしてねらってんなら1個ハズレＭＯＤの道はハズレの道としてだから非表示では　１ＭＯＤで狙ってんなら理想手通りだから表示」
 */
export const bothPart = (d: TreeDoc, b: TreeBox): boolean => bothPartOf(d, b);

/**
 * (S-142n3 案、開発版で URL に ?idealOnly を付けた時だけ) 理想手だけを描く試し: スタートから当たり・打った後・通り抜け・分かれ目の結果だけを辿った箱
 * (S-142r の当たりの道と同じ辿り) のほかを全部描かない。並べ方は描く箱だけで今の並べ (S-142j) のまま。11-21 オーナー
 * 「この案Aで理想手のみを表示させて並べてみてくれるか」(ブラック 144 経由)。木の中身・回す・保存は触らない
 */
const IDEAL_SIDE: ReadonlySet<string> = new Set(["hit", "any", "pass", "branch"]);
export const idealOnlyOn = (): boolean => DEV_BUILD && typeof location !== "undefined" && new URLSearchParams(location.search).has("idealOnly");
export function idealOnlyHidden(d: TreeDoc): ReadonlySet<string> {
  if (!idealOnlyOn() || !d.boxes.start) return NONE;
  return offPath(d);
}
/**
 * (S-142n4) 完成の印が無い間に描く = 理想手の道のうち左のレーン 1 本 (左の木)。ほかは理想手の枝も含めて全部隠す。
 * 左のレーン = スタートから、理想手の子を兄弟の順 (結果の順 outRank → 手の結果の並び) に見て、下にまだ組む箱 (手・↩・完成 / 失敗・分かれ目の無い箱) が
 * 残る一番左の子を辿った 1 本 (どこにも残らなければ一番左の子)。11-24 オーナー「左ツリーを途中分岐させようがまず一旦全部非表示にさせてくれ、
 * 左ツリー完成ボタン後理想手のみ表示させてまず組ませる」(r/itsZsY1o、ブラック 154 経由)
 */
function leftLaneOff(d: TreeDoc): ReadonlySet<string> {
  const route = routeSet(d);
  if (!route) return offPath(d);
  const open = (b: TreeBox): boolean => !b.hand && !b.back && !b.done && !b.split?.length;
  const seen = new Set<string>(), hasOpen = (id: string): boolean => { if (seen.has(id)) return false; seen.add(id); const b = d.boxes[id]; return !!b && (open(b) || b.outs.some((k) => route.has(k) && hasOpen(k))); };
  const lane = new Set<string>();
  for (let id: string | undefined = "start", n = 0; id && !lane.has(id) && n < 500; n++) {
    lane.add(id);
    const kids: string[] = (d.boxes[id]?.outs ?? []).filter((k) => route.has(k) && d.boxes[k]).map((k, i) => ({ k, i })).sort((a, z) => outRank(d.boxes[a.k]!) - outRank(d.boxes[z.k]!) || a.i - z.i).map((x) => x.k);
    id = kids.find((k) => { seen.clear(); return hasOpen(k); }) ?? kids[0];
  }
  return new Set(Object.keys(d.boxes).filter((id) => !lane.has(id)));
}
/** 理想手の道の外の箱 (S-142t ① の辿り、スイッチ idealRule が閉じていれば S-142r の当たりの道) */
function offPath(d: TreeDoc): ReadonlySet<string> {
  // (S-142t 案、スイッチ idealRule) 理想手の道の 1 つの辿り (外れが消えたも入れ、偉大の片方だけ当たりは外す)
  const route = routeSet(d);
  if (route) return new Set(Object.keys(d.boxes).filter((id) => !route.has(id)));
  const path = new Set<string>();
  const walk = (id: string): void => { if (path.has(id)) return; path.add(id); for (const k of d.boxes[id]?.outs ?? []) if (IDEAL_SIDE.has(d.boxes[k]?.out ?? "")) walk(k); };
  walk("start");
  return new Set(Object.keys(d.boxes).filter((id) => !path.has(id)));
}
