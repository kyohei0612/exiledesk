/**
 * tree-goal-flux.ts — 完成形に耐性フラックスの適用を置く (S-31k 案 A、要望 r/Arxl3TMg)。
 * オーナー 11-26「ルーンのとこに耐性フラックス置いてつけた瞬間変換してあげるか」「A」「そこはおｋ　あとはフラックスを付けて完成させる旨をＭＯＤ決めるところで実装出来たら終わり」。
 * 完成形の札は狙いの耐性をそのフラックスで変えた形 (変え方はエンジンの applyCurrency = E-73・E-73a、段は表どおり)。MOD 一覧・手の窓の狙いは変える前のまま (memoAims は替えない)。
 * 完成の判定はフラックスを打った後: 箱の品に、狙いの MOD でまだそのフラックスで変わる物があれば完成にしない (打てるかの見方は S-31h の fluxBlock と同じ = 狙いの MOD だけの品にエンジンで打てるか)
 */
import { aimHits, anyEleIds, applyCurrency, mulberry32, useReason, without, withMod, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { tierRankOf } from "../../craft-stage/tier-rank";
import { placeMods } from "../sim-engine";
import { flag } from "../../../web/release-flags";
import { aimKey, type Aim, type TreeDoc } from "./tree-model";

/** 選べる耐性のフラックス (棚の「フラックス」の節と同じ 4 つ。変え方はエンジン) */
export const GOAL_FLUX_KEYS = ["flux_fire", "flux_cold", "flux_lightning", "flux_chaos"] as const;

/** 完成形に置いた耐性フラックス (置いていない木は null) */
export const goalFluxOf = (doc: TreeDoc): string | null => (doc.goalFlux && (GOAL_FLUX_KEYS as readonly string[]).includes(doc.goalFlux) ? doc.goalFlux : null);

/* フラックスはそれを選んだ狙い (印 flux) だけに掛ける (S-31k ⑥)。印の無い前の木は今までどおり変わる狙い全部。
 * 「いずれかの元素耐性」にはフラックスを付けない・打たない (オーナー 11-28 深夜「いずれか耐性にはフラックスでつけれんくしておｋ」「色々実装不足だから」) */
/**
 * (S-31k ⑦) 開いた木の「いずれか」の本に付いたフラックスを外す: 印のある木は「いずれか」の本の印だけ外し、印が無くなれば完成形のフラックスも外す。
 * 印の無い前の木 (変わる狙い全部に掛けていた形) は、「いずれか」でない狙いのうちそのフラックスで変わる物に印を付け直す (無ければフラックスを外す)は何もしない
 */
export function dropAnyFlux(data: PatchData, d: TreeDoc): void {
  if (!d.goalFlux) return;
  const list = d.memoAims ?? [];
  if (!list.some((a) => a.anyEle)) return;
  if (list.some((a) => a.flux)) for (const a of list) { if (a.anyEle) delete a.flux; }
  else for (const a of list) if (!a.anyEle && !a.fractured && fluxKeysOf(data, d.base, d.itemLevel, a.modId, a.tier).includes(d.goalFlux)) a.flux = true;
  if (!list.some((a) => a.flux)) delete d.goalFlux;
}
/** フラックスを掛ける狙い (印のある狙い。印の無い前の木は null = 変わる狙い全部) */
export function fluxMarked(doc: TreeDoc): Aim[] | null {
  const m = (doc.memoAims ?? []).filter((a) => a.flux);
  return m.length ? m : null;
}
/**
 * 完成形のカードに出すフラックスの形: 品にエンジンで打った形のうち、印のある狙いの行だけを変えた形 (S-31k ⑥)。
 * ほかの耐性の行は変える前のまま (フラックスを選んだ後に「ふつう」で付けた冷気耐性が混沌耐性に変わっていた、オーナー 11-28)
 */
export function fluxedGoal(data: PatchData, doc: TreeDoc, item: StageItem, key: string): { item: StageItem; pairs: Array<{ from: StageMod; to: StageMod }> } | null {
  if (goalFluxStop(data, doc, key)) return null; // 1.0: 作れない完成形 (同じ属性の耐性が 2 つ) は見せない
  const marked = fluxMarked(doc);
  if (!marked) return fluxed(data, item, key);
  // 印の無い狙いの行は外して打ち、打った後に戻す (同じ MOD かはエンジンの aimHits)
  const hits = (m: StageMod, as: readonly Aim[]): boolean => as.some((a) => aimHits(m, { modId: a.modId, minTierIndex: 0 }));
  const plain = (doc.memoAims ?? []).filter((a) => !a.flux);
  const keep = [...item.prefixes, ...item.suffixes].filter((m) => hits(m, plain) && !hits(m, marked));
  const r = fluxed(data, keep.reduce((it, m) => without(it, m), item), key);
  return r ? { item: keep.reduce((it, m) => withMod(it, m), r.item), pairs: r.pairs } : null;
}
/**
 * フラックスを選んだ狙いに印を付ける。完成形のフラックスは 1 つなので、違うフラックスに選び直した時はほかの狙いの印を外す
 */
export function markFlux(d: TreeDoc, key: string, pick: (a: Aim) => boolean): void {
  const list = d.memoAims ?? [];
  // (hand E23a、オーナー 12-09 の仮) 1.0 のフラックスは 1 回で 1 つだけ変え、変えた先の属性が付くと 2 回目は打てない (E-73) ので印も 1 つ: 選び直すと前の印は外れる
  void key;
  for (const a of list) delete a.flux;
  const a = list.find(pick);
  if (a) a.flux = true;
}
/** 狙いを外した後: 印のある狙いが無くなったら完成形のフラックスも外す (印の無い前の木はそのまま) */
export function dropFluxIfNone(d: TreeDoc, hadMark: boolean): void {
  if (hadMark && !(d.memoAims ?? []).some((a) => a.flux)) delete d.goalFlux;
}
/** 品にフラックスを打った形 (エンジンの applyCurrency)。打てなければ null。pairs = 変わった MOD の前と後 */
export function fluxed(data: PatchData, item: StageItem, key: string): { item: StageItem; pairs: Array<{ from: StageMod; to: StageMod }> } | null {
  const r = applyCurrency(data, item, key, mulberry32(1));
  return r.applied && r.converted?.mods.length ? { item: r.item, pairs: r.converted.mods } : null;
}

const stopMemo = new Map<string, string | null>();
/**
 * (hand E23b、E-73 の 1.0 の行) 完成形の狙いを全部付けた品にエンジンでそのフラックスを打てない訳 (打てれば null)。
 * パッチノート「同じ種類のモッドを複数作れなくなりました」= 変える先の属性の耐性がほかの狙いにあると打てない (エンジンの useReason、木は自前で見ない G-40)。
 * 「いずれか」の本は借りた元素 (仮の火) で付くので品に入れない (いずれか + フラックスは S-31k ⑦ でまだ作っていない)。add = これから足す狙い
 */
export function goalFluxStop(data: PatchData, doc: TreeDoc, key: string, add?: { modId: string; tier: number }): string | null {
  const aims = [...(doc.memoAims ?? []).filter((a) => !a.anyEle).map((a) => ({ modId: a.modId, tier: a.tier })), ...(add ? [add] : [])];
  const memo = `${doc.base}|${doc.itemLevel}|${key}|${aims.map((a) => `${a.modId}#${a.tier}`).join(",")}`;
  if (stopMemo.has(memo)) return stopMemo.get(memo)!;
  let out: string | null = null;
  try {
    const it = placeMods(data, doc.base, doc.itemLevel, aims, mulberry32(1)).item;
    out = useReason(data, it, key);
  } catch { /* 付けられない狙いの組は見ない */ }
  if (stopMemo.size > 500) stopMemo.clear();
  stopMemo.set(memo, out);
  return out;
}

const keysMemo = new Map<string, string[]>();
/**
 * その MOD (その段) を変える耐性フラックス (S-31k ①、スイッチ fluxBtn = MOD を決めるページの行の「フラックス」)。
 * その MOD だけの品をベースに付けてエンジンで打った形から (変わる物が無いフラックスは入れない。耐性でない MOD は空)
 */
export function fluxKeysOf(data: PatchData, base: string, itemLevel: number, modId: string, tier: number): string[] {
  const memo = `${base}|${itemLevel}|${modId}|${tier}`;
  const hit = keysMemo.get(memo);
  if (hit) return hit;
  let out: string[] = [];
  try {
    const one = placeMods(data, base, itemLevel, [{ modId, tier }], mulberry32(1));
    if (!one.left.length) out = GOAL_FLUX_KEYS.filter((k) => !!fluxed(data, one.item, k));
  } catch { /* 付けられない MOD は変える物も無い */ }
  if (keysMemo.size > 2000) keysMemo.clear();
  keysMemo.set(memo, out);
  return out;
}

/**
 * 「いずれかの元素耐性」の段を変える耐性フラックス (火・冷気・雷のどれで付いても、そのどれかを変える物 = 火炎・冷却・雷撃・虚無の 4 つ)。
 * 先頭の元素 (仮の火) だけで引くと火炎が出なかった (11-26 オーナー「仮で置く処理やめて？いずれか耐性で処理してくれ」)
 */
export function fluxKeysOfAny(data: PatchData, base: string, itemLevel: number, modId: string, tier: number): string[] {
  const got = new Set(anyEleIds(data, modId).flatMap((id) => fluxKeysOf(data, base, itemLevel, id, tier)));
  return GOAL_FLUX_KEYS.filter((k) => got.has(k));
}

const pairMemo = new Map<string, Array<{ from: Aim; to: Aim }>>();
/**
 * 完成形の狙いとそれをフラックスで変えた狙いの組 (変わらない狙いは入れない)。1 つずつ狙いだけの品に付けてエンジンで打った形から (段は表どおり)。
 * 変えた先は単体の札 (eleOne = 印は本物の modId。「いずれか」の印にしない)
 */
export function goalFluxPairs(data: PatchData, doc: TreeDoc): Array<{ from: Aim; to: Aim }> {
  const key = goalFluxOf(doc);
  if (!key || goalFluxStop(data, doc, key)) return []; // (hand E23b) 打てない完成形は変えた形を狙わない
  return fluxPairsOf(data, doc, key, fluxMarked(doc) ?? doc.memoAims ?? []); // (S-31k ⑥) 印のある狙いだけ
}
/** 狙い aims をフラックス key で変えた狙いの組 (完成形のフラックス hand E23 と、木に置いたフラックスの持ち越し hand E0b で同じ作り) */
function fluxPairsOf(data: PatchData, doc: TreeDoc, key: string, aims: readonly Aim[]): Array<{ from: Aim; to: Aim }> {
  const memo = `${doc.base}|${doc.itemLevel}|${key}|${aims.map((a) => `${a.modId}#${a.tier}#${a.anyEle ?? ""}#${a.fractured ? 1 : ""}#${a.flux ? 1 : ""}`).join(",")}`;
  const hit = pairMemo.get(memo);
  if (hit && hit.every((x) => aims.includes(x.from))) return hit; // 組の from は狙いの札そのもの (judgeGoals が札で引く)。札が作り直されていれば引き直す
  const out: Array<{ from: Aim; to: Aim }> = [];
  for (const a of aims) {
    if (a.fractured) continue; // フラクチャーした MOD は変わらない (E-22a)
    // 「いずれか」は火・冷気・雷のどれでも: 借りた元素 (仮の火) がフラックスの元素と同じ時 (火炎) も、変わる元素で変えた形を狙いに
    const ids = a.anyEle ? anyEleIds(data, a.modId) : [a.modId];
    for (const id of ids) {
      try {
        const one = placeMods(data, doc.base, doc.itemLevel, [{ modId: id, tier: a.tier }], mulberry32(1));
        const c = one.left.length ? null : fluxed(data, one.item, key)?.pairs[0]; // 狙い 1 つだけの品なので変わるのはその狙いの MOD
        if (c) {
          // 変えた先は単体の札 (eleOne = 印は本物の modId。火・冷気・雷でも「いずれか」の印に読み替えない)
          out.push({ from: a, to: { modId: c.to.modId, tier: tierRankOf(data, c.to.modId, c.to.tierIndex), eleOne: true } });
          break;
        }
      } catch { /* 付けられない狙いは変えた形も無い */ }
    }
  }
  if (pairMemo.size > 200) pairMemo.clear();
  pairMemo.set(memo, out);
  return out;
}
/**
 * フラックスで変えた完成形の狙い (変わらない狙いは入れない)。
 * フラックスで変わった MOD が完成形の段に届くかを見るのに使う (S-31h ⑤ の「低ティア」にしない)
 */
export const goalFluxAims = (data: PatchData, doc: TreeDoc): Aim[] => goalFluxPairs(data, doc).map((x) => x.to);
/**
 * (スイッチ fixedCarry、sim-rules-hand E0b) 木の箱に置いたフラックスで、完成の MOD と木の当たりの箱の狙いが変わった先の狙い。
 * オーナー 12-06 r/d-a46d990a5c「狙い通り行動したことに対してネームドからネームレスに変換はルールにそもそも反するでしょ」: 変わった先が完成の MOD に無くても (虚無で火・冷気 → 混沌など)
 * 中身の狙いに入れ、☑ を変わった先へ持ち越す (tree-flux の fluxAimed が拾う)。前は変わった先が外れ (オレンジ) になった (要望 6d048eb9 猫ごたつさん)
 */
export function treeFluxAims(data: PatchData, doc: TreeDoc): Aim[] {
  if (!flag("fixedCarry")) return [];
  const keys = new Set<string>(), aims: Aim[] = [...(doc.memoAims ?? [])], had = new Set(aims.map(aimKey)); // 重ねは札の鍵で見る (MOD の一致はエンジンの口だけ、G-40)
  for (const b of Object.values(doc.boxes)) {
    const k = b.hand?.currency;
    if (k && (GOAL_FLUX_KEYS as readonly string[]).includes(k)) keys.add(k);
    for (const a of b.out === "hit" && b.aim ? [b.aim, ...(b.anyOf ?? [])] : []) if (!had.has(aimKey(a))) { had.add(aimKey(a)); aims.push(a); }
  }
  const out: Aim[] = [], got = new Set<string>();
  for (const k of keys) for (const { to } of fluxPairsOf(data, doc, k, aims)) if (!got.has(aimKey(to))) { got.add(aimKey(to)); out.push({ ...to, tier: 99 }); } // 段は問わない (持ち越した ☑ = 打つ前の段のまま。完成形の段で引くと低い段の外れになった)
  return out;
}
/**
 * 完成の案内 (holdsAll) で比べる狙い = 完成形の見本の形: フラックスで変わる狙いは変えた後の狙いに替える (S-31k ③)。
 * フラックスを置いていない木は完成形の狙いのまま
 */
export function judgeGoals(data: PatchData, doc: TreeDoc): Aim[] {
  const goals = doc.memoAims ?? [];
  const pairs = goalFluxPairs(data, doc);
  return pairs.length ? goals.map((g) => pairs.find((x) => x.from === g)?.to ?? g) : goals;
}


