/**
 * tree-ele-any.ts — 「いずれかの元素耐性」の狙い (S-10h、スイッチ eleAny、11-15 オーナー「おｋ その形で作って」)。
 *
 * 一般の火・冷気・雷耐性のどれか 1 つが段以上で付けば当たり。2 つ・3 つ置いた時は違う元素で数える = 段の厳しい狙いから 1・2・3 番 (anyEle)、
 * n 番の狙いは段を満たす元素耐性が n 個あれば付いている (段が入れ子なので数えで組が決まる)。元素を決めた狙い (今までの狙い) の元素は数えない (eleSkip)。
 * 当たりの判定はエンジン (aimHits の札の anyEle・eleSkip、ジン)。ここは札を作る・番号を揃える・前の木を読み替えるだけ。
 * 札の modId は火・冷気・雷の modId を 1 つずつ使う (札を分ける。置けるのは元素を決めた物と合わせて 3 つまで)。名前の印 (S-60) は借りた modId でなく
 * 「いずれか」の自分の印 ele:<番号> (tree-ele-mark の markOf、S-10h2 ⑧)。
 */
import { ANY_ELE_FAMILIES, aimHits, anyEleIds, anyEleMod, tierIndexOf, without, type AimTarget, type PatchData, type StageItem } from "../../craft-stage/engine";
import { shallowRef } from "vue";
import { flag, type Flag } from "../../../web/release-flags";
import { tr } from "../../../i18n/lang";
import type { Aim, TreeDoc } from "./tree-model";

/** まとめる系統 (一般の火・冷気・雷耐性。全ての元素耐性・混沌・2 元素・冒涜・エッセンスの耐性は今のまま) = エンジンの物 */
export const ELE_FAMILIES = ANY_ELE_FAMILIES;
export const eleAnyOn = (): boolean => flag("eleAny");
/** (S-10h3) 手の窓で火・冷気・雷の単体の行を出さない口 (デイリーの D-06d が使う。シミュの木では使わない = 既定 false) */
const singlesOff = shallowRef(false);
export const setEleSinglesOff = (b: boolean): void => { singlesOff.value = b; };
export const eleSinglesOff = (): boolean => singlesOff.value;
/**
 * (S-10h3 ②〜④) デイリーの「いずれか」のお題の木か: 挑戦の画面 (setEleSinglesOff を置いている間) か、順位から開いた木 (dailyPast) で完成形に「いずれか」がある時 (スイッチ dailyEleAll)。
 * 箱の MOD の行・最終チェックの固まった外れの名前・「エミュで試す」が見る。シミュの木では false (見え方は変わらない)
 */
export const eleDailyOn = (doc?: Pick<TreeDoc, "dailyPast" | "memoAims"> | null): boolean =>
  singlesOff.value || (flag("dailyEleAll") && !!doc?.dailyPast && !!doc.memoAims?.some((a) => a.anyEle));
/** デイリーの「いずれか」の木で、一般の火・冷気・雷耐性の MOD の文の元素の語を「いずれかの元素耐性」に (それ以外はそのまま) */
export const eleDailyText = (data: PatchData, doc: Pick<TreeDoc, "dailyPast" | "memoAims"> | null | undefined, modId: string, text: string): string =>
  eleDailyOn(doc) && isEleMod(data, modId) ? eleAnyText(text) : text;

/**
 * (S-211d) 「エミュで試す」へ渡す完成形の品から「いずれかの元素耐性」の行を外す (枠は空けておく)。札の品は借りた火・冷気・雷の modId で付けているので、
 * そのまま渡すとエミュでは「火耐性」などの決め打ちになる (オーナー 11-25「いずれか耐性を選択時にエミュへ行くをするとバグるからそれもっていかないでいいよ。空けといてエミュはそこ」)。
 * 元素を決めた狙いと同じ modId の MOD は残す。枠に入らなかった狙い (left) からも外す
 */
