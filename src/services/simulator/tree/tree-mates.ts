/**
 * tree-mates.ts — 兄弟の鍵 1 本 (スイッチ sibOne、開発版だけの試作。S-190d・S-28h ④ の兄弟の整理 ③、オーナー 11-25「ア」= 揃える前後の絵を見て決める)。
 * 手が写る兄弟 (tree-junk-same の frameMates) と重ねる兄弟 (tree-fold-frac-chaos の sameFolds) を同じ鍵で組む:
 *   親の手 (handKeyOf = カレンシー・お告げ・目標・残したい MOD・カタリスト・狙い無し・当たりの ☑ の狙い) + 結果の種類 (当たりも) + 当たりの狙い
 *   + 名前の組 (代表の品の印ありのネームド・✦ のネームド。ネームレスの ✦ は数だけ = S-33n9・S-11b・S-161) + 残っている MOD の数 + 「2 つとも」・いずれかの消えた本・理想手の道。
 * 入れない (null) = 始まり・素通り・削減の手前の枠・マジックの箱 (12-01)。重ねる側は段を足し、描かない箱を外す (向こうで)
 */
import type { PatchData, StageItem, StageMod } from "../../craft-stage/engine";
import { modKindOf } from "./tree-mod-kind";
import { isLowTierBox, lowTierHeldAim } from "./tree-low-tier";
import { bothOf, type TreeDoc } from "./tree-model";
import { markOf } from "./tree-ele-mark";
import { frameOfDoc, type FrameTree } from "./tree-frame";
import { lvPart } from "./tree-whittle";
import { routeSet } from "./tree-ideal-first";
import { handKeyOf } from "./tree-fold-frac-chaos";

/** 重ねる側 (services) へ品のデータを渡す (画面が setMateData で渡す。無ければ鍵を作らない) */
let dataOf: () => PatchData | null | undefined = () => null;
export const setMateData = (f: () => PatchData | null | undefined): void => { dataOf = f; };
export const mateData = (): PatchData | null | undefined => dataOf();

/**
 * 木の全部の箱の兄弟の鍵を 1 回で (箱 id → 鍵、入れない箱は null)。代表の品の枠 (frameOfDoc) と理想手の道 (routeSet) は 1 回だけ作る
 * (前は箱ごとに作り、木全体の印を毎回作り直して戦争屋の弓 184 箱で 1 手 8 秒、11-25 オーナー「前みたいに一瞬で」)。
 * 呼ぶ側は 1 回の描き・1 回の写しの中で使い回し、木を変えたら作り直す
 */
export function mateKeys(data: PatchData, d: TreeDoc): Map<string, string | null> {
  const frames = frameOfDoc(data, d).frames, route = routeSet(d), base = new Map<string, string | null>();
  for (const b of Object.values(d.boxes)) base.set(b.id, keyOf(data, d, b.id, frames.get(b.id), route));
  // 同じ鍵が上の道 (先祖) に何回出たか = 同じ手を続けて打った何回目かも鍵に入れる (要望 00c7aef2: ルーンの結果の箱に同じルーンを置くと、
  // 結果の箱が自分の先祖を兄弟と見てその手を写し、また同じ箱ができて 50 周まで写し続けた)。先祖・子孫は兄弟にならず、段の数は今までどおり問わない
  const out = new Map<string, string | null>();
  for (const [id, k] of base) {
    let n = 0;
    if (k !== null) for (let p = d.boxes[id]?.parent, i = 0; p && i < 400; p = d.boxes[p]?.parent, i++) if (base.get(p) === k) n++;
    out.set(id, k !== null && n ? `${k}#${n}` : k);
  }
  return out;
}
type Item = { rarity: string; prefixes: Array<{ modId: string; fractured?: boolean }>; suffixes: Array<{ modId: string; fractured?: boolean }> };
type Frame = { aimed: Iterable<string>; p?: number; item: Item; alts?: readonly Item[] };
const veiled = (it: Item): boolean => [...it.prefixes, ...it.suffixes].some((m) => !!(m as StageMod).unrevealed);
function keyOf(data: PatchData, d: TreeDoc, id: string, f: Frame | undefined, route: ReadonlySet<string> | null): string | null {
  const b = d.boxes[id];
  if (!b) return null;
  const c = contentOfBox(data, d, id, f);
  if (!c) return null;
  const hk = handKeyOf(d, d.boxes[b.parent ?? ""]);
  if (!hk) return null;
  const on = route ? (route.has(b.id) ? "R" : "-") : "";
  return JSON.stringify([hk, ...c, on]);
}
/**
 * 箱の中身の札 = 兄弟の物差し (結果の種類・当たりの狙い・名前の組・残っている MOD の数・2 つとも・消えた本)。親の手と理想手の道は入れない。外れの側は入れない。
 * 候補の鍵 (keyOf) と次の箱の札 (nextSig、run E6) の両方がこれを使う = 物差しは 1 本。入れない (null) = 始まり・素通り・削減の手前の枠・マジックの箱 (12-01)
 */
