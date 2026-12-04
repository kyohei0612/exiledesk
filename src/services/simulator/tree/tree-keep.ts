/**
 * tree-keep.ts — 消える手の「残したい MOD」(S-27d。10-31 朝オーナー決め 7「よーは挙動はMODが消えてしまうような奴は全員そうよな」)。
 * 消去 (Hand.keep、S-27) と同じ見方を、カオス・パーフェクトエッセンス・満杯の側の骨にも: 残したい MOD が消えた = 狙いが消えた、☑ の無い MOD は消えても外れ。
 * keep の無い手 (前に保存した手・候補が 1 つ以下で聞かなかった手) は既定 = 持っている狙い (☑ の印) 全部 = 今までの数え。
 * 狙いが消えた人に付ける狙い (☑・エッセンスの MOD) が付いたら、狙いが消えた箱を別にして (鍵 `g:`)「狙いが消えた・狙いが付いた」、付いた狙いは ☑ の印に数える
 */
import { ANY_ELE_FAMILIES, aimHits, omensFor, parseKey, planSpec, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { stepOutcomes } from "../sim-engine";
import { aimHeldOn } from "./tree-aim";
import { effectOf, engineOmens } from "./tree-hands";
import { eleClaimOf, isMissMod, missAims } from "./tree-miss";
import { sameAimMod } from "./tree-hand-core";
import { looseTierOf } from "./tree-frac-dual";
import { eleMark, isEleMark, markOf } from "./tree-ele-mark";
import { fractureMarks, type Aim, type Hand, type TreeDoc } from "./tree-model";
import { handWhittleSide, isWhittleHand, joinKeys, rankVariants, type WhittleGoal } from "./tree-whittle";
import { goalFluxPairs, judgeGoals } from "./tree-goal-flux";

/**
 * (S-27d、オーナー 12-02 夜「光お告げ ON の時は残す MOD の決まり自体が当てはまらない」) 冒涜 MOD だけを消す消去 (光のお告げの消去) か。
 * お告げの名前は持たず、エンジンのお告げの決まり (planSpec の mods.pick = 冒涜だけ、E-68) で見る。お告げの効かない品では false
 */
export function isLightAnnul(data: PatchData, h: Pick<Hand, "currency" | "omens"> | null | undefined, item: StageItem | null | undefined): boolean {
  if (!h || !item || !h.omens.length || effectOf(h.currency) !== "remove") return false;
  return planSpec(data, item, h.currency, engineOmens({ omens: omensFor(h.currency, [...h.omens], item) }))?.mods.pick === "desecrated";
}
/** 残したい MOD を決めた手か。消去も同じ (11-04、[] = 全部消えてよい = 残したい MOD 無し。前は消去だけ tree-outcome の isKeepAnnul で別に数えた) */
export const isKeepHand = (h: Hand | null | undefined): h is Hand & { keep: Aim[] } => !!h?.keep;
/** 残したい MOD の段は完成形の段 (消去の hand D13 と同じ。✦ の印の 2 つ持ちは 2 つのうち下の段、start E14) */
export const goalTierOf = (data: PatchData, doc: TreeDoc, keep: readonly Aim[]): Aim[] => keep.map((a) => { const g = (doc.memoAims ?? []).find((x) => sameAimMod(data, x, a)); return g ? { ...a, tier: looseTierOf(g) } : a; });
/** 消える手の残したい MOD (段は完成形の段)。残したい MOD を決めていない手は null (既定 = 持っている狙い) */
export const keptAimsOf = (data: PatchData, doc: TreeDoc, h: Hand | null | undefined): Aim[] | null => (isKeepHand(h) ? goalTierOf(data, doc, h.keep) : null);
/** 打つ前の ☑ の代わりに使う印 (残したい MOD + ✦ の印)。決めていない手は aimed のまま */
export function keptAimedOf(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, aimed: ReadonlySet<string> | null | undefined): ReadonlySet<string> | null | undefined {
  const k = keptAimsOf(data, doc, h);
  return k ? new Set([...k, ...fractureMarks(doc)].map((a) => markOf(doc, a))) : aimed;
}

/** 打つ前の品 before で「いずれか」の n 番が取った MOD (番号は完成形の「いずれか」の並び = 手の窓の eleAimOf と同じ結び eleClaimOf、スイッチ eleBind) */
export function eleClaimedOf(data: PatchData, doc: TreeDoc, before: StageItem): ReadonlyMap<number, StageMod> {
  const any = (doc.memoAims ?? []).filter((a) => a.anyEle);
  if (!any.length) return new Map();
  return new Map([...eleClaimOf(before, missAims(data, any))].map(([m, t]) => [t.anyEle!, m] as const));
}
/**
 * ☑ の印の組のうち「いずれか」の印 (ele:<番号>、使い回しの番号の札 S-10h ⑧ も)。「いずれか」はどの元素耐性で付いても同じ札なので、消えた・付いたを元素 (modId) で比べない
 * (S-10h2、根 2)。単体で選んだ火・冷気・雷はほかの MOD と同じ本物の modId の印なので入らない (S-10h2 ⑧)
 */
export function eleKeptIds(_doc: TreeDoc, _before: StageItem, kept: ReadonlySet<string> | null | undefined): Set<string> {
  return new Set([...(kept ?? [])].filter(isEleMark));
}
/**
 * 増えた ✦ が狙いか (nextKeyOf の `f:` の a / j)。「いずれか」の木は打った後の品でその本が取った元素耐性なら、その本の札が ☑ にある時だけ狙い。
 * 取られなかった元素耐性は借りた元素と同じ modId でも外れ (S-10h2 ①、根 2。前は ✦ の「いずれか」で火が固まると狙い側、冷気なら外れ側だった)
 */
export function starAimOf(data: PatchData, doc: TreeDoc, kept: ReadonlySet<string> | null | undefined, after: StageItem): ((m: StageMod) => boolean) | undefined {
  const goals = doc.memoAims ?? [];
  if (!goals.some((a) => a.anyEle)) return undefined;
  // 「いずれか」が取った元素耐性はその本の印 (ele:<番号>) で、取られていない MOD は本物の modId の印で引く (S-10h2 ⑧)
  // 結びは ✦ が増えた時 (呼ばれた時) だけ作る。結果 1 つごとに作っていて大きな木の開きの 7% だった (sim-tree-speed 11-29)。取った物が無ければ modId の印 = 前の undefined と同じ答え
  const marked = (id: string): boolean => !!kept?.has(id);
  let claimed: ReadonlyMap<number, StageMod> | null = null;
  return (m) => {
    claimed ??= eleClaimedOf(data, doc, after);
    for (const [n, x] of claimed) if (x === m) return marked(eleMark(n));
    return marked(m.modId);
  };
}
/**
 * 残したい MOD を決めた手 (S-27・S-27d) の「いずれか」の札を、打つ前の品でその番号が取った MOD の元素の普通の札にする (S-10h2 ⑤)。
 * 「いずれか」のまま数えると、☑ した方が消えても残った別の元素耐性が当たりを取り直して「外れが消えた」になった
 * (11-22 オーナー「１MODしかえらんでないのにどっちも残る判定になる」)。取った MOD が無い札はそのまま。品に付いた「いずれか」の札は数えから外す (tree-outcome の countedAims)
 */
export function pinEleKeep(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem): Hand | null | undefined {
  if (!isKeepHand(h) || !h.keep.some((a) => a.anyEle)) return h;
  const got = eleClaimedOf(data, doc, before);
  return { ...h, keep: h.keep.map((a) => { const m = a.anyEle ? got.get(a.anyEle) : undefined; if (!m) return a; const { anyEle: _n, eleTiers: _t, eleSkip: _s, ...r } = a; return { ...r, modId: m.modId }; }) };
}
/**
 * 狙いが消えた箱の鍵 (tree-outcome の lostKeyOf) の「いずれか」の分: 残したい MOD に「いずれか」を 2 本以上 ☑ した手は、消えた本の番号で `ele1`・`ele2`・`ele12` に分ける
 * (2 本は別の MOD 2 つとしていつもの決まり = 消えた MOD ごとに箱、S-10h2 ⑦。11-22 オーナー「いずれか扱いを2セット別と考えるなら今のいつものルールに①②と分けるだけで
 * ツリー自体は他のMODと一緒にした方が混乱は少ない」)。1 本だけ ☑ の手は `ele` / `eleR` (下)、決めていない手は undefined (元素耐性の数の 1 つの鍵 `ele`)。スイッチ eleNoMark (⑥ と一緒に出す)
 */
export function eleLostKey(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, after: StageItem): string | undefined {
  const ns = isKeepHand(h) ? h.keep.flatMap((a) => (a.anyEle ? [a.anyEle] : [])) : [];
  if (!ns.length) return undefined;
  // 取った元素の札 (pinEleKeep) が打った後の品に無い本 = 消えた本 (段は残したい MOD の段、当て方はエンジンの aimHeldOn)。新しい元素耐性へ入れ替わった本 (eleMovedOf) は消えていない
  const pinned = (pinEleKeep(data, doc, h, before) as Hand & { keep: Aim[] }).keep, keep = (h as Hand & { keep: Aim[] }).keep;
  const moved = eleMovedOf(data, doc, h, before, after);
  const gone = ns.filter((n) => { const i = keep.findIndex((a) => a.anyEle === n), p = pinned[i]; return !!p && !p.anyEle && !moved.has(n) && !aimHeldOn(data, after, p); }).sort();
  // 1 本だけ ☑: 消えたら `ele`、打つ前から付いていた ☑ の無い元素耐性がその番号を取り直す品は `eleR` (中身の比べでは ① が付いている、案 A)。数の増減では見ない (数が同じで消えた人に鍵が付かず混ざった、案 B)
  if (ns.length < 2) return gone.length ? (eleClaimedOf(data, doc, after).has(gone[0]!) ? "eleR" : "ele") : "";
  const re = gone.filter((n) => eleClaimedOf(data, doc, after).has(n)); // 2 本以上も同じ: 取り直した本の番号を R の後ろに (ele1R1)
  return gone.length ? `ele${gone.join("")}${re.length ? `R${re.join("")}` : ""}` : ""; // "" = 番号の分けをする手で、☑ の本は消えていない (☑ の無い元素耐性が減っても ele の鍵にしない)
}
/**
 * 残したい「いずれか」の本のうち、打つ前に取った元素耐性がこの手で消え、同じ手で新しく付いた元素耐性 (打つ前の品に無かった元素) が段を満たした本の番号 (S-10h2 ⑤ の入れ替わり)。
 * その本は新しい元素耐性に結び直す = 消えていない (11-29 オーナー決めの案 B「入れ替わりは手の下に枝を 1 本出して戻す」)。打つ前から付いていた ☑ の無い元素耐性へは結び直さない
 */
export function eleMovedOf(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, after: StageItem): ReadonlySet<number> {
  const out = new Set<number>();
  if (!isKeepHand(h) || !h.keep.some((a) => a.anyEle)) return out;
  const pinned = (pinEleKeep(data, doc, h, before) as Hand & { keep: Aim[] }).keep;
  const all = (it: StageItem): StageMod[] => [...it.prefixes, ...it.suffixes].filter((m) => !m.desecrated && !m.crafted && ANY_ELE_FAMILIES.includes(m.family));
  // 元素を決めた狙い (完成形の火・冷気・雷、S-10h2 ⑧) の元素耐性へは結び直さない (それはその狙いの当たり = 「狙いが消えた・狙いが付いた」のまま)
  const had = new Set(all(before).map((m) => m.family)), named = (doc.memoAims ?? []).filter((g) => !g.anyEle), used = new Set<StageMod>();
  const fresh = all(after).filter((m) => !had.has(m.family));
  if (!fresh.length) return out;
  h.keep.forEach((a, i) => {
    const p = pinned[i];
    if (!a.anyEle || !p || p.anyEle || aimHeldOn(data, after, p)) return;
    // 段を満たすかはエンジンの当て方 (aimHeldOn)。品に同じ元素の MOD は 1 つなので、その元素の札で品を見る
    const m = fresh.find((x) => { const t = { ...p, modId: x.modId }; return !used.has(x) && !named.some((g) => sameAimMod(data, g, t)) && aimHeldOn(data, after, t); });
    if (m) { used.add(m); out.add(a.anyEle); }
  });
  return out;
}
/** 入れ替わった本 (eleMovedOf) を残したい MOD から外した手 (消えても付いても数えない = 消えていない)。入れ替わりが無ければ hp のまま */
export function unpinMoved(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, hp: Hand | null | undefined, before: StageItem, after: StageItem): Hand | null | undefined {
  const moved = eleMovedOf(data, doc, h, before, after);
  if (!moved.size || !isKeepHand(h) || !isKeepHand(hp)) return hp;
  return { ...hp, keep: hp.keep.filter((_, i) => !moved.has(h.keep[i]?.anyEle ?? 0)) };
}

/** goneOf の覚え (1 手ごとに人の数だけ呼ぶ。手と MOD の組が同じなら同じ) */
const GONE = new WeakMap<PatchData, Map<string, ReadonlySet<string> | null>>();
/**
 * 手 (お告げ込み) でこのアイテムから消えうる MOD の modId (S-27b の候補・S-27e)。打てなければ null。
 * 削減は一番低い MOD レベルの MOD が消えるので、外れの MOD レベルをその外れが付いた手の池で出うる出方ごとに差し替えて見る (wanted = 欲しい MOD、tree-whittle の rankVariants)。
 * 差し替えた外れが消えたら元の外れが消えうる (11-07 オーナー「残したいMODの設定は2個以上候補ある時かな削減先が」)
 */
export function goneOf(data: PatchData, item: StageItem, currency: string, omens: readonly string[], wanted: readonly Aim[] = [], goal?: WhittleGoal): ReadonlySet<string> | null {
  let m = GONE.get(data);
  if (!m) GONE.set(data, (m = new Map()));
  // 削減の手か・消える側は木のほかの所と同じ見方 (isWhittleHand・handWhittleSide = エンジンに渡すお告げで見る)
  const whittle = isWhittleHand({ omens }) && wanted.length > 0;
  // 冒涜の印 d も鍵に (光のお告げの消去は冒涜の MOD だけを消すので、同じ MOD・段でもどれが冒涜かで答えが違う。前は鍵に無く、
  // 混沌耐性が冒涜だった品の答えを雷耐性が冒涜の品に使い、残る混沌耐性の ☑ が外れになって止まった = r/s0hIXAlm の 13 段目、hand D4)
  const key = [currency, ...omens, item.rarity, ...[...item.prefixes, ...item.suffixes].map((x) => `${x.modId}.${x.tierIndex}${x.fractured ? "f" : ""}${x.unrevealed ? "u" : ""}${x.desecrated ? "d" : ""}`), ...(whittle ? wanted.map((a) => `w:${a.modId}.${a.tier}`) : []), ...(whittle && goal ? ["g:" + goal.targets.map((t) => JSON.stringify(t)).join(",")] : []), ...(whittle && goal?.stones ? ["st:" + goal.stones.targets.map((t) => JSON.stringify(t)).join(",")] : [])].join("|");
  if (m.has(key)) return m.get(key)!;
  const mods = [...item.prefixes, ...item.suffixes], ids = new Set(mods.map((x) => x.modId)), miss = missAims(data, wanted);
  // 外れか = 外れの式 (tree-miss の isMissMod、当たり方はエンジンの aimHits の sameText)
  const junkOn = (side: string): string[] => mods.filter((x) => x.side === side && !x.fractured && isMissMod(x, miss, item)).map((x) => x.modId);
  // お告げは品を渡して効かない状態の物を落とす (omensFor の第 3 引数)
  const outs = (whittle ? rankVariants(data, item, wanted, undefined, undefined, handWhittleSide({ omens }), undefined, goal).map((v) => v.item) : [item]).flatMap((it) => stepOutcomes(data, it, currency, engineOmens({ omens: omensFor(currency, [...omens], it) }))?.filter((o) => !o.void) ?? []);
  const out = outs.length ? new Set(outs.flatMap((o) => o.removed.flatMap((x) => (ids.has(x.modId) ? [x.modId] : junkOn(x.side))))) : null;
  if (m.size > 20000) m.clear();
  m.set(key, out);
  return out;
}

/**
 * パーフェクトエッセンス (付く MOD が決まっている入れ替え) の手か (S-29 のエッセンスの枝、11-07 オーナー「エッセンスは入れ替わりの挙動だけど、MODは固定だからハズレMODって出さんよね」
 * 「枝の出し方はエッセンスは特別仕様やな」)。カオス・骨は付く MOD が決まっていないので今のまま (☑ しなかった候補は外れ、S-27e)
 */
// 鍵の読みはエンジンの parseKey (パーフェクトの段・ブリーチでない)。手の窓 (use-hand-keep) も同じ物を呼ぶ
export const isSwapEssenceKey = (key: string | null | undefined): boolean => { const k = key ? parseKey(key) : null; return k?.type === "essence" && k.tier === "perfect" && !k.breach; };
export const isSwapEssence = (h: Hand | null | undefined): boolean => !!h && isSwapEssenceKey(h.currency);
const SWAP = "e:";
/**
 * ☑ が 1 つも無いパーフェクトエッセンス (全部消えてよい) の枝の鍵 `e:<消えた狙いの modId>` (外れが消えたら `e:j`)。消えた MOD ごとに 1 箱 (S-29)。
 * 狙いかは完成形の狙いで見る (見本ごとの印で見ると手を置く時と回す時で鍵がずれる)。☑ のある手は今までどおり ☑ の MOD が消えたかで分ける (鍵は付けない)
 */
export function swapKeyOf(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, after: StageItem): string | undefined {
  if (!isSwapEssence(h) || !h?.keep || h.keep.length) return undefined;
  const left = new Set([...after.prefixes, ...after.suffixes].map((m) => m.modId));
  const gone = [...before.prefixes, ...before.suffixes].filter((m) => !m.fractured && !left.has(m.modId));
  if (!gone.length) return undefined;
  // 「いずれか」は打つ前の品でその本が取った元素耐性だけ狙い (鍵は取った本の札の modId)。取られなかった元素耐性は借りた元素と同じでも外れ (S-10h2 ①、根 2)
  const goals = doc.memoAims ?? [], claimed = eleClaimedOf(data, doc, before), byMod = new Map([...claimed].map(([n, m]) => [m, goals.find((a) => a.anyEle === n)?.modId] as const));
  const aim = new Set(goals.filter((a) => !claimed.size || !a.anyEle).map((a) => a.modId));
  // 未発現の MOD は外れと枠が違うので別の鍵 "u" (S-27d (ア))
  return `${SWAP}${[...new Set(gone.map((m) => (m.unrevealed ? "u" : byMod.get(m) ?? (aim.has(m.modId) ? m.modId : "j"))))].sort().join(",")}`;
}
/**
 * ☑ のある (既定も) 入れ替える手 (パーフェクトエッセンス・カオス) の当たりで、未発現の MOD が入れ替わって消えた人の鍵 `e:u` (無ければ undefined)。
 * 前は当たりの箱が 1 つで、外れが消えた人と未発現が消えた人が同じ箱に入り、下の手が見本の形にしか合わずにもう 1 つの形の人が止まった
 * (S-27d (ア)「結果が 2 通り以上なら枠に分ける」、11-11 デイリーの提出 ごめんね 100 人中 41 人)
 */
export function veilSwapKeyOf(before: StageItem, after: StageItem): string | undefined {
  const left = new Set([...after.prefixes, ...after.suffixes].filter((m) => m.unrevealed).map((m) => `${m.side}|${m.modId}`));
  return [...before.prefixes, ...before.suffixes].some((m) => m.unrevealed && !m.fractured && !left.has(`${m.side}|${m.modId}`)) ? `${SWAP}u` : undefined;
}
/** 箱の鍵が入れ替わって消えた MOD の鍵 `e:` を持つか */
export const hasSwapKey = (key: string | undefined): boolean => swapGoneOf(key).length > 0;
/** 箱の鍵からエッセンスに入れ替わって消えた MOD (modId、外れは "j"。無ければ []) */
export const swapGoneOf = (key: string | undefined): string[] => key?.split(";").find((s) => s.startsWith(SWAP))?.slice(SWAP.length).split(",").filter(Boolean) ?? [];

const GOT = "g:";
/** 狙いが消えた人に付いた狙い (own = この手の当たりの札。打つ前に無く、打った後にある物) の鍵 `g:modId,…`。付いていなければ undefined */
export function gotKeyOf(data: PatchData, before: StageItem, after: StageItem, own: readonly Aim[]): string | undefined {
  const got = own.filter((a) => !aimHeldOn(data, before, a, { sameText: true }) && aimHeldOn(data, after, a, { sameText: true })).map((a) => a.modId);
  return got.length ? `${GOT}${[...new Set(got)].sort().join(",")}` : undefined;
}
/** 狙いが消えた結果に付いた狙いの鍵を足す (狙いが消えた以外はそのまま) */
export function withGot<T extends { out: string; junkKey?: string }>(data: PatchData, oc: T, before: StageItem, after: StageItem, own: readonly Aim[]): T {
  if (oc.out !== "lost") return oc;
  const g = gotKeyOf(data, before, after, own);
  return g ? { ...oc, junkKey: joinKeys(oc.junkKey, g) } : oc;
}
/** 箱の鍵から付いた狙いの modId (無ければ []) */
export const gotOf = (key: string | undefined): string[] => key?.split(";").find((s) => s.startsWith(GOT))?.slice(GOT.length).split(",").filter(Boolean) ?? [];

/**
 * (hand D14) 残したい MOD に同じ MOD を何個残すか (modId → 個数)。2 つ目以降の札は nth (2・3…) を持つ。nth の無い重なりは ①② を分けられなかった前の保存なので 1 つと読む。
 * 2 個以上の MOD だけ入れる (1 個は今までの「付いているか」の見方のまま)
 */
export function dualNeedOf(h: Hand | null | undefined): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  if (!isKeepHand(h)) return out;
  for (const a of h.keep) if (a.nth && a.nth >= 2) out.set(a.modId, Math.max(out.get(a.modId) ?? 1, a.nth));
  return out;
}
/** 品に付いている MOD の数 (modId ごと、未発現は数えない)。free = ✦ を数えない (残したい MOD の候補は消えうる MOD だけ = keepChoicesOf と同じ数え) */
const countsOf = (it: StageItem, free = false): Map<string, number> => { const n = new Map<string, number>(); for (const m of [...it.prefixes, ...it.suffixes]) if (!m.unrevealed && !(free && m.fractured)) n.set(m.modId, (n.get(m.modId) ?? 0) + 1); return n; };
/**
 * (hand D14) ☑ した数より減った同じ MOD (modId)。打つ前に ☑ の数だけ付いていて、打った後に減った物 (全部消えた物は今までの見方で消えた = ここに入れない)。
 * ①② は見分けの印だけなので、どちらが消えても同じ (オーナー 11-27「被ってるからまとまるイメージ」)。
 * 数えるのは ✦ でない物だけ (①② の番号も ✦ を数えない、keepChoicesOf)。✦ と同じ MOD を残したい MOD にした品 (例 ✦ 火耐性 + フラックスの火耐性) は、
 * ☑ が 1 つでも ✦ の分が残って「付いているか」の見方では消えたと分からないので、ここで数える (要望 48de5172、11-27)
 */
