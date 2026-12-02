/**
 * tree-row-tags.ts — ツリーの箱のカードの MOD の行 (オーナー 10-22。元は乗せた時のカード TreeHoverCard 用、11-02 に消した):
 * このツリーの狙い (当たりの札) に当たらない MOD は行の名前ごと「外れ MOD」(赤、MOD の文は乗せた時の説明。オーナー「もはや MOD の名前を外れ MOD でおk」)。
 * × の印 (前の試し打ちで付けた物) の行は「× 要らない」が先、フラクチャーは付けない。
 * box = その見本の箱。同じ側の「どれか」の当たりの箱 (anyOf) なら、一覧に当たる MOD の行を「A か B」で出す (10-26 オーナー「アイテム枠の中には狙いモッド2種を１MODの中においてどっちかみたいな話でいいんじゃない前みたく」)
 */
import { craftedKindOf, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { essenceTierVerdict } from "../../../services/craft-stage/apply-essence";
import { aimHeldOn, isAimMod } from "../../../services/simulator/tree/tree-aim";
import { aimedList, aimedMiss, eleClaimOf, isMissMod, missAims } from "../../../services/simulator/tree/tree-miss";
import { goneOf } from "../../../services/simulator/tree/tree-keep"; import { goalCut } from "../../../services/simulator/tree/tree-whittle";
import { goalFluxAims } from "../../../services/simulator/tree/tree-goal-flux";
import { aimKey, type Aim, type Hand, type OutKind, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { heldSets } from "../../../services/simulator/tree/tree-shape";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { aimedOfCard, sampleAimed } from "../../../services/simulator/tree/tree-judge"; import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape"; import { revealKeepOn } from "../../../services/simulator/tree/tree-whittle";
import { goalStones, midAims, placedAims, singleEleAims, stoneHeld, stonesOn } from "../../../services/simulator/tree/tree-veil";
/** 外れの側の箱 (道で付いた狙いだけを狙いに数える) */
const MISS_OUTS: readonly OutKind[] = ["junk", "lost", "junkGone", "any"];
import { effectOf, isRuneHand } from "../../../services/simulator/tree/tree-hands";
import { useTree } from "./use-tree"; import { flag } from "../../../web/release-flags";
import { hasFamily, sharesFamily } from "../../../services/mods/mod-rules";
/** 品の MOD m がその系統を持つか (系統の比べは mod-rules = E-11、2 つの系統の MOD も) */
const famOn = (d: PatchData, m: StageMod, f: string): boolean => { const md = d.mods.get(m.modId); return !!md && hasFamily(md, f); };
import { markOf } from "../../../services/simulator/tree/tree-ele-mark";
import { eleAnyText, eleShown, eleDailyOn, eleDailyText, eleIdsOf, isEleMod } from "../../../services/simulator/tree/tree-ele-any";
import { aimOpts, aimsOf, targetsOf } from "../../../services/simulator/tree/tree-sample";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { modText, tr } from "../../../i18n/lang";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { clashEssOf } from "../../../services/simulator/tree/tree-ess-clash";
import { chosenFamilies, chosenFamilyOf, familyMarkOn } from "../../../services/simulator/tree/tree-family-mark";
import { anyEleNameOf, familyKeepIds, goneNameOf, isFamilyMiss, isNamedMod, modKindOf } from "../../../services/simulator/tree/tree-mod-kind"; // MOD はネームド / 外れの 2 種類 (S-33n)

/**
 * スマホの道の画面だけの札 (S-94h。オーナー 11-01「これだとエッセンス系は全部名前ありでいいよ ただ狙いMOD以外のエッセンスは赤文字でハズレMODと同じ色でいいな ブリーチとかは必須モッドじゃないけど道で必要だからそのまま出していい気がするけどまぁこの最短ルート設定時は特別って事で」)。
 * エッセンス・合金で付いた行は「外れ MOD」にまとめず MOD の名前で出す: 完成形の狙いはふつうの色、ほかは外れ MOD と同じ赤 (ブリーチも赤。前のブリーチ・途中で消える MOD の特例は 11-07 に撤回 = S-31・S-30)。それ以外の札はそのまま
 */
export function routeRowTags(d: PatchData, doc: TreeDoc, it: StageItem, tags: Map<string, RowTag>): Map<string, RowTag> {
  const out = new Map(tags), goalMiss = aimedMiss(d, doc), mid = new Set(midAims(d, doc).map((a) => a.modId));
  for (const m of [...it.prefixes, ...it.suffixes]) {
    // 完成形に無いエッセンスの MOD は札が無い (S-33c) ので、ここでは外れと同じ赤の名前に拾う
    const tag = out.get(m.modId) ?? (mid.has(m.modId) ? missTag(d, doc, m, modText(m), { evenChosen: true }) ?? undefined : undefined);
    if (!tag?.replace || tag.tone !== "bad" || m.fractured || !(m.crafted || craftedKindOf(d, m))) continue;
    if (!isMissMod(m, goalMiss, it)) out.delete(m.modId);
    else out.set(m.modId, { ...tag, text: modText(m), noTier: undefined }); // MOD の名前で出す行は段も出す (S-82b は外れ MOD の名前の行だけ)
  }
  return out;
}
/**
 * 外れ MOD の札 (札を作るのはここだけ。箱のカード・手の窓・スマホの道の画面が全部これ、G-1 V-1)。木の手で付けた完成形に無いエッセンスの MOD は
 * 判定では外れでも札を付けず、MOD の文のまま (null。S-33c・S-82、11-07 オーナー「エッセンスはとりあいずハズレＭＯＤとして表示はしないでおこうか。
 * つけたエッセンスはそのままカードに表示させよう。」。前は「外れ MOD (エッセンス)」)。evenChosen = それでも札にする (固定された外れ・道の画面の赤い名前)。
 * cut = 付いた後に残したい MOD を選ぶ手を通ったエッセンスの MOD の札の鍵 aimKey (札にする、cutEssenceOf。midAims は木を回す外では毎回作り直すので物でなく鍵で比べる)
 */
/** (S-27h) スイッチ goneTag (読むのはここ 1 か所) */
export const goneOn = (): boolean => flag("goneTag");
/** 「消えてもいい」の小札 (名前は替えない)。手の窓 (tree-gone-tags) も同じ物 (S-27h、スイッチ goneTag) */
// (S-33e3 ④、スイッチ simFamily) 名前の行は外れの色 (オレンジ) にし、「消えてもいい」は名前の後ろの小さい印 (after) に (名前は替えない)
export const goneTag = (mt: string, why?: string): RowTag => {
  const title = why ?? tr(`この手で消えてもいい MOD: ${mt}`, `May be removed by this craft: ${mt}`);
  return familyMarkOn() ? { text: mt, tone: "bad", replace: true, title, after: { text: tr("消えてもいい", "May go"), rgb: "252,211,77", title } } : { text: tr("消えてもいい", "May go"), tone: "warn", title };
};
/**
 * (S-27h・S-33n ④) 消えてもいい MOD の行: 名前を出すか (名前の組 / 同じ系統 / 乱数の外れ) は tree-mod-kind の goneNameOf 1 か所。名前なら goneTag、乱数の外れは null (呼ぶ側の「外れ MOD」)。
 * 手の窓 (tree-gone-tags)・全部消えてよい消去の箱 (下の chainBox)・☑ を外した手の次の箱 (tree-gone-named) が同じこれ。title = 名前の組の時の説明 (同じ系統は familyWhy)
 */
export function goneRowOf(d: PatchData, doc: TreeDoc, m: StageMod, it: StageItem, title?: string, at?: string): RowTag | null {
  const k = goneNameOf(d, doc, m, it, at);
  return k ? goneTag(namedText(d, doc, m, it), k === "family" ? familyWhy(d, doc, m, it, at) : title) : null;
}
/**
 * 名前を出す MOD の文 (ネームドの行・「消えてもいい」・「同じ系統」の札と説明、手の窓の選べる行)。「いずれか」の元素耐性 (取った当たり・系統の余分) は
 * 「いずれかの元素耐性 (幅)」(取った本は番号つき) で、具体の元素と値は出さない (S-10h2 ④、オーナー 12-02「他のネームドと同じ扱いで表示。仮MODは置かない」。tree-mod-kind の anyEleNameOf)。
 * ほかは MOD の文 (デイリーの「いずれか」の木は元素の語を替える、D-06e ⑤)
 */
export function namedText(d: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem | null): string {
  const e = anyEleNameOf(d, doc, m, it);
  if (!e) return eleDailyText(d, doc, m.modId, modText(m));
  return e.claimed ? useTree().aimShort(eleShown(e.aim)) : eleAnyText(useTree().aimShort({ modId: e.aim.modId, tier: e.aim.tier }));
}
/**
 * (スイッチ seedMiss、S-82c) ツリーは見本の品の乱数の MOD を見ない (11-28 オーナー「そもそも乱数でみないからそこはMOD名が出る余地が無いのでは」):
 * 外れ MOD の札の説明は「狙い MOD 以外の MOD」(なぜ外れかの一言 why だけ) で、見本の乱数の MOD の文を出さない (オーナー「オススメ分は狙いMOD以外のMOD」)。切ると前の「<訳>: <MOD の文>」
 */
export const seedMissOn = (): boolean => flag("seedMiss");
export const missWhy = (ja: string, en: string, mt: string, why?: [string, string]): string =>
  seedMissOn() ? tr(`狙い MOD 以外の MOD${why ? ` (${why[0]})` : ""}`, `Not a target mod${why ? ` (${why[1]})` : ""}`) : tr(`${ja}: ${mt}`, `${en}: ${mt}`);
type MissOpts = { evenChosen?: boolean; cut?: ReadonlySet<string>; it?: StageItem; /** 品の箱 id (エッセンスの同系統はその道だけ、S-33n ②) */ at?: string };
export const missTag = (d: PatchData, doc: TreeDoc, m: StageMod, title: string, opts: MissOpts = {}): RowTag | null => {
  const mid = opts.evenChosen ? undefined : midAims(d, doc).find((a) => a.modId === m.modId);
  // 外れは中身が何でも同じ箱なので段の数は出さない (S-82b。オーナー 11-20「段はいらんね」)
  // エッセンス / 合金の MOD はネームド: 印なし (☑ せずに付いた無限のエッセンスの能力値など) も「外れ MOD」にせず名前のまま外れの色 (S-33n2、⑦ R5)
  if (mid && !opts.cut?.has(aimKey(mid))) return namedMissTag(d, doc, m, title, opts.it);
  // (S-27h、スイッチ goneTag) 残したい MOD を選ぶ手で ☑ されず外れになった完成形に無いエッセンスの MOD は、名前のまま + 「消えてもいい」(オーナー 11-27「狙いMODがハズレMODに代わるの意味わからんし」)
  if (mid && goneOn()) return goneTag(modText(m), title);
  // (S-33、スイッチ revealKeep) 発現した置き石も名前のある狙いと同じ: ☑ されずに外れになっても名前のまま + 「消えてもいい」(オーナー 11-28「ア＋イで」)
  if (!mid && goneOn() && revealKeepOn() && m.desecrated && !m.unrevealed && placedAims(d, doc).some((a) => a.modId === m.modId)) return goneTag(modText(m), title);
  // (S-33e3 ④、スイッチ simFamily) 名前の付いた MOD (人が選んだ狙い・その系統) は「外れ MOD」に替えず名前のまま外れの色 (数えは外れのまま)
  if (isNamedMod(d, doc, m, opts.it, opts.at)) return namedMissTag(d, doc, m, title, opts.it);
  return { text: tr("外れ MOD", "Miss"), tone: "bad", replace: true, title, noTier: true };
};
/** (S-33e3 ④) 外れに数える名前の付いた MOD の行 = MOD の文と段のまま外れの色 (S-33n2) */
export const namedMissTag = (d: PatchData, doc: TreeDoc, m: StageMod, title: string, it?: StageItem): RowTag => ({ text: namedText(d, doc, m, it), tone: "bad", replace: true, title });
/** 行に外れ MOD の札を置く (完成形に無いエッセンスの MOD は置かない = 文のまま) */
export const putMiss = (d: PatchData, out: Map<string, RowTag>, doc: TreeDoc, m: StageMod, title: string, opts: MissOpts = {}): void => { const t = missTag(d, doc, m, title, opts); if (t) out.set(m.modId, t); };
/**
 * (S-10h3 ②) デイリーの「いずれか」のお題の木で、文のまま出す行 (✦ の当たり・☑ の無いまま段を満たす行) が一般の火・冷気・雷耐性なら、
 * 元素と値を出さず完成形と同じ「いずれかの元素耐性 (段の幅)」の札に。段は満たす完成形の元素耐性の狙いのうち一番厳しい物 (無ければ MOD の文の元素の語だけ替える)。それ以外は何もしない
 */
function eleDailyRow(d: PatchData, doc: TreeDoc, m: StageMod, it: StageItem, out: Map<string, RowTag>): void {
  if (!eleDailyOn(doc) || !isEleMod(d, m.modId)) return;
  const meets = (g: Aim): boolean => { const md = d.mods.get(m.modId), id = eleIdsOf(d, g.modId).find((x) => { const a = d.mods.get(x); return !!a && !!md && sharesFamily(a, md); }); return !!id && !isMissMod(m, missAims(d, [{ modId: id, tier: g.tier }]), it); };
  const g = (doc.memoAims ?? []).filter((a) => isEleMod(d, a.modId) && meets(a)).sort((x, y) => x.tier - y.tier)[0];
  const text = g ? useTree().aimShort({ modId: g.modId, tier: g.tier, anyEle: 1 }) : eleAnyText(modText(m));
  out.set(m.modId, { text, tone: "info", replace: true, title: text });
}
/**
 * 箱 boxId の見本に付いている完成形に無いエッセンス / 合金の MOD のうち、名前の印の無い物 = 付いた後に残したい MOD を選ぶ手 (消去・カオス・骨など ☑ のある手) で選ばれなかった物。
 * 文のまま出すのは付いてからその手を通るまでで、☑ しなかった物は以降の箱では「外れ MOD」(合金・ほかの MOD と同じ。S-33c・S-82、11-07 夜オーナー
 * 「エッセンスだろうが消去で全て消えてよい選んでんのになぜかブリーチエッセンスだけはMOD名がでる」)。パーフェクトエッセンスの手は ☑ しなかった MOD も外れにしない (S-29) ので数えない
 */
export function cutEssenceOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem): ReadonlySet<string> {
  const cut = new Set<string>(), on = midAims(d, doc).filter((a) => aimHeldOn(d, it, a, { sameText: true }));
  // 見本に無ければ見ない
  if (!on.length) return cut;
  // 箱の中身の鍵と同じ名前の印 (tree-judge の nextAimed: 付いた時に印、残したい MOD の窓で選ばれなければ外れる) で見る = カードの名前と枠が食い違わない (S-60・S-33c、11-08)。
  // 前は道を辿って「残したい MOD を選ぶ手を通ったか」を別に数えていた。印が引けない箱 (見本の無い箱) は名前のまま
  const am = aimedOfCard(d, doc, boxId, it);
  if (!am) return cut;
  // 外れたのは前の箱で印があった物だけ (S-33n2「消えてもいい」は ☑ を外した物だけ)。狙い無しで付いた印なしのエッセンスの MOD (無限のエッセンスの能力値など) は
  // 外したのではないので名前のまま外れの色 (前は印が無いだけで「消えてもいい」が付いた、12-02 シミュ部長)
  const had = (a: Aim): boolean => { for (let b = doc.boxes[boxId], n = 0; b?.parent && n < 200; b = doc.boxes[b.parent], n++) { const pm = aimedOfCard(d, doc, b.parent, shapeSampleWithNote(d, doc, b.parent).item); if (pm && [...pm].some((id) => sameAimMod(d, a, { modId: id, tier: 99 }))) return true; } return false; };
  for (const a of on) if (![...am].some((id) => sameAimMod(d, a, { modId: id, tier: 99 })) && had(a)) cut.add(aimKey(a));
  return cut;
}
/**
 * 残したい MOD に選べる MOD (modId) = 外れ MOD 以外 = 箱のカードの ☑ の印 + 付けた完成形に無いエッセンスの MOD で、まだ外れになっていない物 (cutEssenceOf の外)。
 * 選ばなければ外れ (S-27b、11-08 オーナー「ハズレMOD以外は狙いMODや残したいMODとして選択できるようにしてあげてくれ。選択されなかったらハズレMODとしてカウントしていいから」。
 * 前は ☑ の印だけで、途中で付けたエッセンスを消去などで残せなかった)。手の窓 (use-hand-keep の picks) と猿の口 (planPick) が呼ぶ
 */
export function keepablesOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem): ReadonlySet<string> {
  return new Set([...keepBaseOf(d, doc, boxId, it), ...keepExtrasOf(d, doc, boxId, it)]);
}
/** (S-33n3 ②) 品のネームドのうち今までの候補 (keepBaseOf) に無い物 (エッセンスの同系統・☑ の無いまま付いた狙い・前の手で ☑ を外した物など)。選べて既定で ☑ (use-hand-keep の defaults) */
function keepExtrasOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem): ReadonlySet<string> {
  const base = keepBaseOf(d, doc, boxId, it);
  return new Set([...familyKeepIds(d, doc, it, boxId)].filter((id) => !base.has(id)));
}
function keepBaseOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem): ReadonlySet<string> {
  const out = new Set<string>(aimedOfCard(d, doc, boxId, it) ?? []), mods = [...it.prefixes, ...it.suffixes];
  const cut = cutEssenceOf(d, doc, boxId, it);
  // (S-33h ②) 冒涜で付いた完成形と同じ MOD の置き石も残したい MOD に選べる (外れ MOD にしない)
  for (const a of stonesOn(d, doc, it)) for (const m of mods) if (m.desecrated && sameAimMod(d, a, { modId: m.modId, tier: 99 })) out.add(m.modId);
  for (const a of midAims(d, doc)) {
    if (cut.has(aimKey(a))) continue;
    for (const m of mods) if (!m.fractured && sameAimMod(d, a, { modId: m.modId, tier: 99 })) out.add(m.modId);
  }
  return out;
}
/**
 * 道で付いていうる狙いの組 (heldSets の鍵 modId|段) → 狙いの札。同じ MOD (エンジンの当て方 sameAimMod、同じ文の別 modId も同じ) は 1 枚で、段は後の組の物
 * (前は modId の一致でまとめた)
 */