export function dropAnyEleForEmu<G extends { item: StageItem; left: Array<{ modId: string; anyEle?: number }> }>(g: G, goals: ReadonlyArray<{ modId: string; anyEle?: number }>): G {
  // 当たりの比べはエンジンの aimHits (札の借りた modId の狙いに当たり、元素を決めた狙いには当たらない行だけ外す)
  const tgt = (a: { modId: string }): AimTarget => ({ modId: a.modId, minTierIndex: 0 });
  const anyT = goals.filter((a) => a.anyEle).map(tgt), keepT = goals.filter((a) => !a.anyEle).map(tgt);
  if (!anyT.length) return g;
  // 外すのはエンジンの without (MOD を 1 つ外した形) で 1 つずつ
  const gone = [...g.item.prefixes, ...g.item.suffixes].filter((m) => anyT.some((t) => aimHits(m, t)) && !keepT.some((t) => aimHits(m, t)));
  const item = gone.reduce((it, m) => without(it, m), g.item);
  return { ...g, item, left: g.left.filter((a) => !a.anyEle) };
}

/** 一般の火・冷気・雷耐性の MOD か (エンジンの anyEleMod) */
export const isEleMod = (data: PatchData, modId: string): boolean => anyEleMod(data, modId);
/** 同じ部位の一般の火・冷気・雷の modId (並びは火・冷気・雷、エンジンの anyEleIds) */
export const eleIdsOf = (data: PatchData, modId: string): string[] => anyEleIds(data, modId);

/** 「いずれか」の札 (エンジンの AimTarget に anyEle・eleSkip・anyEleTiers) */
export type EleTarget = AimTarget & { anyEle?: number; eleSkip?: readonly string[]; anyEleTiers?: readonly number[]; /** 手の窓で単体で選んだ火・冷気・雷 (eleOne) の札。「いずれか」の取り合い (eleClaimOf) が当たる MOD を取らない相手 (S-10h2 ⑧) */ eleOne?: true };
interface EleAimLike { modId: string; tier: number; skip?: readonly number[]; anyEle?: number; eleSkip?: readonly string[]; eleTiers?: readonly number[]; eleOne?: boolean }
/**
 * 狙い → エンジンの札 (段の番号。「いずれか」なら番号・数えない系統・置いた「いずれか」全部の段も)。tier を渡すとその段で。
 * 全部の段 (eleTiers) を渡すと、付いているかはエンジンの割り当て (厳しい本から順に良い元素耐性を当てる、S-10h ②) で見る
 */
export function aimTargetOf(data: PatchData, a: EleAimLike, tier = a.tier): EleTarget {
  const t: EleTarget = { modId: a.modId, minTierIndex: tierIndexOf(data, a.modId, tier) };
  if (a.eleOne) t.eleOne = true;
  if (a.skip?.length) t.skipTiers = a.skip; // 外した段 (S-38c、エンジンの skipTiers)。「いずれか」の割り当ては外しを見ない
  if (!a.anyEle) return t;
  t.anyEle = a.anyEle;
  if (a.eleSkip?.length) t.eleSkip = a.eleSkip;
  if (a.eleTiers?.length) t.anyEleTiers = tier === a.tier ? a.eleTiers : a.eleTiers.map((x, i) => (i === a.anyEle! - 1 ? tier : x));
  return t;
}

/**
 * 始まりの品の MOD (段は T) のうち「いずれか」の狙いが取る物 → 取った狙い (S-10h2 ①、根 2 = 借りた元素の modId と実物を直に比べない)。
 * 段の厳しい本から順に、まだ取られていない一番前の段に届く一般の火・冷気・雷耐性 (✦ と元素を決めた狙いの系統は取らない)。
 * 前は完成形が借りた元素の modId で比べ、借りた火なら「いずれか」付き・冷気なら外れと元素で変わった
 */
