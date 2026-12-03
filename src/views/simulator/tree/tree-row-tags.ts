/**
 * tree-row-tags.ts — ツリーの箱のカードの MOD の行 (オーナー 10-22。元は乗せた時のカード TreeHoverCard 用、11-02 に消した):
 * このツリーの狙い (当たりの札) に当たらない MOD は行の名前ごと「外れ MOD」(赤、MOD の文は乗せた時の説明。オーナー「もはや MOD の名前を外れ MOD でおk」)。
 * × の印 (前の試し打ちで付けた物) の行は「× 要らない」が先、フラクチャーは付けない。
 * box = その見本の箱。同じ側の「どれか」の当たりの箱 (anyOf) なら、一覧に当たる MOD の行を「A か B」で出す (10-26 オーナー「アイテム枠の中には狙いモッド2種を１MODの中においてどっちかみたいな話でいいんじゃない前みたく」)
 */
import { craftedKindOf, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";
import { essenceTierVerdict } from "../../../services/craft-stage/apply-essence";
import { isAimMod } from "../../../services/simulator/tree/tree-aim";
import { aimedList, aimedMiss, eleClaimOf, isMissMod, missAims } from "../../../services/simulator/tree/tree-miss";
import { goneOf } from "../../../services/simulator/tree/tree-keep"; import { goalCut } from "../../../services/simulator/tree/tree-whittle";
import { goalFluxAims } from "../../../services/simulator/tree/tree-goal-flux";
import { type Aim, type Hand, type OutKind, type TreeDoc } from "../../../services/simulator/tree/tree-model";
import { heldSets } from "../../../services/simulator/tree/tree-shape";
import { sameAimMod } from "../../../services/simulator/tree/tree-hand-core";
import { aimedOfCard, sampleAimed } from "../../../services/simulator/tree/tree-judge"; import { shapeSampleWithNote } from "../../../services/simulator/tree/tree-sample-shape";
import { goalStones, midAims, placedAims, singleEleAims, stoneHeld } from "../../../services/simulator/tree/tree-veil";
/** 外れの側の箱 (道で付いた狙いだけを狙いに数える) */
/** 外れの側の結果の種類 (表 tree-box-table の OUT_MISS、段 3) */
const MISS_OUTS: readonly OutKind[] = BOX_OUTS.filter((o): o is OutKind => o !== "start" && OUT_MISS[o]);
import { BOX_OUTS, OUT_MISS, SMALL_TAGS, fillWords, type SmallTagKey } from "../../../services/simulator/tree/tree-box-table";
import { effectOf, isRuneHand } from "../../../services/simulator/tree/tree-hands";
import { useTree } from "./use-tree";
import { hasFamily, sharesFamily } from "../../../services/mods/mod-rules";
/** 品の MOD m がその系統を持つか (系統の比べは mod-rules = E-11、2 つの系統の MOD も) */
const famOn = (d: PatchData, m: StageMod, f: string): boolean => { const md = d.mods.get(m.modId); return !!md && hasFamily(md, f); };
import { markOf } from "../../../services/simulator/tree/tree-ele-mark";
import { eleAnyText, eleShown, eleDailyOn, eleDailyText, eleIdsOf, isEleMod } from "../../../services/simulator/tree/tree-ele-any";
import { aimOpts, aimsOf, targetsOf } from "../../../services/simulator/tree/tree-sample";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { modText, tr } from "../../../i18n/lang"; import { flag, type Flag } from "../../../web/release-flags";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { clashEssOf } from "../../../services/simulator/tree/tree-ess-clash";
import { chosenFamilies, chosenFamilyOf } from "../../../services/simulator/tree/tree-family-mark";
import { anyEleNameOf } from "../../../services/simulator/tree/tree-mod-kind"; import { essChaosHitOn } from "../../../services/simulator/tree/tree-hit";
import { cellOf, namedModIdsOf, rowVerdictOf, type RowCell, type RowClass, type RowVerdict, type Scene } from "../../../services/simulator/tree/tree-row-verdict"; // 行の札は表 1 枚 (S-33n9)

/**
 * スマホの道の画面だけの札 (box B22。オーナー 11-01「これだとエッセンス系は全部名前ありでいいよ ただ狙いMOD以外のエッセンスは赤文字でハズレMODと同じ色でいいな ブリーチとかは必須モッドじゃないけど道で必要だからそのまま出していい気がするけどまぁこの最短ルート設定時は特別って事で」)。
 * エッセンス・合金で付いた行は「外れ MOD」にまとめず MOD の名前で出す: 完成形の狙いはふつうの色、ほかは外れ MOD と同じ赤 (ブリーチも赤。前のブリーチ・途中で消える MOD の特例は 11-07 に撤回 = S-31・S-30)。それ以外の札はそのまま
 */
export function routeRowTags(d: PatchData, doc: TreeDoc, it: StageItem, tags: Map<string, RowTag>): Map<string, RowTag> {
  const out = new Map(tags), goalMiss = aimedMiss(d, doc), mid = new Set(midAims(d, doc).map((a) => a.modId));
  for (const m of [...it.prefixes, ...it.suffixes]) {
    // 完成形に無いエッセンスの MOD は札が無い (hand G2) ので、ここでは外れと同じ赤の名前に拾う
    const tag = out.get(m.modId) ?? (mid.has(m.modId) ? missTag(d, doc, m, modText(m)) ?? undefined : undefined);
    // 表の列 route (box B): その行の種類の答えが craftName の時だけ (外れの色の札の種類 = 印あり・印なし・同系統・低ティア・ネームレス)
    const c = classOfTag(tag);
    if (!tag || !c || cellOf(c, "route").look !== "craftName" || m.fractured || !(m.crafted || craftedKindOf(d, m))) continue;
    if (!isMissMod(m, goalMiss, it)) out.delete(m.modId);
    else out.set(m.modId, { ...tag, text: modText(m), noTier: undefined }); // MOD の名前で出す行は段も出す (view C7 は外れ MOD の名前の行だけ)
  }
  return out;
}
/** 「消えてもいい」の小札 (名前は替えない)。手の窓 (tree-gone-tags) も同じ物 (S-27h) */
// (S-33e3 ④) 名前の行は外れの色 (オレンジ) にし、「消えてもいい」は名前の後ろの小さい印 (after) に (名前は替えない。スイッチ simFamily は 12-03 に片付け)
export const goneTag = (mt: string, why?: string): RowTag => {
  const title = why ?? tr(`この手で消えてもいい MOD: ${mt}`, `May be removed by this craft: ${mt}`);
  return { text: mt, tone: "bad", replace: true, title, after: { text: tr("消えてもいい", "May go"), rgb: "252,211,77", title } };
};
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
 * (S-82c) ツリーは見本の品の乱数の MOD を見ない (11-28 オーナー「そもそも乱数でみないからそこはMOD名が出る余地が無いのでは」):
 * 外れ MOD の札の説明は「狙い MOD 以外の MOD」(なぜ外れかの一言 why だけ) で、見本の乱数の MOD の文を出さない (オーナー「オススメ分は狙いMOD以外のMOD」)
 */
export const missWhy = (why?: [string, string]): string =>
  tr(`狙い MOD 以外の MOD${why ? ` (${why[0]})` : ""}`, `Not a target mod${why ? ` (${why[1]})` : ""}`);
/**
 * 行の札の見分け 1 つ (S-33n9): 場面 scene・印 marks・品 it を tree-row-verdict の rowVerdictOf に渡す。nameTitle = ネームドの行の説明 (無ければ title)
 */
type MissOpts = { it?: StageItem; /** 品の箱 id (エッセンスの同系統はその道だけ、S-33n ②) */ at?: string; /** その品の ☑ の印 (印ありのネームドはふだんの表示) */ marks?: ReadonlySet<string> | null; scene?: Scene; kept?: (m: StageMod) => boolean; nameTitle?: string };
/**
 * 外れの側の行の札 (札を作るのはここだけ。箱のカード・手の窓・全部消えてよい消去の箱・☑ を外した手の次の箱・スマホの道の画面が全部これ、G-1 V-1)。
 * どう出すかは表 (S-33n9) の答えを字に直すだけ: 印ありのネームドは札なし (null = 名前と段のふつうの表示)、印なしのネームドは名前と段のまま外れの色
 * (+ 場面で「消えてもいい」・同じ系統は「同じ系統」)、ネームレスは「外れ MOD」(段なし、view C7)、未発現は替えない (null)
 */
export const missTag = (d: PatchData, doc: TreeDoc, m: StageMod, title: string, opts: MissOpts = {}): RowTag | null =>
  rowTagOf(d, doc, m, rowVerdictOf({ data: d, doc, it: opts.it ?? null, at: opts.at, marks: opts.marks ?? null, scene: opts.scene ?? "box", kept: opts.kept }, m), title, opts);
/** (S-33n9) 表の答え v を行の札に。plain・asIs は null (札を置かない) */
function rowTagOf(d: PatchData, doc: TreeDoc, m: StageMod, v: Pick<RowVerdict, "cls" | "cell" | "scene">, title: string, o: MissOpts): RowTag | null {
  return cellTag(d, doc, m, v.cls, v.scene, v.cell, title, o);
}
/** 札の形の材料 (表の答えの「ます」に入れる字): text = anyEle・anyOf の字 / title = 乗せた時の説明 / clash = 「同じ系統」の札 */
type LookArgs = { text?: string; title?: string; clash?: () => RowTag };
/** 札の種類の印 (行の札 → 表の種類)。スマホの道 (route の列)・手の窓 (keep)・☑ を外した次の箱が、札の形でなく種類で表を引くため */
const CLS = new WeakMap<RowTag, RowClass>();
export const classed = <T extends RowTag | null>(t: T, cls: RowClass): T => { if (t) CLS.set(t, cls); return t; };
export const classOfTag = (t: RowTag | undefined): RowClass | undefined => (t ? CLS.get(t) : undefined);
/** (段 3) 小札の表 (tree-box-table の SMALL_TAGS) の 1 行を行の札に。{名前} は p で埋める。where: after の行は札の後ろの印 (smallAfter) */
export function smallTag(k: SmallTagKey, p: Readonly<Record<string, string | number>> = {}): RowTag {
  const t: { text: readonly [string, string]; tone?: RowTag["tone"]; title?: readonly [string, string]; replace?: true; noTier?: true } = SMALL_TAGS[k];
  const w = fillWords(t.text, p), ti = t.title ? fillWords(t.title, p) : null;
  return { text: tr(w[0], w[1]), tone: t.tone ?? "info", ...(ti ? { title: tr(ti[0], ti[1]) } : {}), ...(t.replace ? { replace: true } : {}), ...(t.noTier ? { noTier: true } : {}) };
}
/** 小札の表の after の行 (行の後ろの色付きの印) */
export function smallAfter(k: SmallTagKey, p: Readonly<Record<string, string | number>> = {}): NonNullable<RowTag["after"]> {
  const t: { text: readonly [string, string]; rgb?: string; title?: readonly [string, string] } = SMALL_TAGS[k];
  const w = fillWords(t.text, p), ti = t.title ? fillWords(t.title, p) : null;
  return { text: tr(w[0], w[1]), rgb: t.rgb ?? "", ...(ti ? { title: tr(ti[0], ti[1]) } : {}) };
}
/**
 * (box B) 表の答え c (「ます」) を行の札に直す 1 か所。plain・asIs・base・keep・craftName は札を置かない (null。base・keep・craftName は呼ぶ側がその場面の前の札を残す)
 */
export function cellTag(d: PatchData, doc: TreeDoc, m: StageMod, cls: RowClass, _scene: Scene, c: RowCell, title: string, o: MissOpts & LookArgs): RowTag | null {
  return classed(lookTag(d, doc, m, cls, c, title, o), cls);
}
function lookTag(d: PatchData, doc: TreeDoc, m: StageMod, cls: RowClass, c: RowCell, title: string, o: MissOpts & LookArgs): RowTag | null {
  switch (c.look) {
    // ask = 決まっていないマス (見本帳で「決めて」。画面は札なし、そのスイッチは出せない)
    // whittle = 削減の手前の小札 (tree-whittle-marks が箱の札の後に付ける。見せ方の表は段 3)
    case "plain": case "asIs": case "base": case "keep": case "craftName": case "whittle": case "ask": return null;
    case "miss": return { text: tr("外れ MOD", "Miss"), tone: "bad", replace: true, title, noTier: true };
    // (S-33g ⑨、スイッチ lowTierNet) 低ティアの道の低ティア MOD は「外れ MOD」と同じ形で紫の「低ティア MOD」だけ (オーナー 12-03「ハズレMODみたいな感じで紫で低ティアMODって名前出しておk」)
    case "low": return { text: tr("低ティア MOD", "Low-tier mod"), tone: "bad", replace: true, noTier: true, rgb: LOW_RGB, title: tr(`狙いと同じ MOD が狙いより低い段で付いた (付いたのは ${modText(m)})`, `The target mod was added at a lower tier (${modText(m)})`) };
    case "anyEle": return { text: o.text ?? "", tone: "info", replace: true, title: o.text ?? "" };
    case "anyOf": return { text: o.text ?? "", tone: "info", replace: true, title: o.title ?? "" };
    case "unwanted": return { text: tr("× 要らない", "× Unwanted"), tone: "bad" };
    case "clash": return o.clash?.() ?? null;
    case "name": {
      const text = namedText(d, doc, m, o.it), nt = o.nameTitle ?? title;
      if (c.after === "mayGo") return goneTag(text, cls === "family" ? familyWhy(d, doc, m, o.it, o.at) : o.nameTitle);
      if (c.after === "sameGroup") return familyTag(d, doc, m, o.it, o.at);
      return { text, tone: "bad", replace: true, title: nt };
    }
  }
}
/** 表の種類 cls・場面 scene の答えを札に (表の外で札を作らない入口。☑ を外した次の箱 tree-gone-named が使う) */
export const tagOfCell = (d: PatchData, doc: TreeDoc, m: StageMod, cls: RowClass, scene: Scene, title: string, o: MissOpts = {}): RowTag | null =>
  cellTag(d, doc, m, cls, scene, cellOf(cls, scene), title, o);
/** 行に外れの側の札を置く (札が無い行 = 印ありのネームド・未発現は置かない) */
export const putMiss = (d: PatchData, out: Map<string, RowTag>, doc: TreeDoc, m: StageMod, title: string, opts: MissOpts = {}): void => { const t = missTag(d, doc, m, title, opts); if (t) out.set(m.modId, t); };
/**
 * (start E15 ②) デイリーの「いずれか」のお題の木で、文のまま出す行 (✦ の当たり・☑ の無いまま段を満たす行) が一般の火・冷気・雷耐性なら、
 * 元素と値を出さず完成形と同じ「いずれかの元素耐性 (段の幅)」の札に。段は満たす完成形の元素耐性の狙いのうち一番厳しい物 (無ければ MOD の文の元素の語だけ替える)。それ以外は何もしない
 */
function eleDailyTextOf(d: PatchData, doc: TreeDoc, m: StageMod, it: StageItem): string | null {
  if (!eleDailyOn(doc) || !isEleMod(d, m.modId)) return null;
  const meets = (g: Aim): boolean => { const md = d.mods.get(m.modId), id = eleIdsOf(d, g.modId).find((x) => { const a = d.mods.get(x); return !!a && !!md && sharesFamily(a, md); }); return !!id && !isMissMod(m, missAims(d, [{ modId: id, tier: g.tier }]), it); };
  const g = (doc.memoAims ?? []).filter((a) => isEleMod(d, a.modId) && meets(a)).sort((x, y) => x.tier - y.tier)[0];
  return g ? useTree().aimShort({ modId: g.modId, tier: g.tier, anyEle: 1 }) : eleAnyText(modText(m));
}
/**
 * 残したい MOD に選べる MOD (modId) = 外れ MOD 以外 = 箱のカードの ☑ の印 + 品のネームド全部 (✦・未発現の外。表 S-33n9 の答え kind が named の物 = tree-row-verdict の namedModIdsOf)。
 * 選ばなければ外れ (S-27b・S-33n3 ②、11-08 オーナー「ハズレMOD以外は狙いMODや残したいMODとして選択できるようにしてあげてくれ。選択されなかったらハズレMODとしてカウントしていいから」)。
 * 手の窓 (use-hand-keep の picks) と猿の口 (planPick) が呼ぶ
 */
export function keepablesOf(d: PatchData, doc: TreeDoc, boxId: string, it: StageItem): ReadonlySet<string> {
  return new Set([...(aimedOfCard(d, doc, boxId, it) ?? []), ...namedModIdsOf(d, doc, it, boxId)]);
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
  // ルーンの手の後の箱はその箱の道で見る (markId)。at = 品の箱 (エッセンスの同系統はその道だけ、S-33n ②)
  const at = markId ?? box?.id;
  // 箱の表示はその箱の見本と、その箱を作った手 (親の手) だけから (この箱に置いた手 = 子を作る手では変えない。10-28 オーナー OK の対策 2)。
  // 全部消えてよい消去で作られた箱 (直線の途中と終わり) が「外れ MOD」
  // 候補の外の印 (S-27e) は箱の見本の ☑ で見る (下の外れの箱の見方)
  if (chainBox && !aimedOfCard(d, doc, box!.id!, it)) {
    // 表 (S-33n9) の列「全部消えてよい消去の箱」: ネームドは名前のまま + 「消えてもいい」、ネームレスは「外れ MOD」
    const an = nameOfKey("annul", null);
    for (const m of [...it.prefixes, ...it.suffixes]) if (!m.fractured && !m.unrevealed) putMiss(d, out, doc, m, missWhy([`全部消えてよい${an}で消えうる`, `the clear-all ${an} may remove it`]), { it, at, scene: "chain", nameTitle: tr(`全部消えてよい${an}で消えてもいい MOD: ${namedText(d, doc, m, it)}`, `May be removed by the clear-all ${an}: ${namedText(d, doc, m, it)}`) });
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
  // 以降の箱でも見本に付いている置き石は狙い (hand F13)。ルーンの手の後の箱も ☑ はその箱の見本で引く (markId。親の id で引くと遺産のルーンの後のソケット効果が「外れ MOD」と出た、11-06 ワンド b12)
  const pam = box?.id ? aimedOfCard(d, doc, markId ?? box.id, it) : null;
  const placed = pam ? placedAims(d, doc).filter((a) => pam.has(markOf(doc, a))) : [];
  // 完成形と同じ MOD の置き石 (hand F14) は名前の印の組に入らないので、冒涜で付いている間は札だけ置き石の名前 (外れ MOD にしない)
  for (const g of doc.memoAims ?? []) if (stoneHeld(d, doc, g, it)) placed.push(...goalStones(d, doc).filter((x) => sameAimMod(d, x, g)));
  // 外れ MOD の札は外れの式 1 本 (tree-miss の isMissMod): ここで決めた当たりに数える札 (☑ の狙い・置き石・この箱の当たりの札) に当たらない MOD
  const missList: Aim[] = [...(missBox ? held : hitHeld ?? [...aimsOf(d, doc), ...goalsX]), ...placed, ...(ownAim ? [ownAim] : [])];
  const miss = missAims(d, missList), bad = targetsOf(d, unwanted.map((u) => ({ modId: u, tier: 99 }))), o = aimOpts(d);
  const goalMiss = aimedMiss(d, doc);
  /** ✦ の MOD を完成形の「いずれか」が取っていればその狙い (取る順は品全体で、eleClaimOf) */
  const goalsM = (doc.memoAims ?? []).some((g) => g.anyEle) ? missAims(d, doc.memoAims ?? []) : null;
  let fracClaim: ReturnType<typeof eleClaimOf> | null = null;
  const fracEleOf = (m: StageMod): Aim | undefined => { if (!goalsM) return undefined; fracClaim ??= eleClaimOf(it, goalsM); const t = fracClaim.get(m), g = t ? (doc.memoAims ?? [])[goalsM.targets.indexOf(t)] : undefined; return g?.anyEle ? g : undefined; };
  // 「打てない」の枝 (S-33e2、鍵 ec:) で、後のエッセンス / 合金と同じ系統の行 (系統はエンジンの E-56 essenceTierVerdict の families。オーナー 12-01 案 B)
  const ce = box?.id ? clashEssOf(doc.boxes[box.id]?.junkKey) : null;
  const clashOn = new Set<StageMod>();
  if (box?.id && ce) for (const f of sameModFamilies(d, doc, box.id, it)) for (const m of [...it.prefixes, ...it.suffixes]) if (famOn(d, m, f)) clashOn.add(m);
  const own = !!ce && doc.boxes[doc.boxes[box?.id ?? ""]?.parent ?? ""]?.hand?.currency === ce;
  /** 表の種類 cls の答えを札に (場面は ✦ なら fixed、ほかは box) */
  const cell = (m: StageMod, cls: RowClass, p: LookArgs = {}): RowTag | null => { const scene: Scene = m.fractured ? "fixed" : "box"; return cellTag(d, doc, m, cls, scene, cellOf(cls, scene), p.title ?? "", { it, at, ...p }); };
  /**
   * (box B) 箱のカードの行の種類を上から順に当てる (最初に当たった種類の表の答え。順も決まり = 紙 box B の「見分けの順」、tree-row-table の ROW_PICK_ORDER)。
   * 上 6 つの種類 (印あり・印なし・同系統・低ティア・ネームレス・未発現) は外れの式に当たった行で rowVerdictOf (missTag) が見分ける
   */
  const pick = (m: StageMod): RowTag | null => {
    // 1 clash: 「打てない」の枝の同じ系統の行は名前の後ろに「同じ系統」(打てなくしている行が分かるように)
    if (clashOn.has(m)) return cell(m, "clash", { clash: () => clashTag(ce!, it, own, m) });
    // 2 ✦ の外れ: 表の列「✦ で固定」(ネームドは名前のまま外れの色 = ✦ は種類を変えない S-33n7、ネームレスは「外れ MOD」で値を出さない S-82)。比べるのは完成の狙い全部 (10-28 見張り)
    if (m.fractured && isMissMod(m, goalMiss, it)) return missTag(d, doc, m, missWhy(["固定", "fractured"]), { it, at, marks: pam, nameTitle: tr(`固定された MOD (数えは外れ MOD): ${namedText(d, doc, m, it)}`, `Fixed (fractured) mod (counts as a miss): ${namedText(d, doc, m, it)}`) });
    // 3 未発現: 元の文 (未発現の冒涜 MOD) のまま
    if (m.unrevealed) return cell(m, "veiled");
    // 4 ✦ の当たり: 文のまま。完成形の「いずれか」が取った ✦ の元素耐性と、デイリーの「いずれか」の木の元素耐性は「いずれかの元素耐性 (段の幅)」(S-10h2 ④・start E15 ②)
    if (m.fractured) { const fg = fracEleOf(m), dt = fg ? useTree().aimShort(eleShown(fg)) : eleDailyTextOf(d, doc, m, it); return dt ? cell(m, "anyEle", { text: dt }) : cell(m, "hit"); }
    // 5 「いずれか」が取った行: 完成形と同じ「いずれかの元素耐性 (段の幅)」だけ。元素と値は出さない (見本は 1 人分の品、S-10h2 ④)。取られなかった元素耐性は下の外れ
    const claim = eleClaimOf(it, miss).get(m), cg = claim ? missList[miss.targets.indexOf(claim)] : undefined;
    if (cg) return cell(m, "anyEle", { text: useTree().aimShort(eleShown(cg)) });
    // 6 「どれか」の当たりの箱 (anyOf) の当たる行は「A か B」
    if (any && isAimMod(m, anyT, o)) { const mt = eleDailyText(d, doc, m.modId, modText(m)); return cell(m, "anyOf", { text: anyText, title: tr(`どれか 1 つが付けば当たり (この見本は ${mt})`, `Any one of these is a hit (this sample has ${mt})`) }); }
    // 7 × の印 (前の試し打ち) の行は「× 要らない」
    if (isAimMod(m, bad, o)) return cell(m, "unwanted");
    // 8 (S-31h ⑦、スイッチ essChaosHit、12-03 オーナー「普通にエッセンスの色でいいのでは元の色で表示してあげたら」) フラックスで変えたエッセンスの MOD は元のエッセンスの MOD と同じ色
    if (m.convertedBy === "flux" && !!craftedKindOf(d, m) && essChaosHitOn()) return cell(m, "fluxed");
    // 9 外れの式に当たる行 (S-82c: 乱数でたまたま完成形の狙いを満たす MOD も ☑ が無ければ外れ): 上 6 つの種類を rowVerdictOf が見分ける (表の列「ふつうの箱」)
    if (isMissMod(m, miss, it)) return missTag(d, doc, m, missWhy(), { it, at, marks: pam });
    // 10 ほか = その箱の当たりに数える行 (札なし)
    return cell(m, "hit");
  };
  for (const m of [...it.prefixes, ...it.suffixes]) { const t = pick(m); if (t) out.set(m.modId, t); }
  return out;
}
/** 低ティア MOD の行の色 (r,g,b) = 薄い紫 (S-33g ④、オーナー 11-28「紫で」、6 案の E) */
const LOW_RGB = "205,182,245";
/** (S-33e3) 同じ系統の外れの訳 (乗せた時の説明) */
export const familyWhy = (d: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem, at?: string): string => {
  const f = chosenFamilyOf(d, doc, m, at), a = f ? chosenFamilies(d, doc, at).get(f) : undefined, g = a ? useTree().aimShort(eleShown(a)) : "", mt = namedText(d, doc, m, it);
  return tr(`選んだ狙い ${g} と同じ系統の MOD (数えは外れ MOD): ${mt}`, `Same group as the chosen target ${g} (counts as a miss): ${mt}`);
};
/** (S-33e3) 同じ系統の外れの行の札 = 名前のまま、後ろに小さく「同じ系統」(S-33e2 の「打てない」の箱の札と同じ形) */
// (S-33e3 ④) 名前は外れの色 (オレンジ)、「同じ系統」は名前の後ろの小さい印
export const familyTag = (d: PatchData, doc: TreeDoc, m: StageMod, it?: StageItem, at?: string): RowTag => { const title = familyWhy(d, doc, m, it, at); return { text: namedText(d, doc, m, it), tone: "bad", replace: true, title, after: { text: tr("同じ系統", "Same group"), rgb: "252,211,77", title } }; };
/** 「打てない」の枝のカードで、後のエッセンス / 合金 ess と同じ系統の行の札 (S-33e2、MOD の名前の後ろの小さい札) */
export const clashTag = (ess: string, it: StageItem, own: boolean, m?: StageMod): RowTag => {
  const n = nameOfKey(ess, it); // own = この箱を作った手そのものがエッセンス / 合金 (「後の」を付けない)
  // (box B17、スイッチ simLeftSmall) 行の名前ごと「同一ファミリー MOD」・段なし (見本の段は人ごとに違う。オーナー 12-02 夜「表示だけ変えてくれ内部計算はそのままでおｋ」)
  if (flag("simLeftSmall" as Flag)) return smallTag("clashFamily", { pre: own ? "" : "後の ", preEn: own ? "" : "the later ", ess: n, mod: m ? modText(m) : "—" });
  return { text: tr("同じ系統", "Same group"), tone: "warn", title: tr(`${own ? "" : "後の "}${n} と同じ系統の MOD (この MOD があると ${n} が打てない)`, `A mod of the same group as ${own ? "" : "the later "}${n} (${n} can't be used while it's on)`) };
};
/**
 * 「打てない」の枝 (S-33e2、鍵 ec:) の箱 id の品で、その鍵のエッセンス / 合金を塞ぐ系統 (エンジンの E-56) (オーナー 12-01「ネームドの同一ファミリーMODが表示されてる？」)
 */
function sameModFamilies(d: PatchData, doc: TreeDoc, id: string, it: StageItem): string[] {
  const ess = clashEssOf(doc.boxes[id]?.junkKey);
  return (ess ? [ess] : []).flatMap((k) => { if (effectOf(k) !== "essence") return []; const v = essenceTierVerdict(d, it, k); return v?.verdict === "blocked" || v?.verdict === "skip" ? v.families : []; });
}