function contentOfBox(data: PatchData, d: TreeDoc, id: string, f: Frame | undefined, veil = false): unknown[] | null {
  const b = d.boxes[id];
  if (!b || b.out === "pass" || b.out === "start" || lvPart(b.junkKey) || !f) return null;
  // マジックの箱は兄弟にしない = 手を写さない (写す先・写す元とも)・重ねない、人が箱ごとに決める。レアリティは代表の品 (S-200) から。レアは今のまま
  // (S-190d、オーナー 12-01「マジックは全パターン決めさせるか？２ＭＯＤしかないし」。重ねたままだと後ろの枠に手が写り、未設定の ＋ も見えない)
  if (f.item.rarity === "magic") return null;
  const mods = [...f.item.prefixes, ...f.item.suffixes];
  // ✦ はネームドだけ名前で、ネームレスの ✦ は数だけ (外れの ✦ が何の MOD かで兄弟を分けない、S-33n9・S-161。洗いの K4)
  const fr = mods.filter((m) => m.fractured), frNamed = fr.filter((m) => modKindOf(data, d, m as StageMod, f.item as StageItem, id).kind === "named").map((m) => m.modId).sort();
  // (S-33g ⑨、スイッチ lowTierNet) 低ティアの道の低ティア MOD (ネームド) も名前の組に (低ティアの箱そのものは重ねたまま = G12b) = 持つ箱と消えた箱を兄弟にせず手を写さない。持たない木は鍵を変えない
  const lt = isLowTierBox(b) ? [] : mods.filter((m) => !m.fractured && !!lowTierHeldAim(data, d, m as StageMod, f.item as StageItem, id)).map((m) => m.modId).sort();
  const names = JSON.stringify([[...f.aimed].sort(), frNamed, fr.length - frNamed.length, ...(lt.length ? [lt] : [])]);
  const both = bothOf(b.junkKey).sort().join("+");
  const gone = (b.junkKey ?? "").split(";").find((p) => p.startsWith("d:ele")) ?? "";
  // 残っている MOD の数は代表の品から (前は箱ごとに見本を作り直した)。未発現の有無は次の箱の札だけに入れる (run E6、候補の鍵には入れない = オーナー 12-08「骨などを置いた瞬間に冒涜の箱には打てない・結果が違う → 未設定で出る」)
  // 未発現は代表のほかにこの箱へ着く枝の品 (alts) も見る (代表だけだと、消去・カオスで未発現が残る枝が代表に出ず冒涜の箱へ手が写った、12-08 の数え)
  return [b.out, b.aim ? markOf(d, b.aim) : null, names, mods.length, both, gone, ...(veil && (veiled(f.item) || (f.alts ?? []).some(veiled)) ? ["u"] : [])];
}

/**
 * (run E6、スイッチ sibNext) 次の箱の札: 箱 id の手の結果の箱 (子) を物差し (contentOfBox + 未発現の有無) で並べた札の組。割合は比べない
 * (オーナー 12-08「ただ単にできた箱で兄弟か決めたらええよ」。prob = 子ごとの割合も入れる、既定は切り)。手の無い箱・↩ の箱は ↩ 先の手の箱の子で見る (同じ手の戻り end D3)。子の無い手は "" (比べると手の無い箱と同じ)
 */
export function nextSig(data: PatchData, d: TreeDoc, id: string, prob = false, ft: FrameTree = frameOfDoc(data, d)): string {
  let b = d.boxes[id];
  for (let n = 0; b && !b.hand && b.back && n < 20; n++) b = d.boxes[b.back];
  if (!b?.hand) return "";
  // 札は配置ごとに覚える (配置は木の形 = 札の材料が同じ間は同じ物、frameOfDoc)。重ね・並べ・未設定の数えで同じ札を作り直さない (オーナー 12-08「その関係してる箱だけ計算するんやなかったの？」)
  let m = SIGS.get(ft);
  if (!m) SIGS.set(ft, (m = new Map()));
  const k = prob ? `p|${b.id}` : b.id;
  let s = m.get(k);
  if (s === undefined) m.set(k, (s = kidSigOf(data, d, b.id, ft.frames, prob)));
  return s;
}
const SIGS = new WeakMap<FrameTree, Map<string, string>>();
/** 箱 id の子の札。frames = 子の代表 (兄弟への写しは子だけ作った代表を渡す、tree-mate-next) */
export function kidSigOf(data: PatchData, d: TreeDoc, id: string, frames: ReadonlyMap<string, Frame>, prob = false): string {
  const b = d.boxes[id]!;
  // 同じ札の子は 1 つに数える (側で分かれた「外れが消えた」の 2 箱など。側は見ない = オーナー 12-08)。割合を入れる時は同じ札の割合を足す
  const by = new Map<string, number>();
  for (const o of b.outs) { const f = frames.get(o), k = JSON.stringify(contentOfBox(data, d, o, f, true) ?? d.boxes[o]?.out ?? ""); by.set(k, (by.get(k) ?? 0) + (f?.p ?? 0)); }
  return [...by].map(([k, p]) => (prob ? `${k}@${Math.round(p * 1e6)}` : k)).sort().join("|");
}