export function startEleClaim<M extends { modId: string; tier: number; fractured?: unknown }>(data: PatchData, goals: readonly Aim[], mods: readonly M[]): Map<M, Aim> {
  const out = new Map<M, Aim>(), any = goals.filter((g) => g.anyEle && !g.fractured).sort((a, b) => a.anyEle! - b.anyEle!);
  for (const g of any) {
    const m = mods.find((x) => !x.fractured && !out.has(x) && isEleMod(data, x.modId) && !g.eleSkip?.includes(data.mods.get(x.modId)?.family ?? "") && x.tier <= g.tier);
    if (m) out.set(m, g);
  }
  return out;
}
/** 札の「いずれか」の印 (番号・段の並び・数えない系統) だけ。札を {modId, tier} に作り直す所で印を落とさない (S-10h2 の根 1、印が落ちると借りた元素を決めた狙いになる) */
export const eleMarkOf = (a: EleAimLike): Pick<EleAimLike, "anyEle" | "eleTiers" | "eleSkip"> =>
  a.anyEle ? { anyEle: a.anyEle, ...(a.eleTiers?.length ? { eleTiers: [...a.eleTiers] } : {}), ...(a.eleSkip?.length ? { eleSkip: [...a.eleSkip] } : {}) } : {};
const noEle = <A extends EleAimLike>(a: A): A => { if (a.anyEle == null && a.eleSkip == null && a.eleTiers == null) return a; const { anyEle: _n, eleSkip: _s, eleTiers: _t, ...r } = a; return r as A; };
/**
 * 完成形の狙いの「いずれか」を揃える: 札の modId (前からの物はそのまま、新しい物は空いた元素へ。空きが無い物は外す)・番号 (段の厳しい順、同じ段は火・冷気・雷の順)・
 * 数えない系統 (元素を決めた狙いの系統)。「いずれか」が無ければそのまま
 */
export function tidyGoals(data: PatchData, goals: readonly Aim[]): Aim[] {
  const any = goals.filter((a) => a.anyEle);
  if (!any.length) return goals.map(noEle);
  const plain = goals.filter((a) => !a.anyEle && a.via !== "desecrated" && isEleMod(data, a.modId));
  const skip = [...new Set(plain.map((a) => data.mods.get(a.modId)!.family))];
  const used = new Set(plain.map((a) => a.modId)), idOf = new Map<Aim, string>();
  for (const a of any) if (isEleMod(data, a.modId) && !used.has(a.modId)) { idOf.set(a, a.modId); used.add(a.modId); }
  for (const a of any) if (!idOf.has(a)) { const free = eleIdsOf(data, a.modId).find((id) => !used.has(id)); if (free) { idOf.set(a, free); used.add(free); } }
  const famIx = (a: Aim): number => ELE_FAMILIES.indexOf(data.mods.get(idOf.get(a)!)?.family ?? "");
  const order = [...idOf.keys()].sort((x, y) => x.tier - y.tier || famIx(x) - famIx(y));
  const rank = new Map(order.map((a, i) => [a, i + 1]));
  const tiers = order.map((a) => a.tier); // 置いた「いずれか」全部の段 (厳しい順)。付いているかはエンジンの割り当てで見る (S-10h ②)
  return goals.filter((a) => !a.anyEle || idOf.has(a)).map((a) => {
    if (!a.anyEle) return noEle(a);
    const { eleSkip: _s, eleTiers: _t, ...r } = a;
    return { ...r, modId: idOf.get(a)!, anyEle: rank.get(a)!, ...(skip.length ? { eleSkip: skip } : {}), eleTiers: tiers };
  });
}

