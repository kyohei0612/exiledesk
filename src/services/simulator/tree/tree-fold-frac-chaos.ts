/**
 * tree-fold-frac-chaos.ts — ✦ の枝とカオスの続きを札に畳む (S-28h、スイッチ foldFracChaos。11-19 オーナー「左枠にたたんでいいかも　カオススパムとかも」)。
 * 消去の札 (tree-strip-fold、S-28i ①) と同じ畳み (StripFold) を足すだけ。描く所だけで、木の中身・回す・精査・保存・段の数えは触らない。
 *   ① ✦ の枝の畳みは 11-23 に消した (確定フラクチャーの結果は「✦ のどれか」の箱 1 つ = S-43a で、✦ の当たりが 2 つ以上並ぶ事が無い)
 *   ② カオスの続き: カオスの手の箱の当たりでない結果の箱にまたカオスの手を置いた所から下 (カオスで続く箱) を札 1 枚。一番上のカオスの箱は見せる。
 *      止まった所 (当たりの箱・カオスでない手・未設定・完成) は札の下に並べる。当たりの箱にカオスを置いた続きは畳まない
 */
import { markOf } from "./tree-ele-mark";
import { bothOf, subtree, type TreeBox, type TreeDoc } from "./tree-model";
import { treeOrder } from "./tree-order";
import { stepRow } from "./tree-step-rows";
import type { StripFold } from "./tree-strip-fold";
import { idealHidden } from "./tree-ideal-hide";
import { routeSet } from "./tree-ideal-first";
import { bandAway, headBands } from "./tree-band";
import { mateData, mateKeys, nextSig } from "./tree-mates";
import { frameOfDoc } from "./tree-frame";
import { flag } from "../../../web/release-flags";


/**
 * ② カオスの続きの畳み。一番上のカオスの箱 (始まり h、当たりの箱なども多い) は見せ、その当たりでない結果にまたカオスを置いた箱 (c) から下の
 * カオスの続きを札 1 枚 (head = c) にする。段の数 n は h を入れて数える
 */

/** (④) 手の鍵 = カレンシー・お告げ・目標・残したい MOD・カタリスト・狙い無し、と結果の当たりの ☑ の狙い */
export function handKeyOf(d: TreeDoc, b: TreeBox | undefined): string | null {
  const h = b?.hand;
  if (!h) return null;
  // 同じ狙いの当たりの箱が側の鍵で 2 つ以上に分かれても狙いは 1 つ (12-08 オーナー r/6GHPskBY「3段目から1箱にたたまれるはず」。前は [GemLv, GemLv] と [GemLv] で別の手になり、兄弟が重ならず写しの組も分かれた)
  const aims = [...new Set(b!.outs.map((o) => d.boxes[o]).filter((c) => c?.out === "hit" && c.aim).map((c) => markOf(d, c!.aim!)))].sort(); // 単体の元素 (eleOne) は「いずれか」と別の手 (印が ele:<番号> と本物の modId で違う、S-10h2 ⑧)
  return JSON.stringify([h.currency, h.omens, (h.targets ?? []).map((t) => `${t.modId}:${t.vi}:${t.value}`).sort(), (h.keep ?? []).map((a) => markOf(d, a)).sort(), h.catalyst, !!h.free, !!h.noUse, aims]);
}
/** 箱から下へ 1 段ずつ、置いた手の組 (手の無い段で止める)。full = 手の鍵で比べる (④)、無ければカレンシーの種類だけ (③) */
function handLevels(d: TreeDoc, id: string, full = false): string[] {
  const lv: string[] = [];
  for (let row = [id], n = 0; row.length && n < 40; n++) {
    const hs = [...new Set(row.map((x) => (full ? handKeyOf(d, d.boxes[x]) : d.boxes[x]?.hand?.currency)).filter((c): c is string => !!c))].sort();
    if (!hs.length) break;
    lv.push(hs.join("+"));
    row = row.flatMap((x) => d.boxes[x]?.outs ?? []);
  }
  return lv;
}
/** 両方に手のある段まで、手の種類の組が全部同じ */
const sameFlow = (a: string[], b: string[]): boolean => a.slice(0, Math.min(a.length, b.length)).every((x, i) => x === b[i]);

