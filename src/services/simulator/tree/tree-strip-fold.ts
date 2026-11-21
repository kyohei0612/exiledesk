/**
 * tree-strip-fold.ts — 消去の続きを畳む (S-28g ③、11-06 オーナー「消去は例のごとく2段以上に消去の枝だけでなるなら省略で書いて展開できるように作りたいね。止まったところは必ず表示させて」)。
 * 消去の続き (tree-annul-chain の自動の消去 autoAnnul) のうち、結果がどれも消去で続くだけの箱が 2 段以上並ぶ所を、一番上の箱 (head) の場所に
 * 「消去 × n 段・止まり m」の札 1 枚で描き、ほかの続くだけの箱は描かない。札の下には札の中から出る箱 (止まった結果のある消去の箱・止まった箱) を並べる (head の描く子)。
 * 結果が 1 つでも止まった消去の箱は畳まず、止まった箱をその消去の下に普通に描く (11-08 オーナー「消去単品で止まった枝は畳む中に置かない」)。
 * 畳むのは描く所だけ (並べ方の段と帯・線・箱)。木の中身・回す・精査・保存・「n 段目」の数え (tree-row-tops の depthRows) は触らない。
 * 開いた / 畳んだは覚えない (木を開くたびに畳んだ形、画面が resetStripFolds を呼ぶ)。前の S-28b (全部消えてよい消去の直線) の札の作りをそのまま使う
 */
import { ref, type Ref } from "vue";
import { effectOf } from "./tree-hands";
import { subtree, type TreeBox, type TreeDoc } from "./tree-model";
import { flag, type Flag } from "../../../web/release-flags";
import { idealHidden, idealOnlyHidden } from "./tree-ideal-hide";
import { frontOf } from "./tree-front-path";
import { treeOrder } from "./tree-order";
import { flowDepth, flowOnce } from "./tree-flow-once";
import { fracChaosFolds } from "./tree-fold-frac-chaos";
import { idealLineOn, lineHomes } from "./tree-ideal-line";
import { routeSet } from "./tree-ideal-first";

/** 札の高さ (TreeStripFold。線は札の下の縁から下りる) */
export const FOLD_H = 64;
/** 畳んだ続き: head = 札に描く箱 (根の最初の自動の消去の箱)、mids = 自動の消去の箱全部 (head 込み)、stops = 札の下に並べる止まった箱、steps = 消去の段の数 (根を含む) */
export interface StripFold { head: string; mids: string[]; stops: string[]; steps: number; /** 札の中の箱へまとめた箱 (S-66)。止まった箱に数えず、スイッチ treeFoldMerged の下は畳んでいる間描かない */ tucked: string[];
  /** (S-142j ③、スイッチ hitsSide) 行き先が同じ段か先 (→ 同じ枠へ・→ 同じ中身の箱の続きへ) の畳み: 札も描かず、親の手の札から行き先の箱へ直に線 */ link?: true;
  /** (S-142j ③、スイッチ hitsSide) ↩ (前の段へ戻る) の畳み: 札も描かず、親の手の札に乗せた時だけ戻り先へ青い線 */ back?: true;
  /** 行き先を指すだけの兄弟をまとめた 1 行 (S-142j ②、スイッチ hitsSide)。mids = まとめた箱 (head = 1 つ目の場所に札)、stops は無し */ ends?: true;
  /** (S-28h、スイッチ foldFracChaos) 畳んだ ✦ の枝 (frac) / カオスの続き (chaos) / 同じ流れの列 (same、③)。無ければ消去の続き */ kind?: "frac" | "chaos" | "same";
  /** (S-28h ③) 畳んだ同じ流れの列の頭 (head 込み、親は違ってよい) */ cols?: string[];
  /** (S-28h ④) 兄弟の枠を左の枠 (keep) の後ろへ重ねる畳み: 札は描かず head も隠し、keep の後ろに重ねて角に ×n */ stack?: true; keep?: string;
  /** (S-28l、スイッチ fracStack) 重ねた ✦ の枝: 左の枠の手を替えても写さない (枝ごとに手が違う) */ noMirror?: true }