/** 木の中の狙いの形の物 (modId と段の T を持つ物。アイテムの MOD は tierIndex なので入らない) を全部 */
export function eachAim(x: unknown, f: (a: EleAimLike & Record<string, unknown>) => void, seen = new Set<unknown>()): void {
  if (!x || typeof x !== "object" || seen.has(x)) return;
  seen.add(x);
  if (Array.isArray(x)) { for (const v of x) eachAim(v, f, seen); return; }
  const o = x as Record<string, unknown>;
  if (typeof o.modId === "string" && typeof o.tier === "number") f(o as EleAimLike & Record<string, unknown>);
  for (const [k, v] of Object.entries(o)) if (k !== "examples" && k !== "built") eachAim(v, f, seen);
}
/** 完成形の「いずれか」の番号・数えない系統を木の中の同じ札 (手の ☑・残したい MOD・当たりの箱) へ写す。完成形の「いずれか」で無くなった元素の札は印を外す */
function syncAims(data: PatchData, d: TreeDoc): void {
  const goals = d.memoAims ?? [], any = goals.filter((a) => a.anyEle), byId = new Map(any.map((a) => [a.modId, a]));
  const loose = any.length ? Math.max(...any.map((a) => a.tier)) : 0, skip = any[0]?.eleSkip;
  const { memoAims: _m, ...rest } = d;
  eachAim(rest, (a) => {
    if (a.eleOne) return; // 手の窓で単体で選んだ元素 (S-10h ⑩) は元素を決めた狙いのまま
    // 借りる元素が替わった札 (完成形に元素を決めた火を足して「いずれか」1 番が火 → 冷気に、など) は modId では見つからないので番号で引き、借りる元素も揃える
    // (S-10h2 の根 1・S12: 前は印を消して、木の中の札が黙って火を決めた狙いに戻った)
    const g = byId.get(a.modId) ?? (a.anyEle && a.anyEle <= any.length ? any.find((x) => x.anyEle === a.anyEle) : undefined);
    if (g) {
      a.modId = g.modId; a.anyEle = g.anyEle; if (g.eleSkip?.length) a.eleSkip = [...g.eleSkip]; else delete a.eleSkip; if (g.eleTiers?.length) a.eleTiers = [...g.eleTiers]; else delete a.eleTiers; return; }
    // 使い回しの札 (完成形に置いた本数より後の番号、S-10h ⑧ = tree-ele-reuse): 印は残し、数えない系統と段の並びを完成形に揃える
    if (a.anyEle && a.anyEle > any.length && any.length) {
      if (skip?.length) a.eleSkip = [...skip]; else delete a.eleSkip;
      const t = any.map((x) => x.tier).sort((x, y) => x - y).slice(0, a.anyEle);
      while (t.length < a.anyEle) t.push(loose);
      a.eleTiers = t;
      return;
    }
    if (a.anyEle != null || a.eleSkip != null || a.eleTiers != null) { delete a.anyEle; delete a.eleSkip; delete a.eleTiers; }
  });
  void data;
}

/**
 * 前の木の読み替え (S-10h ④ = オーナー「Aだね」): 印 eleAny の無い木の、完成形の一般の火・冷気・雷の狙い (付け方 ふつう / ✦ / 冒涜 のどれも = S-10h ①) と、
 * 木の中の同じ札を「いずれかの元素耐性」にする (段はそのまま、数は元素の数)。印を付けて返す (渡した物は書き換えない)。スイッチの off はそのまま (デイリーのお題の木は開く側が印 eleAny を付ける = 読み替えない、S-10h ④)
 */
export function readEleAny<D extends TreeDoc>(data: PatchData, src: D): D {
  if (!eleAnyOn()) return src;
  if (src.eleAny) {
    // 段の並び (eleTiers) の無い前の保存 (11-15 夜より前) は、開いた時に揃え直す (割り当ての数え方、S-10h ②)
    if (!(src.memoAims ?? []).some((a) => a.anyEle && !a.eleTiers?.length)) return src;
    const d = JSON.parse(JSON.stringify(src)) as D;
    d.memoAims = tidyGoals(data, d.memoAims ?? []);
    syncAims(data, d);
    return d;
  }
  const d = JSON.parse(JSON.stringify(src)) as D;
  d.eleAny = 1;
  const conv = new Set((d.memoAims ?? []).filter((a) => isEleMod(data, a.modId)).map((a) => a.modId));
  if (!conv.size) return d;
  eachAim(d, (a) => { if (conv.has(a.modId)) a.anyEle = 1; });
  d.memoAims = tidyGoals(data, d.memoAims ?? []);
  syncAims(data, d);
  return d;
}
/**
 * 木を変えた後に揃える (use-tree の edit): 印の無い木は読み替え (新しい木は狙いが無いので印だけ付く)、印のある木は完成形の「いずれか」を揃えて木の中へ写す。
 * 書き換えるのは d そのもの
 */
