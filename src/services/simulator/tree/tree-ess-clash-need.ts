/**
 * tree-ess-clash-need.ts — 「<エッセンス> と同じ系統が付いた」予測不可の枝 (S-33e2、鍵と振り分けは tree-ess-clash) が要る箱と起きる率。
 * ① 本線: 手の箱 b の手で、その外れの道の先 (MOD を消せる手を通らずに着く) のエッセンス / 合金と同じ系統の普通の MOD が新しく付く結果があれば要る。
 *    率 = b の代表の品に b の手を当てたエンジンの枝の重み (stepOutcomes) × その品にエッセンス / 合金を当てて打てない分 (エンジンの枝。完全エッセンス・合金の
 *    「1 つ消して付ける」で打てる分は引く。E-11a でエンジンは消す前に弾くので、今は引く分 0)。
 * ② 網: エッセンス / 合金の箱に来る形 (代表と、印の違う枝 alts。始まりから・フラクチャーで付いていた物も) が同じ系統を持っていれば要る (最終チェックを待たない)。
 *    ① の箱へ行った人はエッセンスの箱へ着かないので 2 重に数えない。網の率は代表から決まらないので出さない (100 人回しの回数で見る)
 */
import type { PatchData, StageItem } from "../../craft-stage/engine";
import type { TreeBox, TreeDoc } from "./tree-model";
import { effectOf, engineOmens } from "./tree-hands";
import { stepOutsShared } from "./tree-step-memo";
import { aimsOf, sampleOf } from "./tree-sample";
import { aimedOfSample } from "./tree-judge";
import { boxOutcomeOf } from "./tree-outcome";
import { clashEssOf, clashKey, clashModOf as clashModRaw, isClashBox, SIDE_OUTS } from "./tree-ess-clash";

type Hand = NonNullable<TreeBox["hand"]>;
/** clashNeeds の 1 回の呼びの間だけ、同じ品・同じ鍵の答えを覚える (エッセンスの MOD 一覧の組み立てが重い。呼びの間に品は書き換わらない) */
const memoOf = (): typeof clashModRaw => {
  const m = new Map<StageItem, Map<string, ReturnType<typeof clashModRaw>>>();
  return (data, item, ess) => {
    const per = m.get(item) ?? m.set(item, new Map()).get(item)!;
    if (!per.has(ess)) per.set(ess, clashModRaw(data, item, ess));
    return per.get(ess);
  };
};
/** 品 item にエッセンス / 合金を当てて打てない割合 (エンジンの枝。数え上げられない手は 1) */
function refusedP(data: PatchData, item: StageItem, h: Hand): number {
  const r = stepOutsShared(data, item, h.currency, engineOmens(h));
  if (!r || r === "tooMany") return 1;
  const all = r.reduce((n, o) => n + o.p, 0), ok = r.filter((o) => !o.void).reduce((n, o) => n + o.p, 0);
  return all > 0 ? 1 - ok / all : 1;
}
/** 手 h が品 low の塞ぐ MOD を消しうるか (入れ替える・消す手でエンジンの枝に消える物がある) */
function removes(data: PatchData, low: StageItem, h: Hand, ess: string, clashModOf: typeof clashModRaw): boolean {
  const e = effectOf(h.currency);
  if (e !== "swap" && e !== "remove") return false;
  const r = stepOutsShared(data, low, h.currency, engineOmens(h));
  return Array.isArray(r) && r.some((o) => !o.void && !clashModOf(data, o.item, ess));
}
/**
 * 箱 b の外れの道 (当たり・狙いが消えた・塞がったを除く結果の箱の下、↩ も辿る) で着くエッセンス / 合金の手 (鍵 → 手)。
 * 塞ぐ MOD を消しうる手 (カオス・消去など) の先は見ない (消えうる道は予測できる = 最後の確かめと網に任せる)
 */