/**
 * (S-28i ③、スイッチ annulStack、開発版だけ) 消去の続きは人が置いた消去の箱 (head = keep) を普通に描き、その手の札 1 枚に ×n (n = 隠した箱の数)、
 * 下に止まった箱だけを並べる (annulHeadFolds。カオスは S-28h ② の札のまま)。開くと下へ滑る (use-fold-slide)
 */
export const annulStackOn = (): boolean => flag("annulStack" as Flag);
/** 札 (TreeStripFold) を描く畳みか (重ねる畳み・直に線・↩ の畳みは札を描かない) */
export const foldCard = (folds: ReadonlyMap<string, StripFold>, id: string): boolean => { const f = folds.get(id); return !!f && !f.stack && !f.link && !f.back; };
/** 縦に重ねる畳み (head の箱を前に描く、S-28i) */
export const downStack = (f: StripFold | undefined): boolean => !!f?.stack && f.keep === f.head;

/** 開いた続き (head の id)。保存しない */
const ownOpen = ref<ReadonlySet<string>>(new Set());
let openNow: Ref<ReadonlySet<string>> = ownOpen;
/**
 * 今出ている木の印を指す。スイッチ tabKeep (S-09c) の間は描き面ごとに印を持ち、出ている面の物へ差し替える (useStripOpen)。
 * 読んだ面の印だけを追うので、隠れた面の畳みの数えはほかのタブの開け閉めで作り直されない
 */
export const stripOpen = { get value(): ReadonlySet<string> { return openNow.value; }, set value(s: ReadonlySet<string>) { openNow.value = s; } };
/** 出ている描き面の印へ差し替える (null = ページに 1 つの印) */
export const useStripOpen = (r: Ref<ReadonlySet<string>> | null): void => { openNow = r ?? ownOpen; };
export const resetStripFolds = (): void => { if (stripOpen.value.size) stripOpen.value = new Set(); };
export function toggleStripFold(head: string): void {
  const s = new Set(stripOpen.value);
  if (!s.delete(head)) s.add(head);
  stripOpen.value = s;
}

const isAnnul = (b: TreeBox | undefined): boolean => !!b?.hand && effectOf(b.hand.currency) === "remove";
/** 消去の続きの自動の手の箱 */
const inner = (b: TreeBox | undefined): boolean => !!b?.autoAnnul && isAnnul(b);

/**
 * 止まらずに続くだけの自動の消去の箱 (結果がどれも自動の消去かまとめの箱)。消去 1 回で止まった結果がある箱は畳まず普通に描き、
 * 止まった箱をその消去の下に出す (11-08 オーナー「消去単品で止まった枝は畳む中に置かない」)
 */
const through = (d: TreeDoc, b: TreeBox | undefined): boolean => inner(b) && (oneBranch() || b!.outs.every((o) => inner(d.boxes[o]) || !!d.boxes[o]?.merged));
/**
 * (S-28g ⑤、スイッチ treeNoAnnulAuto、開発版だけ) 自動の消去の続きは 1 段でも・1 回で止まった枝も札 1 枚に畳み、止まった箱だけ下に並べる
 * (11-12 オーナー「止まるところまでその際止まるところまで1枝でいいんじゃねって思うけど。」。このスイッチの下では上の 11-08 の「消去単品で止まった枝は畳まない」と「2 段以上」を変える)
 */
const oneBranch = (): boolean => flag("treeNoAnnulAuto");