export function tidyEleAny(data: PatchData, d: TreeDoc): void {
  if (!eleAnyOn()) return;
  if (!d.eleAny) { const r = readEleAny(data, d); for (const k of Object.keys(d)) delete (d as unknown as Record<string, unknown>)[k]; Object.assign(d, r); return; }
  if (!(d.memoAims ?? []).some((a) => a.anyEle) && !JSON.stringify(d.boxes).includes("\"anyEle\"")) return;
  d.memoAims = tidyGoals(data, d.memoAims ?? []);
  syncAims(data, d);
}

/** 狙いの文の元素の語を「いずれかの元素耐性」に (「火耐性 (41-45)%」→「いずれかの元素耐性 (41-45)%」、英語は "to Fire Resistance" → "to any Elemental Resistance")。S-10h ③ */
/** many = 完成形の「いずれか」の本数。2 本以上の木は頭に番号 ①②③ (スイッチ eleNoMark、S-10h2 ⑥)、スイッチの外は今までどおり 2 本目から「(2 つ目)」 */
export const eleAnyText = (text: string, n = 1, many = 0): string => {
  const t = text.replace(/(火|冷気|雷)耐性/, "いずれかの元素耐性").replace(/(Fire|Cold|Lightning) Resistance/, "any Elemental Resistance");
  if (eleNoOn() && many >= 2) return eleNoText(t, n);
  return t + (n > 1 ? tr(` (${n} つ目)`, ` (#${n})`) : "");
};
/** 「いずれか」の番号 ①②③ を頭に (2 本は別の MOD 2 つとして、出る所どこでも同じ番号 = 完成形の並び、S-10h2 ⑥) */
export const eleNoText = (text: string, n: number): string => `${"①②③④⑤"[n - 1] ?? `(${n})`} ${text}`;
export const eleNoOn = (): boolean => flag("eleNoMark" as Flag);
/** 箱のカード・残したい MOD・完成形のカードに渡す札の番号 (スイッチの外は今までどおり番号なし = 1) */
export const eleShown = <A extends { anyEle?: number }>(a: A): A => (eleNoOn() || !a.anyEle ? a : { ...a, anyEle: 1 });

/**
 * 手の窓の ☑ の候補の「いずれか」は、段ごとにまだ付いていない番号の小さい方から、その手で付く数まで (S-10h ②。偉大な高貴なら 2 つ目まで、置いた本数が上限)。
 * 同じ段の本は小さい番号の後でしか付かないので、その上の番号の箱は見本が作れない (白からの錬金で 2 番だけの当たりの箱が「MOD なし」になった)。
 * 2 つとも付いた人は「2 つとも付いた」の箱 (S-22d)
 */
export function nextEleOnly<A extends { anyEle?: number; tier: number }>(open: readonly A[], adds = 1): A[] {
  // 割り当ての数え方 (11-15 夜、S-10h ②): 段の違う本は 1 手でどれも付きうる (T2 以上 + T3 以上なら T2 が付けば 1 番、T3 が付けば 2 番)。
  // 同じ段の本は番号の小さい方から付くので、段ごとにまだ付いていない番号の小さい方から、その手で付く数 (adds) まで
  const keep = new Set<A>(), perTier = new Map<number, number>();
  for (const a of open.filter((x) => x.anyEle).sort((x, y) => x.anyEle! - y.anyEle!)) {
    const n = perTier.get(a.tier) ?? 0;
    if (n < Math.max(1, adds)) { keep.add(a); perTier.set(a.tier, n + 1); }
  }
  return open.filter((a) => !a.anyEle || keep.has(a));
}

/**
 * 「いずれか」の後の本 = 同じ段で番号の小さい本が list にある本 (S-10h ②)。手の窓では 1 本目の下の「☐ 2 個目の MOD も狙う」にする (2 つ付く手だけ)。
 * 1 つしか付かない手では、候補にある本と同じ段の後の本を灰色の行にも出さない
 */
export function eleLaterOf<A extends { anyEle?: number; tier: number }>(a: A, list: readonly A[]): A | null {
  if (!a.anyEle) return null;
  return list.filter((x) => x !== a && x.anyEle && x.tier === a.tier && x.anyEle < a.anyEle!).sort((x, y) => y.anyEle! - x.anyEle!)[0] ?? null;
}