/**
 * ④ 兄弟の枠を左の枠の後ろへ重ねる (11-20 オーナー「1A 2A 3B」)。前の ③ (フラクチャーを置いた箱だけの札「同じ流れの枝 n 本」) は ④ に置き換えて消した
 * (11-20 オーナー「兄弟の奴最初に作ったたたみ方消さないと確認できなくね」)。フラクチャーを置いた箱は ③ と同じく親の手を問わない組 "F"。
 * ①② の畳みの中の箱は数えない。チュートリアル中 (stackOff) は畳まない
 */
function sameFolds(d: TreeDoc, out: Map<string, StripFold>): void {
  const cmp = treeOrder(d), inside = new Set([...out.values()].flatMap((f) => f.mids.filter((id) => id !== f.head)));
  const byRow = new Map<string, TreeBox[]>();
  if (!stackOn()) return;
  // (⑤、スイッチ stackHiddenSkip) 描かない箱 (完成まで隠す外れの箱 end A3・削減の帯の頭に入る枠 S-65c ⑫) は重ねない。左の枠になると親の手から描かない箱へ線が足され、手の札ごと出なかった。
  // 帯の枠は帯の頭が自分の箱として描かないので、左の枠にすると後ろのカードだけが空の枠 ×1 で出て、重ねた枠の手の札が帯から離れた所にはぐれた (11-23 戦争屋の弓の 14 段目)
  const unseen = new Set([...idealHidden(d), ...Object.values(d.boxes).filter((b) => bandAway(d, b)).map((b) => b.id)]);
  const md = mateData(), keys = md ? mateKeys(md, d) : null; // 兄弟の鍵は 1 回の描きで 1 回
  let route: ReadonlySet<string> | null | undefined; // 理想手の道は 1 回だけ取って兄弟の鍵へ渡す (箱ごとに木全体の鍵を作り直すと箱の数の 2 乗、矢筒 500 箱で 4.6 秒、要望 20632b68)
  for (const b of Object.values(d.boxes)) {
    if (unseen?.has(b.id)) continue;
    // 手の無い枠も出た時から兄弟 (11-20 夜オーナー「枠が出来た瞬間兄弟だよね」)。完成・↩ の箱は手を置く枠でないので入れない
    // (S-28i ④、スイッチ annulStackFit) 消去を置いた箱の縦の畳み (前の箱 = 自分を描く) は兄弟の組に入れる。前は外したので、兄弟が重ならず別の列に出た (r3 の 6 段目)
    const ownDown = out.get(b.id)?.keep === b.id && !out.get(b.id)?.kind;
    if ((!b.hand && (b.done || b.back)) || inside.has(b.id) || (out.has(b.id) && !ownDown)) continue;
    // (S-28h ④) 写す兄弟と同じ鍵 (tree-mates の mateKeys) で組む。フラクチャーを置いた箱も親の手と名前の組で組む (オーナー 11-25「フラクチャーはおけ」)。段はこの下で足す
    const k = keys ? keys.get(b.id) ?? null : siblingKey(d, b, route ??= routeSet(d));
    if (k === null) continue;
    const r = `${stepRow(d, b.id)}|${k}`; // 段 = 左の「n 段目」(D13)
    byRow.set(r, [...(byRow.get(r) ?? []), b]);
  }
  const ft = md && flag("sibNext") ? frameOfDoc(md, d) : null;
  // 浅い段から。上で畳んだ列の中の箱は下の段の組に入れない (畳みが入れ子にならない)
  for (const [, row] of [...byRow].sort((a, b) => parseInt(a[0]) - parseInt(b[0]))) {
    const groups: Array<{ lv: string[]; ids: string[]; sig: () => string }> = [];
    for (const b of row.filter((x) => !inside.has(x.id)).sort((x, y) => cmp(x.id, y.id))) {
      const lv = handLevels(d, b.id, true);
      // (view D9・run E6、スイッチ sibNext) 手のある箱どうしは次の箱の札 (物差し、割合は見ない) も同じ時だけ重ねる = 同じ手でも次にできる箱が違う兄弟は出す (オーナー 12-08)。
      // 札はほかの比べ (段・鍵・手の流れ) が通った候補どうしの時だけ作る (1 本だけの組の箱は作らない)。配置は 1 回の重ねで 1 回 (ft)、札は配置ごとに覚える (nextSig)
      let mine: string | undefined;
      const sig = (): string => (mine ??= ft && lv.length ? nextSig(md!, d, b.id, false, ft) : "");
      // 手の無い枠どうしは 1 つの組 (どれかに手を置くと兄弟へ写る)。手のある組には入れない = 写した先で打てずに手の無いまま残った枠は重なりから出て開く (今のまま)
      // (S-28h ④) 後ろの枠に左の枠 (組の 1 本目) より深い段の手がある時は組に入れない = 開いて出す。左の枠が完成で止まった段の手もこれに入る
      // (11-25 オーナー「ア」、r/itsZsY1o のカオスの後の兄弟: 左は当たりに完成、後ろは当たりにカタリスト (火) と続きで、×1 を押すまでその枝が出なかった)
      const g = groups.find((x) => (x.lv.length === 0) === (lv.length === 0) && sameFlow(x.lv, lv) && lv.length <= x.lv.length && x.sig() === sig());
      if (g) g.ids.push(b.id); else groups.push({ lv, ids: [b.id], sig });
    }
    for (const { ids } of groups) {
      if (ids.length < 2) continue;
      const done = (id: string): boolean => subtree(d, id).some((x) => d.boxes[x]?.done === "main");
      // 開くのは一番左の枠。完成の印を持つ列は畳まない (11-20 オーナー「2A」)
      const keep = ids[0]!, cols = ids.filter((id) => id !== keep && !done(id) && !oddCol(d, id, keep, keys));
      if (!cols.length) continue;
      // 帯の頭の箱を重ねる時は、帯の中のほかの枠 (描かない箱) の下も一緒にしまう (帯の頭の後ろに入るので、枠の手の札と結果だけが残らない)
      const mids = cols.flatMap((id) => [id, ...headBands(d, id).map((x) => x.id).filter((x) => x !== id)]).flatMap((id) => subtree(d, id));
      for (const m of mids) inside.add(m);
      out.set(cols[0]!, { head: cols[0]!, mids, stops: [], steps: cols.length, tucked: [], kind: "same", cols, keep, stack: true });
    }
  }
}