export function dualGoneOf(h: Hand | null | undefined, before: StageItem, after: StageItem): string[] {
  const need = new Map(dualNeedOf(h)), b = countsOf(before, true), bAll = countsOf(before);
  // ✦ の分 = 全部の数 − ✦ でない数
  if (isKeepHand(h)) for (const { modId: id } of h.keep) if ((bAll.get(id) ?? 0) > (b.get(id) ?? 0)) need.set(id, need.get(id) ?? 1);
  if (!need.size) return [];
  const a = countsOf(after, true), all = countsOf(after);
  return [...need].filter(([id, n]) => (b.get(id) ?? 0) >= n && (a.get(id) ?? 0) < n && (all.get(id) ?? 0) > 0).map(([id]) => id).sort();
}
/**
 * (hand D14) 残したい MOD を聞かなかった手 (keep の無い手 = 候補 1 つ・前の版の木) の ①② の数え: 完成形 (フラックスで変えた形、judgeGoals) に同じ MOD が 2 つ以上ある時、
 * その数を要る数として、打つ前より要る数の中で減ったら狙いが消えた (✦ も完成形の 1 つに数える)。全部消えた物は今までの見方で消えた = 入れない。
 * 同じ MOD かは段を見ない (エンジンの aimHits、同じ文の別 modId も同じ)。オーナー 11-28「1.2とかで分けんとな…ただしMODの扱いは一緒なんよね」
 */