function heldOfSets(d: PatchData, sets: readonly string[][]): Aim[] {
  const out: Aim[] = [];
  for (const k of sets.flat()) {
    const [modId = "", tier] = k.split("|"), a = { modId, tier: Number(tier) }, i = out.findIndex((x) => sameAimMod(d, x, a));
    if (i < 0) out.push(a); else out[i] = a;
  }
  return out;
}
/** 全部消えてよい消去の手の箱 (消去の直線の箱。☑ が無い = 消えうる MOD は全部外れ MOD) */
// 窓の出る消去 (消えうる MOD が 2 つ以上 = tree-hand-plan の keepAskOf と同じ数え) で人が ☑ を全部外した時だけ。窓の出ない消去 (候補 1 つ・光のお告げなど) は
// keep が空でも窓でネームドを全部 ☑ したのと同じ (S-27i。オーナー 12-02「この光お告げで消したときになんで全部消えてもいい表記になるのか」)。pid = 手のある箱
function stripHand(d: PatchData, doc: TreeDoc, pid: string): boolean {
  const h = doc.boxes[pid]?.hand;
  return !!h && effectOf(h.currency) === "remove" && !!h.keep && !h.keep.length && keepCandsAt(d, doc, pid).length > 1;
}
/**
 * 手のある箱 pid の残したい MOD の窓の候補 = その手で消えうる MOD (✦ の外。エンジンの goneOf、比べる相手は手の窓 use-hand-keep・tree-hand-plan の keepAskOf と同じ)。
 * 2 つ以上なら窓が出る手、1 つ以下は窓の出ない手 (S-27i)。px = 親の見本 (無ければ箱の見本の形)
 */