/** 畳める続きを全部 (開いた物も)。head → 畳み */
export const stripChains = (d: TreeDoc): Map<string, StripFold> => flowOnce("chains", d, null, () => chainsRaw(d)); // 画面の木は同じ流れで 1 回 (S-196i)。返す物は書き換えない
function chainsRaw(d: TreeDoc): Map<string, StripFold> {
  const out = new Map<string, StripFold>();
  if (annulStackOn()) annulHeadFolds(d, out);
  else for (const h of Object.values(d.boxes)) {
    // head = 止まらずに続く箱の並びの一番上 (親は続くだけの箱でない)。続くだけの箱が 2 段以上の時だけ畳む (S-28g ③)
    if (!through(d, h) || through(d, d.boxes[h.parent ?? ""])) continue;
    const mids: string[] = [], stops: string[] = [];
    let steps = 0;
    const walk = (id: string, n: number): void => {
      const b = d.boxes[id];
      if (!b) return;
      if (!through(d, b)) { stops.push(id); return; }
      mids.push(id); steps = Math.max(steps, n);
      for (const o of b.outs) walk(o, n + 1);
    };
    walk(h.id, 1);
    // 1 段だけの続きは畳まず箱をそのまま並べる (スイッチ annulFoldTwo、11-13 オーナー「ここまできたら省略とかいらんだろうな」。閉じている間は treeNoAnnulAuto の下で 1 段も畳む)
    if (steps < 2 && (!oneBranch() || flag("annulFoldTwo"))) continue;
    // 畳んだ中の箱へまとめた箱 (同じ段のまとめ S-66) は札の中 = 止まった箱にしない。線の先に描かない箱が混ざると札の線ごと消えた (11-06 MISV6HZL、オーナー「普通に線が消えてね」)
    const inside = new Set(mids);
    const tuck = (id: string): boolean => { const b = d.boxes[id]!; return !!(b.merged && b.back && inside.has(b.back)); };
    out.set(h.id, { head: h.id, mids, stops: stops.filter((id) => !tuck(id)), steps, tucked: stops.filter(tuck), ...(annulStackOn() ? { stack: true as const, keep: h.id } : {}) });
  }
  // (S-28h、スイッチ foldFracChaos) ✦ の枝 (開く 1 本のほか) とカオスの続きも札に畳む。消去の続きの中の箱は持たない
  if (flag("foldFracChaos")) fracChaosFolds(d, out);
  // (S-142j ②、スイッチ hitsSide。前のスイッチ foldEnds は 11-14 にここへまとめた) 行き先を指すだけの箱は 1 つでも 1 行の札に畳む
  // (11-14 オーナー「2段以上ならまとめたるか」「もはや1段も同じ枠あるから非表示でいいだろうし」)
  if (flag("hitsSide")) for (const b of Object.values(d.boxes)) {
    const ends = b.outs.filter((o) => backOnly(d.boxes[o]));
    // その手の子に未設定 (手も行き先も無い・完成でない) が 1 つでもあれば ↩ は畳まない (11-14 オーナー「そもそも未設定あるならたたまないけど」)。
    // → 同じ枠へ・→ 同じ中身の箱の続きへ は未設定の兄弟がいても畳む (11-16 オーナー「同じ枠で2周目から変えるなんてことはないから畳むでOK」)
    const open = b.outs.some((o) => unset(d.boxes[o]));
    if (!ends.length || ends.some((id) => out.has(id))) continue;
    // 行き先が同じ段か先の箱は札も出さず直に線 (11-14 オーナー「表示せず枠を」「同じ枠系はそのごの枠へつなげばいいのでは」)。
    // 前の段へ戻る (↩) も札を出さず、手の札に乗せた時だけ青い線 (11-14 オーナー「戻る時は手の札からカーソルホバーで青で表示したら？」)
    const links = ends.filter((id) => ahead(d, id)), backs = open ? [] : ends.filter((id) => !ahead(d, id));
    if (links.length) out.set(links[0]!, { head: links[0]!, mids: links, stops: [], steps: 0, tucked: [], ends: true, link: true });
    if (backs.length) out.set(backs[0]!, { head: backs[0]!, mids: backs, stops: [], steps: 0, tucked: [], ends: true, back: true });
  }
  return out;
}
/**
 * (S-28i ③、スイッチ annulStack、開発版だけ) 消去の畳みの決まりを 1 つに: 人が置いた消去の箱 (h) → すぐ下にその消去の手の札 1 枚 (×n) → 止まった箱だけ。
 * h の結果から下へ、自動の消去の箱は全部 (1 発目の結果の兄弟も、1 回で止まった結果を持つ箱も) 間の箱として隠し、それ以外 (設定できる枠・MOD 1 つ) を止まった箱として札の下に横に並べる。
 * 間の箱が 1 つも無い (1 発目で全部止まった) 時は畳まない (11-21 オーナー「1発目消去打った瞬間下に消去手の札に枠数nでかいて、止まるところまでってイメージ」「いろんなルールごちゃってない？」)
 */