export function goalDupGoneOf(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, after: StageItem): string[] {
  if (isKeepHand(h)) return [];
  const out: string[] = [];
  const countOn = (it: StageItem, g: Aim): number => [...it.prefixes, ...it.suffixes].filter((m) => !m.unrevealed && aimHits(m, { modId: g.modId, minTierIndex: 0 }, { data, sameText: true })).length;
  for (const { g, need } of dupGroupsOf(data, doc)) {
    const b = Math.min(countOn(before, g), need), a = countOn(after, g);
    if (a > 0 && Math.min(a, need) < b) out.push(g.modId);
  }
  return out.sort();
}
/**
 * 完成形 (judgeGoals) で同じ MOD が 2 つ以上ある組 (先頭の札と要る数)。完成形の狙いとフラックスの組だけで決まるので、同じ配列の間は 1 回だけ作る
 * (結果 1 つごとに狙いどうしを総当たりで比べ直していて、大きな木の開きの 14% だった。sim-tree-speed 11-29)
 */
const DUP_GROUPS = new WeakMap<readonly Aim[], { data: PatchData; pairs: readonly unknown[]; groups: ReadonlyArray<{ g: Aim; need: number }> }>();
const NO_AIMS: readonly Aim[] = [];
function dupGroupsOf(data: PatchData, doc: TreeDoc): ReadonlyArray<{ g: Aim; need: number }> {
  const base = doc.memoAims ?? NO_AIMS, pairs = goalFluxPairs(data, doc), had = DUP_GROUPS.get(base);
  if (had && had.data === data && (had.pairs === pairs || (!had.pairs.length && !pairs.length))) return had.groups;
  const goals = judgeGoals(data, doc).filter((g) => !g.anyEle), seen: Aim[] = [], groups: Array<{ g: Aim; need: number }> = [];
  for (const g of goals) {
    if (seen.some((x) => sameAimMod(data, x, g))) continue;
    seen.push(g);
    const need = goals.filter((x) => sameAimMod(data, x, g)).length;
    if (need >= 2) groups.push({ g, need });
  }
  DUP_GROUPS.set(base, { data, pairs, groups });
  return groups;
}
/** (hand D14) ①② の数えで減った同じ MOD = 残したい MOD の数え (dualGoneOf) + 聞かなかった手の完成形の数え (goalDupGoneOf) */
export const dupGoneOf = (data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, after: StageItem): string[] =>
  [...new Set([...dualGoneOf(h, before, after), ...goalDupGoneOf(data, doc, h, before, after)])].sort();