export function keepCandsAt(d: PatchData, doc: TreeDoc, pid: string, px?: StageItem | null): StageMod[] {
  const h = doc.boxes[pid]?.hand;
  if (!h) return [];
  const it = px ?? shapeSampleWithNote(d, doc, pid).item, ms = [...it.prefixes, ...it.suffixes].filter((m) => !m.fractured);
  const gone = goneOf(d, it, h.currency, h.omens, aimedList(d, doc, aimedOfCard(d, doc, pid, it) ?? sampleAimed(d, doc, pid, 1)), goalCut(d, doc));
  return gone ? ms.filter((m) => gone.has(m.modId)) : ms;
}
export function treeRowTags(d: PatchData, doc: TreeDoc, unwanted: readonly string[], it: StageItem, box?: { id?: string; out?: OutKind | "start"; anyOf?: Aim[]; hand?: Hand | null } | null, markId?: string): Map<string, RowTag> {
  // ルーンの手の「打った後」の箱は親の箱と同じ見方 (ルーンは接頭・接尾の MOD を変えない。外れの側に数えると、親で狙いのエッセンスの MOD が「外れ MOD」と出た、S-31e。スイッチ runeHand)
  const up = box?.id && box.out === "any" ? doc.boxes[doc.boxes[box.id]?.parent ?? ""] : null;
  if (up && up.hand && isRuneHand(up.hand.currency)) return treeRowTags(d, doc, unwanted, it, { id: up.id, out: up.out, anyOf: up.anyOf, hand: up.hand }, box?.id);
  const out = new Map<string, RowTag>();
  // 消去の直線の箱 (全部消えてよい消去の手の箱) は、フラクチャー以外の MOD を全部「外れ MOD」で出す (手の窓で消去を持った時と同じ考え。10-27 夜オーナー、スイッチ heldTags)
  // 直線の途中の箱だけ (消去を打ち始める元の箱は普段の札。子に消去の手を足すと親の ES・未発現まで「外れ MOD」に変わった、10-28 モンキー 1。未発現の枠も替えない)
  const chainBox = !!box?.id && stripHand(d, doc, doc.boxes[box.id]?.parent ?? "");
  // 残したい MOD を選ぶ手を通った完成形に無いエッセンスの MOD は「外れ MOD」(S-33c)。ルーンの手の後の箱はその箱の道で見る (markId)
  const cut = box?.id ? cutEssenceOf(d, doc, markId ?? box.id, it) : undefined, at = markId ?? box?.id; // at = 品の箱 (エッセンスの同系統はその道だけ、S-33n ②)
  // 箱の表示はその箱の見本と、その箱を作った手 (親の手) だけから (この箱に置いた手 = 子を作る手では変えない。10-28 オーナー OK の対策 2)。
  // 全部消えてよい消去で作られた箱 (直線の途中と終わり) が「外れ MOD」
  // 候補の外の印 (S-27e) は箱の見本の ☑ で見る (下の外れの箱の見方)
  if (chainBox && !aimedOfCard(d, doc, box!.id!, it)) {
    // (S-27h、スイッチ goneTag) 名前のある MOD は名前のまま + 「消えてもいい」。乱数の外れは「外れ MOD」のまま。拾い方は手の窓と同じ goneRowOf (S-33n ④)
    const an = nameOfKey("annul", null);
    for (const m of [...it.prefixes, ...it.suffixes]) if (!m.fractured && !m.unrevealed) { const g = goneOn() ? goneRowOf(d, doc, m, it, tr(`全部消えてよい${an}で消えてもいい MOD: ${namedText(d, doc, m, it)}`, `May be removed by the clear-all ${an}: ${namedText(d, doc, m, it)}`), at) : null; if (g) out.set(m.modId, g); else putMiss(d, out, doc, m, missWhy(`全部消えてよい${an}で消えうる MOD`, `May be removed by the clear-all ${an}`, eleDailyText(d, doc, m.modId, modText(m)), [`全部消えてよい${an}で消えうる`, `the clear-all ${an} may remove it`]), { cut, it, at }); }
    return out;
  }
  const any = box?.anyOf && box.anyOf.length > 1 ? box.anyOf : null;
  const anyT = any ? targetsOf(d, any) : [];
  const anyText = any ? any.map(useTree().aimShort).join(tr(" か ", " or ")) : "";
  // 完成の狙い (完成形の MOD) も狙いに数える (10-27 夕モンキー 1: エッセンスで付いた完成形の MOD が「外れ MOD」と出た)
  // 外れの箱 (外れ・狙いが消えた・外れが消えた・打った後) は、その箱まで来た道で付いている狙いだけを狙いに数える。☑ の無い MOD はそのカレンシーでは外れ扱いなので、
  // ☑ していない完成形の MOD が付いていても「外れ MOD」(10-27 夜オーナー、モンキー 2 回目 7。スイッチ junkByCheck)
  const missBox = !!box?.id && !!box.out && box.out !== "start" && MISS_OUTS.includes(box.out);
  // 箱の中身 (S-60) と同じく、見本の ☑ で付いた狙い (tree-judge の sampleAimed、見本の打ち方の順) だけを狙い。道の当たりの組では数えない (大本 1)
  const am = missBox ? aimedOfCard(d, doc, box!.id!, it) : null;
  // 印は札の印 (markOf: 「いずれか」は ele:<番号>、単体で選んだ火・冷気・雷はほかの MOD と同じ本物の modId = ☑ の単体の札も狙い、S-10h2 ⑧)
  const held: Aim[] = am ? [...(doc.memoAims ?? []), ...singleEleAims(doc)].filter((g) => am.has(markOf(doc, g))).map((g) => ({ modId: g.modId, tier: g.tier, ...(g.eleOne ? { eleOne: true as const } : {}), ...(g.anyEle ? { anyEle: g.anyEle, ...(g.eleSkip ? { eleSkip: g.eleSkip } : {}), ...(g.eleTiers ? { eleTiers: g.eleTiers } : {}) } : {}) })) : missBox ? heldOfSets(d, heldSets(doc, box!.id!)) : [];
  // 始まりから付いている完成の狙いも狙い (道の当たりの札には無い。外れが固定された箱で始まりの ES が「外れ MOD」と出た、10-28。スイッチ boxShape)
  // 段は完成の狙いの段 (どの段でも狙いにすると、狙いの段に届かない低い段まで札が付かなかった、10-28 見張り bone3 b4)
  if (missBox && !am) for (const m of doc.start?.mods ?? []) { const g = (doc.memoAims ?? []).find((x) => x.modId === m.modId); if (g && !held.some((h) => h.modId === m.modId)) held.push({ modId: g.modId, tier: g.tier }); }
  // 当たりの箱の札の MOD は、その箱では狙い (発現で選んだ置き石も。以降の箱では外れ MOD)
  const ownAim = box?.id && box.out === "hit" ? doc.boxes[box.id]?.aim : null;
  // 当たりの箱も見本の ☑ で付いた狙いだけを狙い (S-22・S-60)。前は完成形の狙い全部を数え、☑ していない投射物ダメージがフラクチャーの当たりの箱で狙いの名前になった (11-05 動画の木 b11)
  // ルーンの手の後の箱は親の箱の見方を借りるが、☑ の印はその箱の見本で引く (markId。親の id では見本が違い引けず、狙い全部に戻った)
  const hitAm = box?.id && box.out === "hit" ? aimedOfCard(d, doc, markId ?? box.id, it) : null;
  // 完成形のフラックスで変えた後の狙いも完成形の狙い (見本の形、S-31k ③。☑ なら名前、無ければほかの手と同じ外れ)
  const goalsX: Aim[] = [...(doc.memoAims ?? []), ...goalFluxAims(d, doc)];
  const hitHeld = hitAm ? [...goalsX, ...singleEleAims(doc)].filter((g) => hitAm.has(markOf(doc, g))) : null;
  // 以降の箱でも見本に付いている置き石は狙い (S-33)。ルーンの手の後の箱も ☑ はその箱の見本で引く (markId。親の id で引くと遺産のルーンの後のソケット効果が「外れ MOD」と出た、11-06 ワンド b12)
  const pam = box?.id ? aimedOfCard(d, doc, markId ?? box.id, it) : null;
  const placed = pam ? placedAims(d, doc).filter((a) => pam.has(markOf(doc, a))) : [];
  // 完成形と同じ MOD の置き石 (S-33h) は名前の印の組に入らないので、冒涜で付いている間は札だけ置き石の名前 (外れ MOD にしない)
  for (const g of doc.memoAims ?? []) if (stoneHeld(d, doc, g, it)) placed.push(...goalStones(d, doc).filter((x) => sameAimMod(d, x, g)));
  // 外れ MOD の札は外れの式 1 本 (tree-miss の isMissMod): ここで決めた当たりに数える札 (☑ の狙い・置き石・この箱の当たりの札) に当たらない MOD
  const missList: Aim[] = [...(missBox ? held : hitHeld ?? [...aimsOf(d, doc), ...goalsX]), ...placed, ...(ownAim ? [ownAim] : [])];
  const miss = missAims(d, missList), bad = targetsOf(d, unwanted.map((u) => ({ modId: u, tier: 99 }))), o = aimOpts(d);
  const goalMiss = aimedMiss(d, doc), goalAll = missAims(d, goalsX); // ☑ の無いまま完成形の狙いを段以上で満たす MOD は名前だけ
  /** ✦ の MOD を完成形の「いずれか」が取っていればその狙い (取る順は品全体で、eleClaimOf) */
  const goalsM = (doc.memoAims ?? []).some((g) => g.anyEle) ? missAims(d, doc.memoAims ?? []) : null;
  let fracClaim: ReturnType<typeof eleClaimOf> | null = null;
  const fracEleOf = (m: StageMod): Aim | undefined => { if (!goalsM) return undefined; fracClaim ??= eleClaimOf(it, goalsM); const t = fracClaim.get(m), g = t ? (doc.memoAims ?? [])[goalsM.targets.indexOf(t)] : undefined; return g?.anyEle ? g : undefined; };
  for (const m of [...it.prefixes, ...it.suffixes]) {
    // 未発現の枠は元の文 (未発現の冒涜 MOD) のまま 
    // 固定された外れ (✦ の外れ) も「外れ MOD」だけ (値を出さない、S-82 仮。見本ごとに違う MOD が箱の名前に見えた、10-28 モンキー 7。スイッチ boxShape)
    // 比べるのは完成の狙い全部 (✦ で始まった狙いは道の当たりに無いので、道の狙いで見るとスペル +3 ✦ まで外れになった、10-28 見張り)
    // デイリーの「いずれか」のお題の木 (S-10h3 ②) は外れのホバーの文も元素の語を「いずれかの元素耐性」に
    const mt = eleDailyText(d, doc, m.modId, modText(m));
    // ✦ で固定したネームド (完成形に無いエッセンス / 合金の MOD・その系統など) は名前のまま外れの色 (✦ は種類を変えない、S-33n7。オーナー 12-02)
    if (m.fractured && isMissMod(m, goalMiss, it) && familyMarkOn() && modKindOf(d, doc, m, it, at).kind === "named") { out.set(m.modId, namedMissTag(d, doc, m, tr(`固定された MOD (数えは外れ MOD): ${namedText(d, doc, m, it)}`, `Fixed (fractured) mod (counts as a miss): ${namedText(d, doc, m, it)}`), it)); continue; }
    if (m.fractured && isMissMod(m, goalMiss, it)) { putMiss(d, out, doc, m, missWhy("固定された外れ MOD", "Fixed (fractured) miss mod", mt, ["固定", "fractured"]), { evenChosen: true }); continue; }
    if (m.unrevealed) continue;
    // ✦ の当たりは文のまま。ただし完成形の「いずれか」が取った ✦ の元素耐性 (「いずれか」を ✦ フラクチャーで付けた形) は下と同じ「いずれかの元素耐性 (段の幅)」(S-10h2 ④)。デイリーの「いずれか」の木の元素耐性も札に
    if (m.fractured) { const fg = fracEleOf(m); if (fg) { const text = useTree().aimShort(eleShown(fg)); out.set(m.modId, { text, tone: "info", replace: true, title: text }); continue; } eleDailyRow(d, doc, m, it, out); continue; }
    // 「いずれか」が取った行は完成形と同じ「いずれかの元素耐性 (段の幅)」だけ。元素と値は出さない (見本は 1 人分の品で、元素はその人の乱数、S-10h2 ④、スイッチ eleBind)。
    // 取られなかった元素耐性は下の外れ MOD
    const claim = eleClaimOf(it, miss).get(m), cg = claim ? missList[miss.targets.indexOf(claim)] : undefined;
    if (cg) { const text = useTree().aimShort(eleShown(cg)); out.set(m.modId, { text, tone: "info", replace: true, title: text }); continue; }
    if (any && isAimMod(m, anyT, o)) out.set(m.modId, { text: anyText, tone: "info", replace: true, title: tr(`どれか 1 つが付けば当たり (この見本は ${mt})`, `Any one of these is a hit (this sample has ${mt})`) });
    else if (isAimMod(m, bad, o)) out.set(m.modId, { text: tr("× 要らない", "× Unwanted"), tone: "bad" });
    // ☑ の無いまま完成形の狙いを段以上で満たす MOD は名前だけ (「外れ MOD」にしない。当たりの扱いにはしない、箱も分けない。11-16 オーナー「Aで」)。
    // 小さい「予期せぬ狙い MOD」の札は付けない (11-16 オーナー「予期せぬ狙いMODってカードには書かなくておkだねそもそも」、止まりの欄と詳細は残す)
    // (スイッチ seedMiss、S-82c) ツリーは見本の乱数を見ないので、たまたま完成形の狙いを満たす乱数の MOD も ☑ が無ければ「外れ MOD」(この行を通らない)
    else if (!seedMissOn() && goalAll && isMissMod(m, miss, it) && !isMissMod(m, goalAll, it)) eleDailyRow(d, doc, m, it, out);
    else if (isMissMod(m, miss, it)) {
      putMiss(d, out, doc, m, missWhy("このツリーの狙いに当たらない MOD", "Not one of this tree's target mods", mt), { cut, it, at });
      // 完成形の狙いの系統で段の足りない MOD は「外れ MOD (低ティア)」(低ティアの箱を作らず外れの箱とまとめた人、S-33g ⑧ 1A)
      // 完成形の見本の MOD が狙いの段より低く付いた物はネームレス =「外れ MOD」のまま (S-33n7・S-33n8、⑦ R2。前の紫の「低ティア MOD」の行はやめた)
      // フラックスで変わった MOD もほかの手と同じ札 (変えた後の狙いは中身の狙いなので ☑ なら名前。特別な札を置かない、S-31h ⑤ を消す。11-26 オーナー「ア」)
      // (S-33n2) エッセンスと同じ系統の印なしは名前のまま + 「同じ系統」の札 (数えは外れ、消えるまで名前を出す)
      if (out.get(m.modId) && isFamilyMiss(d, doc, m, miss, it, at)) out.set(m.modId, familyTag(d, doc, m, it, at));
    }
  }
  // 「打てない」の枝 (S-33e2、鍵 ec:) は、その名前の行に「同じ系統」の札 (打てなくしている行が分かるように。系統はエンジンの E-56 essenceTierVerdict の families。オーナー 12-01 案 B)
  const ce = box?.id ? clashEssOf(doc.boxes[box.id]?.junkKey) : null;
  if (box?.id && ce) for (const f of sameModFamilies(d, doc, box.id, it)) for (const m of [...it.prefixes, ...it.suffixes]) if (famOn(d, m, f)) out.set(m.modId, clashTag(ce, it, doc.boxes[doc.boxes[box.id]?.parent ?? ""]?.hand?.currency === ce));
  // 前に作った「<狙い> 低ティア MOD」の箱 (S-33g ④) の行もほかと同じ: 低い段・同じ系統の別の MOD はネームレス =「外れ MOD」(S-33n7、⑦ R1・R2)
  return out;
}
/** (S-33e3) 同じ系統の外れの訳 (乗せた時の説明) */
export const familyWhy = (d: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem, at?: string): string => {
  const f = chosenFamilyOf(d, doc, m, at), a = f ? chosenFamilies(d, doc, at).get(f) : undefined, g = a ? useTree().aimShort(eleShown(a)) : "", mt = namedText(d, doc, m, it);
  return tr(`選んだ狙い ${g} と同じ系統の MOD (数えは外れ MOD): ${mt}`, `Same group as the chosen target ${g} (counts as a miss): ${mt}`);
};
/** (S-33e3) 同じ系統の外れの行の札 = 名前のまま、後ろに小さく「同じ系統」(S-33e2 の「打てない」の箱の札と同じ形) */
// (S-33e3 ④) 名前は外れの色 (オレンジ)、「同じ系統」は名前の後ろの小さい印
export const familyTag = (d: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem, at?: string): RowTag => { const title = familyWhy(d, doc, m, it, at); return { text: namedText(d, doc, m, it), tone: "bad", replace: true, title, after: { text: tr("同じ系統", "Same group"), rgb: "252,211,77", title } }; };
/** 「打てない」の枝のカードで、後のエッセンス / 合金 ess と同じ系統の行の札 (S-33e2、MOD の名前の後ろの小さい札) */
const clashTag = (ess: string, it: StageItem, own: boolean): RowTag => {
  const n = nameOfKey(ess, it); // own = この箱を作った手そのものがエッセンス / 合金 (「後の」を付けない)
  return { text: tr("同じ系統", "Same group"), tone: "warn", title: tr(`${own ? "" : "後の "}${n} と同じ系統の MOD (この MOD があると ${n} が打てない)`, `A mod of the same group as ${own ? "" : "the later "}${n} (${n} can't be used while it's on)`) };
};
/**
 * 「打てない」の枝 (S-33e2、鍵 ec:) の箱 id の品で、その鍵のエッセンス / 合金を塞ぐ系統 (エンジンの E-56) (オーナー 12-01「ネームドの同一ファミリーMODが表示されてる？」)
 */
function sameModFamilies(d: PatchData, doc: TreeDoc, id: string, it: StageItem): string[] {
  const ess = clashEssOf(doc.boxes[id]?.junkKey);
  return (ess ? [ess] : []).flatMap((k) => { if (effectOf(k) !== "essence") return []; const v = essenceTierVerdict(d, it, k); return v?.verdict === "blocked" || v?.verdict === "skip" ? v.families : []; });
}