function annulHeadFolds(d: TreeDoc, out: Map<string, StripFold>): void {
  // (S-142t 案、スイッチ idealRule) 理想手の道の箱 (理想手で狙った消去の「外れが消えた」と続き) は間の箱にせず、止まった箱と同じに描く
  const route = routeSet(d);
  // (S-28j 案、スイッチ annulHandFold、開発版だけ) 外れの道で人が 1 手ずつ置いた消去の続きも、一番上の人の消去の札 ×n に畳む (r4 の 22 手。前は自動の消去だけ畳んだ)
  const hand = flag("annulHandFold" as Flag);
  const midOf = (b: TreeBox): boolean => (inner(b) || (hand && isAnnul(b) && !b.done)) && !route?.has(b.id);
  for (const h of Object.values(d.boxes)) {
    if (!isAnnul(h) || h.autoAnnul) continue;
    if (hand && !route?.has(h.id) && isAnnul(d.boxes[h.parent ?? ""])) continue; // 上の消去の畳みの中
    const mids: string[] = [], stops: string[] = [], seen = new Set<string>();
    let steps = 1;
    const walk = (id: string, n: number): void => {
      const b = d.boxes[id];
      if (!b || seen.has(id)) return;
      seen.add(id);
      if (!midOf(b)) { stops.push(id); return; }
      mids.push(id); steps = Math.max(steps, n);
      for (const o of b.outs) walk(o, n + 1);
    };
    for (const o of h.outs) walk(o, 2);
    if (!mids.length) continue;
    const inside = new Set(mids);
    const tuck = (id: string): boolean => { const b = d.boxes[id]!; return !!(b.merged && b.back && inside.has(b.back)); };
    out.set(h.id, { head: h.id, mids, stops: stops.filter((id) => !tuck(id)), steps, tucked: stops.filter(tuck), stack: true, keep: h.id });
  }
}
/** 隠した箱の数 (札の ×n。前の箱 keep は数えない) */
export const hiddenCount = (f: StripFold): number => f.mids.filter((id) => id !== f.keep).length;
/**
 * (S-142j ②、スイッチ hitsSide) 畳む箱 = 行き先を指すだけで下に何も無い箱 (当たりの → 同じ中身の箱の続きへ・同じ枠へ・↩、完成でない・手も下も無い)。
 * 自分の下に続きを持つ当たりは畳まない (11-14 オーナー「これもたたむし」)
 */
const backOnly = (c: TreeBox | undefined): boolean => !!c && !!c.back && !c.done && !c.hand && !c.outs.length && c.out !== "pass";
const depthOf = (d: TreeDoc, id: string): number => flowDepth(d, id);
/** 行き先が同じ段か先の箱 (→ 同じ枠へ・→ 同じ中身の箱の続きへ。tree-fail の isForward と同じ見方、↩ は前の段) */
const ahead = (d: TreeDoc, id: string): boolean => { const c = d.boxes[id], t = d.boxes[c?.back ?? ""]; return !!t && t.id !== "start" && depthOf(d, t.id) >= depthOf(d, id); };
/** (S-142j ③) 札を描かず直に線を引く畳み: 親の箱 → 行き先の箱 (重なりは 1 つ) */
export const linkTargets = (d: TreeDoc, folds = stripFolds(d)): Map<string, string[]> => targetsOf(d, folds, "link");
/** (S-142j ③) ↩ の畳み: 親の箱 → 戻り先の箱 (乗せた時だけ青い線) */
export const backTargets = (d: TreeDoc, folds = stripFolds(d)): Map<string, string[]> => targetsOf(d, folds, "back");
/**
 * 描く行き先: 行き先がそれ自身も描かない畳みの箱 (指すだけの箱) なら、その先を辿って描く箱へ (S-142j ③)。
 * 行き先が描かれない箱のままだと、画面の線の絞り (use-tree-surface の shownEdges) が手の札ごと落とした (悪辣のローブの木、11-16)
 */