function essOnPath(data: PatchData, doc: TreeDoc, b: TreeBox, lowOf: (ess: string) => StageItem | null, keys: readonly string[], clashModOf: typeof clashModRaw): Map<string, Hand> {
  const out = new Map<string, Hand>(), seen = new Set<string>();
  const todo = b.outs.filter((id) => !SIDE_OUTS.has(doc.boxes[id]?.out ?? "hit"));
  while (todo.length && seen.size < 400) {
    const id = todo.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const x = doc.boxes[id];
    if (!x || isClashBox(x)) continue;
    if (!x.hand) { if (x.back && doc.boxes[x.back]) todo.push(x.back); continue; }
    if (effectOf(x.hand.currency) === "essence") { if (!out.has(x.hand.currency)) out.set(x.hand.currency, x.hand); continue; }
    const lows = keys.flatMap((k) => { const it = lowOf(k); return it ? [[k, it] as const] : []; });
    if (lows.length && lows.every(([k, it]) => removes(data, it, x.hand!, k, clashModOf))) continue;
    todo.push(...x.outs);
  }
  return out;
}
/** 木のエッセンス / 合金の手の鍵 */
const essKeysOf = (doc: TreeDoc): string[] => [...new Set(Object.values(doc.boxes).flatMap((x) => (x.hand && effectOf(x.hand.currency) === "essence" ? [x.hand.currency] : [])))];

export interface ClashNeed { ess: string; /** 起きる率 (0〜1。網は null) */ p: number | null }
/** 箱 bId の結果に要る「同じ系統が付いて打てない」箱 (① 本線・② 網)。alts = 配置のほかの形の品 (② だけ使う) */
export function clashNeeds(data: PatchData, doc: TreeDoc, bId: string, alts: readonly StageItem[] = []): ClashNeed[] {
  const b = doc.boxes[bId], clashModOf = memoOf();
  if (!b?.hand) return [];
  const s = sampleOf(data, doc, bId, 1);
  if (s.note === "none" || s.note?.startsWith("cant:") || s.note === "tooMany" || s.note === "split") return [];
  if (effectOf(b.hand.currency) === "essence") {
    const ess = b.hand.currency;
    return [s.item, ...alts].some((it) => !!clashModOf(data, it, ess)) ? [{ ess, p: null }] : [];
  }
  const keys = essKeysOf(doc);
  if (!keys.length) return [];
  const r = stepOutsShared(data, s.item, b.hand.currency, engineOmens(b.hand));
  if (!r || r === "tooMany") return [];
  const lows = new Map<string, StageItem | null>(); // 道の先の箱ごとに同じ答えなので鍵ごとに 1 回 (重かった)
  const lowOf = (ess: string): StageItem | null => {
    if (!lows.has(ess)) lows.set(ess, clashModOf(data, s.item, ess) ? null : r.filter((o) => !o.void && !!clashModOf(data, o.item, ess)).sort((x, y) => y.p - x.p)[0]?.item ?? null);
    return lows.get(ess)!;
  };
  const out: ClashNeed[] = [];
  const aims = aimsOf(data, doc), aimed = aimedOfSample(doc, bId, s.item);
  /**
   * 結果 o がこの箱へ行く人か (回す・配置と同じ行き先 boxOutcomeOf で外れ側 = 当たり・狙いが消えた・ほかの塞がったでない)。
   * 当たりの MOD そのものが同じ系統の時 (移動スピードの狙いが付いた = 当たりの箱へ行く) も数えていて、誰も来ない箱が親の見本のまま残った
   * (11-29 猫ごたつ さんの要望 0d3d48df・676505f0: 高貴の下の「移動スピードのエッセンスと同じ系統」の箱、その下の手の結果も全部親と同じ見本)
   */
  const toSide = (o: { item: StageItem }, ess: string): boolean => {
    const oc = boxOutcomeOf(data, doc, b, s.item, o.item, aims, aimed);
    return oc.out === "blocked" ? oc.junkKey === clashKey(ess) : !SIDE_OUTS.has(oc.out);
  };
  for (const [ess, h] of essOnPath(data, doc, b, lowOf, keys, clashModOf)) {
    if (clashModOf(data, s.item, ess)) continue; // 打つ前から塞がっている = この手で付いたのではない (② の網が受ける)
    let p = 0;
    for (const o of r) if (!o.void && clashModOf(data, o.item, ess) && toSide(o, ess)) p += o.p * refusedP(data, o.item, h);
    if (p > 0) out.push({ ess, p }); // エンジンの枝の重み (打てない枝 void も入れて合計 1) をそのまま足す
  }
  return out;
}
/** 箱 ecId (鍵 ec:) の起きる率 (題の %。網の箱・出せない時は null) */
export function clashRateOf(data: PatchData, doc: TreeDoc, ecId: string): number | null {
  const c = doc.boxes[ecId], ess = clashEssOf(c?.junkKey);
  if (!c?.parent || !ess) return null;
  return clashNeeds(data, doc, c.parent).find((x) => x.ess === ess)?.p ?? null;
}