const undecided = (d: TreeDoc, id: string): boolean => { const b = d.boxes[id]; return !!b && !b.hand && !b.back && !b.done && !b.split?.length; };
/**
 * (view D10、オーナー 12-04「ア」= 案 C、0.1.874 で本番) 重ねから外す列: 表 (左の枠) で決まっているのに裏の列だけ未設定 (手の無い箱) がある。兄弟もいとこも同じ。
 * 決まっている = 列の手の段が左の枠より浅い、または未設定の箱の写しの相手 (同じ mateKeys の左の枠の下の箱) に手・完成・↩・分かれ目がある、または相手が無い。
 * 品の違い (未発現の有無・狙っていない MOD) で表の手・自動の完成 / ↩ が裏に付かず、表に ＋ が出ないまま未設定が裏に入った (要望 ea0d6afb・e5cb3f11、オーナー 12-04「いとこにかんしての箱だけだせばいい」)。
 * 表も同じ位置が未設定の列 (表に ＋ が出て置けば写る) と、手が決まって表と同じ列は今までどおり重ねる。写しの組 (mateKeys) は変えない
 */
function oddCol(d: TreeDoc, id: string, keep: string, keys: ReadonlyMap<string, string | null> | null): boolean {
  const holes = subtree(d, id).filter((x) => undecided(d, x));
  if (!holes.length) return false;
  if (handLevels(d, id, true).length < handLevels(d, keep, true).length) return true;
  if (!keys) return false;
  const front = subtree(d, keep), own = new Set(subtree(d, id)), byKey = keyIds(keys);
  return holes.some((u) => {
    const k = keys.get(u);
    if (k == null) return false;
    const mates = front.filter((x) => keys.get(x) === k);
    if (mates.length && mates.every((x) => undecided(d, x))) return false;
    // (穴 a、12-05) 列の外に同じ鍵の未設定の箱がある穴は数えない = そこへ置けば写る (224 本の 5 列: 穴は下の段の別の重ねの裏で、表がまだ未設定)
    return !(byKey.get(k) ?? []).some((x) => !own.has(x) && undecided(d, x));
  });
}
const keyMemo = new WeakMap<ReadonlyMap<string, string | null>, Map<string, string[]>>();
function keyIds(keys: ReadonlyMap<string, string | null>): Map<string, string[]> {
  let m = keyMemo.get(keys);
  if (m) return m;
  m = new Map();
  for (const [id, k] of keys) if (k != null) m.set(k, [...(m.get(k) ?? []), id]);
  keyMemo.set(keys, m);
  return m;
}