const drawnTarget = (d: TreeDoc, t: string, hidden: ReadonlySet<string>, keeps?: ReadonlyMap<string, string>): string => {
  for (let n = 0, seen = new Set<string>(); n < 50 && hidden.has(t) && !seen.has(t); n++) { seen.add(t); const k = keeps?.get(t); if (k) { t = k; continue; } const nx = d.boxes[t]?.back; if (!nx || !d.boxes[nx]) break; t = nx; }
  return t;
};
/** (S-146c 案、スイッチ annulBackHover、開発版だけ) 消去の札からの線も、前の段へ戻る行き先は乗せた時だけの青い線にするか */
const annulBackOn = (): boolean => flag("annulBackHover" as Flag);
/** (S-28i ④、スイッチ annulStackFit) 消去の畳みが組む線を兄弟の重ねと合わせるか */
const annulFitOn = (): boolean => annulStackOn() && flag("annulStackFit" as Flag);
const keepMemo = new WeakMap<ReadonlyMap<string, StripFold>, Map<string, string>>();
/**
 * (S-28i ④) 兄弟の重ね (S-28h ④) で後ろに重ねた枠の頭 → 左の枠。重ねた枠を指す線は左の枠へ引く (S-28h ④ の「ほかの親の手の札からも左の枠へ線」)。
 * 前は消去の畳みの線が重ねの後ろの描かない枠を行き先にして、線ごと手の札が出ず、箱の角に逃げの ×n が出た (r3 の 6 段目、11-21)
 */
function stackKeeps(folds: ReadonlyMap<string, StripFold>): Map<string, string> | undefined {
  if (!annulFitOn()) return undefined;
  const m0 = keepMemo.get(folds);
  if (m0) return m0;
  const m = new Map<string, string>();
  for (const f of folds.values()) if (f.kind === "same" && f.stack && f.keep) for (const c of f.cols ?? []) m.set(c, f.keep);
  keepMemo.set(folds, m);
  return m;
}
/** (S-142j ③、linkChipHover) 描いた箱の ↩ の戻り先 (指すだけの箱なら辿った先の描く箱)。箱に乗せた時の青い弧に使う */
export const drawnBackOf = (d: TreeDoc, id: string, folds = stripFolds(d)): string | null => { const b = d.boxes[id]?.back; return b && d.boxes[b] ? drawnTarget(d, b, stripHidden(d, folds)) : null; };
function targetsOf(d: TreeDoc, folds: ReadonlyMap<string, StripFold>, k: "link" | "back"): Map<string, string[]> {
  const m = new Map<string, string[]>(), homes = k === "link" ? homesOf(d, folds) : new Map<string, Home>(), hidden = stripHidden(d, folds);
  const add = (p: string, t: string): void => { const l = m.get(p) ?? []; if (!l.includes(t)) l.push(t); m.set(p, l); };
  const one = annulStackOn() ? annulRoutes(d, folds, hidden) : null;
  for (const f of folds.values()) if (f.link || f.back) for (const id of f.mids) {
    const c = d.boxes[id];
    if (!c?.parent || !c.back || !d.boxes[c.back]) continue;
    // (S-28i、スイッチ annulStack) 消去の畳みの中に隠れた箱から・隠れた箱への線は消去を置いた箱の札から。隠れた箱を辿った先は普通の線 (annulLinks)、
    // 見えている箱 (ほかの畳みを開いた時) へは今までの緑
    const r = one?.(c.parent, c.back);
    if (r) {
      // (S-146c 案、スイッチ annulBackHover) 辿った先が前の段の箱なら、乗せた時だけの青い線 (↩ と同じ)。前はいつも出る普通の線で上の段へ伸びた (r4 の 10 本)
      for (const t of r.to) { const early = annulBackOn() && (t === "start" || depthOf(d, t) < depthOf(d, id)); if (early ? k === "back" : !r.plain && k === "link") add(r.from, t); }
      continue;
    }
    // 辿った時は緑 (同じ段か先) / 青 (前の段) を辿った先の箱で決め直す
    const t = drawnTarget(d, c.back, hidden, stackKeeps(folds)), far = t !== c.back;
    // (S-142j4、スイッチ linkHiddenSkip) 辿りが描かない箱 (完成まで隠す外れの箱 S-142n など、↩ を持たない) で止まったら線を引かない。
    // 前は描かない行き先が残り、画面の線の絞り (shownEdges) が手の札ごと落とした (r/PueJct9M の 5 段目のカオス、11-18)
    if (flag("linkHiddenSkip") && hidden.has(t)) continue;
    if ((far ? (t !== "start" && depthOf(d, t) >= depthOf(d, id) ? "link" : "back") : f.link ? "link" : "back") !== k) continue;
    // (S-22g、スイッチ pathLeftCol) 行き先の箱をこの親の下に描く時は線を引かず、本物の親から線を引く
    if (!far && homes.get(c.back)?.via === id) { add(d.boxes[c.back]!.parent!, c.back); continue; }
    add(c.parent, t);
  }
  return m;
}
/**
 * (S-28i、スイッチ annulStack、開発版だけ) 指すだけの箱の線の出元・行き先が消去の畳みの中に隠れた箱なら、出元は消去を置いた箱 (札の下から)、
 * 行き先はそこから辿って描いている箱 (止まった箱) にする。どちらも畳みの外なら null (前の線のまま)。
 * 隣で別に消去を置いた箱の続きが左の畳みの中の箱を指すだけの時も、札 ×n と止まった箱への線を出す (11-21 オーナー「おけ、たてて」、右の箱にも札 ×1)
 */
function annulRoutes(d: TreeDoc, folds: ReadonlyMap<string, StripFold>, hidden: ReadonlySet<string>): (p: string, t: string) => { from: string; to: string[]; plain: boolean } | null {
  const inFold = new Map<string, string>();
  for (const f of folds.values()) if (downStack(f)) for (const id of f.mids) if (id !== f.keep) inFold.set(id, f.head);
  const keeps = stackKeeps(folds);
  const reach = (t: string): string[] => {
    const out: string[] = [], seen = new Set<string>(), q = [t];
    while (q.length && seen.size < 500) {
      const x = q.shift()!, b = d.boxes[x];
      if (!b || seen.has(x)) continue;
      seen.add(x);
      if (!hidden.has(x)) { out.push(x); continue; }
      const k = keeps?.get(x);
      if (k) { q.push(k); continue; } // (④) 重ねた枠は左の枠へ
      if (b.back) q.push(b.back);
      q.push(...b.outs);
    }
    return out;
  };
  return (p, t) => {
    const from = inFold.get(p) ?? p, t0 = drawnTarget(d, t, hidden, keeps);
    if (from === p && !inFold.has(t0)) return null;
    if (hidden.has(from)) return null;
    // (④) 辿った先が描かない箱 (完成まで隠す外れなど) なら線を引かない (S-142n2 と同じ)。前は描かない行き先が残り、手の札ごと出なかった
    if (keeps && hidden.has(t0) && !inFold.has(t0)) return { from, plain: false, to: [] };
    const drawn = new Set(folds.get(from)?.stops ?? []);
    const plain = inFold.has(t0);
    return { from, plain, to: (plain ? reach(t0) : [t0]).filter((x) => x !== from && !drawn.has(x) && d.boxes[x]?.parent !== from) };
  };
}
/** (S-28i、スイッチ annulStack) 消去を置いた箱 → 札から線を引く止まった箱 (畳みの中の箱を指すだけの続きを辿った先。札の下に描く子とは別の親の箱) */
export function annulLinks(d: TreeDoc, folds = stripFolds(d)): Map<string, string[]> {
  const m = new Map<string, string[]>();
  if (!annulStackOn()) return m;
  const one = annulRoutes(d, folds, stripHidden(d, folds));
  for (const f of folds.values()) if (f.link || f.back) for (const id of f.mids) {
    const c = d.boxes[id];
    if (!c?.parent || !c.back || !d.boxes[c.back]) continue;
    const r = one(c.parent, c.back);
    if (r?.plain) for (const t of r.to) { if (annulBackOn() && (t === "start" || depthOf(d, t) < depthOf(d, id))) continue; const l = m.get(r.from) ?? []; if (!l.includes(t)) l.push(t); m.set(r.from, l); }
  }
  return m;
}
/** 行き先の箱を本物の親でない親の下に描き移すか (S-22g「組んでいる間も左から」、スイッチ pathLeftCol = 同じ段の一番左の親。前の newerHome「新しい方」は 11-16 にやめた) */
export const homeMoveOn = (): boolean => flag("pathLeftCol");
/** (S-22g、スイッチ pathLeftCol) 行き先の箱を描く親 (p) と、その親の子の並びで行き先の箱に置き換える畳んだ箱 (via) */
interface Home { p: string; via: string }
const homeMemo = new WeakMap<ReadonlyMap<string, StripFold>, { front: ReadonlySet<string> | null; m: Map<string, Home> }>();
/**
 * 同じ箱を本物の親と畳んだ箱の親の 2 か所以上が同じ段から指す時、木の並びで一番左の場所の親の下に描く (S-22g「組んでいる間も左から」、
 * 11-16 オーナー「基本どこから始めても左から先にツリー作ってほしい」。前の newerHome = 人が最後に手を置いた方は、兄弟枠で右の箱の時刻が数 ms 後になり右に出たのでやめた)。
 * 描く場所だけ (木の形・回す・保存は変えない)。輪になる時・描かない箱が絡む時は動かさない
 */