/** (④) 兄弟の畳みを使うか (スイッチ foldFracChaos の間。チュートリアルのコースの中は畳まない = 画面が setStackOff で渡す) */
let stackOff: () => boolean = () => false;
export const setStackOff = (f: () => boolean): void => { stackOff = f; };
const stackOn = (): boolean => !stackOff();
/**
 * (④) 兄弟の鍵: 親の手 (手の鍵) + 結果の種類 + 狙い + 名前の組 (始まりからの道の当たりの ☑ の狙いと ✦ で固定された狙い)。
 * 側 (P / S) は見ない。S-190d の兄弟枠と同じ見方を描く側だけで組む (保存しない)
 */
function siblingKey(d: TreeDoc, b: TreeBox, route: ReadonlySet<string> | null): string | null {
  const p = d.boxes[b.parent ?? ""], hk = handKeyOf(d, p);
  if (!hk || b.out === "pass" || b.out === "start") return null;
  const names: string[] = [];
  for (let x: TreeBox | undefined = b, n = 0; x && n < 200; x = d.boxes[x.parent ?? ""], n++) if (x.out === "hit" && x.aim) names.push(`${x.aim.fractured ? "✦" : ""}${markOf(d, x.aim)}`);
  // (hand C8 ②、スイッチ bothPartHide) 「2 つとも付いた」は名前の組が違うので、狙い 1 つだけの当たりと兄弟にしない (前は重ねの後ろに隠れた)
  const both = bothOf(b.junkKey).sort().join("+");
  // (S-10h2 ⑦・決め 4、スイッチ eleNoMark) 「いずれか」の ① が消えた箱と ② が消えた箱も残った本が違うので重ねない (前は ② が消えた箱が ① の後ろに隠れ、3 枝が 2 つに見えた)
  const gone = (b.junkKey ?? "").split(";").find((p) => p.startsWith("d:ele")) ?? "";
  // (S-142t 案、スイッチ idealRule) 理想手の道の箱と外れの道の箱は重ねない
  const on = route ? (route.has(b.id) ? "R" : "-") : "";
  return JSON.stringify([hk, b.out, b.aim ? markOf(d, b.aim) : null, names.sort(), both, on, ...(gone ? [gone] : [])]);
}

/**
 * (④、11-20 オーナー「1A」) 畳んだまま左の枠 (または左の枠の下の箱) の手を替える・消す時の、畳んだ兄弟の同じ場所の箱。
 * 同じ場所 = 左の枠から下へ、結果の種類と狙いの並び (同じ種類どうしは木の並びで何番目か) が同じ箱。folds = 今畳んでいる物
 */
export function foldMirrors(d: TreeDoc, id: string, folds: ReadonlyMap<string, StripFold>): string[] {
  const out: string[] = [], cmp = treeOrder(d);
  const step = (x: TreeBox): string => `${x.out}|${x.aim ? markOf(d, x.aim) : ""}`;
  for (const f of folds.values()) {
    if (!f.stack || !f.keep) continue;
    // 左の枠から id までの道 (結果の種類と、同じ種類の兄弟の中の何番目か)
    const path: Array<[string, number]> = [];
    let x = d.boxes[id];
    while (x && x.id !== f.keep) {
      const p = d.boxes[x.parent ?? ""];
      if (!p) break;
      const mates = p.outs.map((o) => d.boxes[o]!).filter((c) => !!c && step(c) === step(x!)).sort((a, c) => cmp(a.id, c.id));
      path.unshift([step(x), mates.findIndex((c) => c.id === x!.id)]);
      x = p;
    }
    if (x?.id !== f.keep) continue;
    for (const c of f.cols ?? []) {
      let y: TreeBox | undefined = d.boxes[c];
      for (const [k, i] of path) {
        const mates: TreeBox[] = (y?.outs ?? []).map((o) => d.boxes[o]!).filter((m) => !!m && step(m) === k).sort((a, m) => cmp(a.id, m.id));
        y = mates[i];
        if (!y) break;
      }
      if (y) out.push(y.id);
    }
  }
  return out;
}

/** 足す畳み全部 (今は兄弟の重ね ④ だけ) */
export function fracChaosFolds(d: TreeDoc, out: Map<string, StripFold>): void {
  // (view D8 案、S-28h ② をやめる、スイッチ chaosCardOff、開発版だけ) カオスの続きの札「≈ カオス × n 段・止まった所 m」は出さない。カオスのほかの結果は兄弟の重ね (④) でしまう
  // (11-21 オーナー「他のカオスとかは逆になんもせんでええわ兄弟で畳まれるし」、やめた畳みが残っていた = ブラック 145 の絵 3)
  sameFolds(d, out);
}