export function homesOf(d: TreeDoc, folds: ReadonlyMap<string, StripFold>): Map<string, Home> {
  // (S-22g) 凍らせた道 (並べ直しの時の道) が変われば数え直す
  const front = frontOf(d), memo = homeMemo.get(folds);
  if (memo && memo.front === front) return memo.m;
  const m = homesWith(d, folds, front);
  homeMemo.set(folds, { front, m });
  return m;
}
/**
 * 描く親を求める本体。front = 凍らせた道 (S-22g)。道の箱は、道が通る親 (凍らせた道に入っている親) の下に描く
 * (本物の親が道に入っていれば動かさない。11-16 オーナー「完成品の最終チェックもなぜか完成版より左側に作られる」→ 道は描いている親でたどる、tree-front-path の frontPath)
 */
function homesWith(d: TreeDoc, folds: ReadonlyMap<string, StripFold>, front: ReadonlySet<string> | null): Map<string, Home> {
  const m = new Map<string, Home>();
  if (!homeMoveOn()) return m;
  const hidden = stripHidden(d, folds), by = new Map<string, string[]>(), cmp = treeOrder(d);
  for (const f of folds.values()) if (f.link) for (const a of f.mids) { const t = d.boxes[a]?.back; if (t && d.boxes[t]) by.set(t, [...(by.get(t) ?? []), a]); }
  const sameOf = (t: string, as: string[]): string[] => [t, ...as.filter((a) => !!d.boxes[a]?.parent && depthOf(d, a) === depthOf(d, t))].sort(cmp);
  // (S-142q 案、スイッチ idealLine、開発版だけ) 理想手の合流の箱は、まだ続きを描いていない親へ左から 1 つずつ (理想手の道が 1 本ずつ同じ列に縦に)。凍らせた道の箱は今どおり
  const line = idealLineOn() ? lineHomes(d, new Map([...by].filter(([t]) => !!d.boxes[t]!.parent && t !== "start" && !hidden.has(t) && !front?.has(t)).map(([t, as]) => [t, sameOf(t, as)])), hidden, cmp) : null;
  for (const [t, as] of by) {
    const T = d.boxes[t]!;
    if (!T.parent || t === "start" || hidden.has(t)) continue;
    const same = sameOf(t, as);
    // 時刻は見ず、同じ段から指す中で木の並びの一番左の場所の親 (本物の場所が一番左なら動かさない)。凍らせた道の箱は道が通る親の場所
    const via = line?.has(t) ? line.get(t) : front?.has(t) ? same.find((a) => front.has(d.boxes[a]!.parent!)) : same[0];
    if (!via || via === t) continue;
    const p = d.boxes[via]!.parent!;
    if (!p || p === T.parent || hidden.has(p) || subtree(d, t).includes(p)) continue;
    m.set(t, { p, via });
  }
  // 動かした先どうしで輪になる物は外す (描く親をたどって自分に戻る)
  const upOf = (id: string): string | null => m.get(id)?.p ?? d.boxes[id]?.parent ?? null;
  for (const t of [...m.keys()]) { let x = upOf(t), n = 0; while (x && x !== t && n++ < 500) x = upOf(x); if (x === t) m.delete(t); }
  return m;
}
/** (S-22g) 道を凍らせる前の描く親 (凍らせた道を見ない = 開いた時・組んでいる間の描き方)。並べ直しの時の道はこれでたどる (tree-front-path の freezeFront) */
export function drawnUp(d: TreeDoc): (id: string) => string | null {
  const m = homesWith(d, stripFolds(d), null);
  return (id) => m.get(id)?.p ?? d.boxes[id]?.parent ?? null;
}
/** 未設定の子 (手も行き先も無い・完成でない・通り抜けでない) */
const unset = (c: TreeBox | undefined): boolean => !!c && !c.hand && !c.back && !c.done && c.out !== "pass" && !c.outs.length;
/** 今畳んでいる続き (開いた物を除く) */
export const stripFolds = (d: TreeDoc): Map<string, StripFold> => {
  const open = stripOpen.value; // 開いた印は覚えの外 (読んでおくと描きの computed が開け閉めで掛け直る)
  return flowOnce("folds", d, open, () => {
    const all = flag("drawOnce") ? new Map(stripChains(d)) : stripChains(d);
    for (const k of [...all.keys()]) if (open.has(k)) all.delete(k);
    return all;
  });
};
/** 描かない箱 (畳んだ続きの head 以外の自動の消去の箱)。画面の木は同じ畳みなら同じ流れで 1 回 (S-196i) */
export function stripHidden(d: TreeDoc, folds: ReadonlyMap<string, StripFold> = stripFolds(d)): Set<string> {
  return flowOnce("hidden", d, folds, () => hiddenRaw(d, folds));
}
function hiddenRaw(d: TreeDoc, folds: ReadonlyMap<string, StripFold>): Set<string> {
  const s = new Set<string>();
  for (const f of folds.values()) for (const id of f.mids) if ((id !== f.head || f.link || f.back || f.stack) && id !== f.keep) s.add(id); // 直に線・↩・左の枠へ重ねる (S-28h ④) の畳みは札も描かない。縦の重ね (S-28i) は前の箱 (keep = head) を描く
  // 札の中の箱へまとめた箱は、親も行き先も描かないので一緒に描かない (前は親子の線なしで札の横に浮いた。S-28g ③、11-12)
  if (flag("treeFoldMerged")) for (const f of folds.values()) for (const id of f.tucked) s.add(id);
  for (const id of idealHidden(d)) s.add(id); // 完成を押すまで隠す外れの箱 (S-142n、スイッチ idealHide)
  for (const id of idealOnlyHidden(d)) s.add(id); // 理想手だけを描く試し (S-142n3 案、開発版の ?idealOnly)
  return s;
}
/** 描く子 (札は止まった箱全部、描かない箱は子無し。札の親はそのまま = 札は親の子の箱の場所) */
export function foldOuts(d: TreeDoc, b: TreeBox, folds = stripFolds(d), hidden = stripHidden(d, folds)): string[] {
  if (hidden.has(b.id)) return [];
  const outs = (folds.get(b.id)?.stops ?? b.outs).filter((o) => !hidden.has(o)); // まとめた兄弟 (S-142j ②) は親の子から外す
  const homes = homesOf(d, folds);
  if (!homes.size) return outs;
  // (S-22g、スイッチ pathLeftCol) 一番左の親は畳んだ箱の場所に行き先の箱を描き、本物の親の子からは外す
  const via = new Map([...homes].map(([t, h]) => [h.via, t] as const));
  return [...(folds.get(b.id)?.stops ?? b.outs)].flatMap((o) => (via.has(o) && homes.get(via.get(o)!)!.p === b.id ? [via.get(o)!] : outs.includes(o) && !(homes.get(o) && homes.get(o)!.p !== b.id) ? [o] : []));
}
/** 止まった箱 → 札 (線を札から引く。スマホの全体図) */
export const stopToHead = (folds: ReadonlyMap<string, StripFold>): Map<string, string> => new Map([...folds.values()].flatMap((f) => f.stops.map((s) => [s, f.head] as const)));
/** その箱を隠している畳んだ続き (寄る前に開く用) */
export const foldOf = (d: TreeDoc, id: string): StripFold | null => [...stripFolds(d).values()].find((f) => (f.mids.includes(id) && f.head !== id) || (flag("treeFoldMerged") && f.tucked.includes(id))) ?? null;
/** 並べ方の変わる時に掛け直す鍵 (開いた / 畳んだを含む) */
export const stripFoldKey = (d: TreeDoc): string => [...stripFolds(d).keys()].join("+");
