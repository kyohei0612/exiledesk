/**
 * tree-judge.ts — 箱の判定は 2 つだけ (box A0。10-29 オーナーの大本「箱の判定は箱に描いている中身で決める」「手ごとの特別扱いはしない」)。
 * 中身 (S-60) = 狙いの組 (付いている完成形の狙い、段は完成形以上、☑ で付いた物) + 体 (tree-box-shape の bodyOf: 側ごとの外れの数と種類・✦ の側・レアリティ) (品質は見ない = 11-08 から、S-60b。下の frameKeyOf の説明)。
 * 箱の中身はその箱の見本 (box D11、箱に描いているカード) の実物から。道から足していく数え (heldSets・pathHelds・形の鍵) は使わない。
 *   箱どうし fitsBox(from, to) = from の人が to へ行けるか (自動のつなぎ・同じ手なら戻る・まとめ・自動の ↩ の見直し・精査の戻り先・当たりの統合)
 *   人と箱 fitsItem(item, aimed, to) / boxesOf = この人のアイテムはその箱か、違えば中身の同じ箱 (回す時の行き先・消去の直線の止まり・精査の辿り)
 * ☑ で付いた狙い (aimed) はアイテムの実物ごとの印: 見本は見本の打ち方の順に、人は回した順に (当たりの箱に着いたらその札の MOD、消えたら外れる。☑ の無い手で付いた
 * 完成形の MOD は外れ = S-22・S-60。全部消えてよい消去の後は全部外れ、残したい MOD の消去の後はその MOD だけ)。カードの「外れ MOD」の札 (tree-row-tags) と同じ見方。
 * 呼ぶ側は自前の比べを持たない。1 回の組み替え・回し・精査の中で judgeMemo を 1 つ作って使う (木を替えたら作り直す)
 */
import { allMods, craftedLimitOf, kindOf, catalystOf, catalystRoom, craftedKindOf, occupiedFamiliesOf, type PatchData, type StageItem, type StageMod } from "../../craft-stage/engine";
import { effectOf } from "./tree-hands";
import { aimHeldOn, isAimMod } from "./tree-aim";
import { sameAimMod } from "./tree-hand-core";
import { bodyOf, fracCountKey } from "./tree-box-shape";
import { aimedList, eleClaimOf, isMissMod, missAims, type MissAims } from "./tree-miss";
import { eleShown, eleAnyText } from "./tree-ele-any";
import { keyMarkOf, markOf } from "./tree-ele-mark";
import { aimOpts, sampleOf, SINGLE_SEEDS, startGoalAims, targetsOf } from "./tree-sample";
import { goalCut, isWhittleHand, lvClassOf, lvPart, whittleAimed } from "./tree-whittle";
import { frameHandOf, whittleCompare } from "./tree-whittle-scene";
import { bothOf, boxAims, fractureMarks, keepCut, type Aim, type Hand, type TreeDoc } from "./tree-model";
import { goneOf, gotOf, isLightAnnul, keptAimsOf } from "./tree-keep"; import { keepHeld } from "./tree-keep-held";
import { ODD_OUTS, oddAimsOf } from "./tree-odd";
import { essenceModsOf, midAims, onceHeld, placedAims } from "./tree-veil"; import { namedSourcesOf } from "./tree-family-mark"; // ネームドの元の札の 1 本 (S-33n9)
import { fixedCarryOn, fluxAimed, fluxOn } from "./tree-flux"; import { goalFluxAims, judgeGoals } from "./tree-goal-flux"; import { breachQualityFits } from "./tree-breach-q";
import { frameKeyOf, frameOfDoc, type Frame } from "./tree-frame";
import { treeOrder } from "./tree-order";
import { holdsLowTier, isLowTierBox, lowTierAimOf } from "./tree-low-tier";
import { clashEssOf, clashOn, isClashBox } from "./tree-ess-clash"; import { pathMarkOf } from "./tree-mod-kind"; // ネームドの例外の道の印 (S-33n)
import { heldGoal } from "./tree-frac-dual";
import { handBlockOn } from "./tree-hand-block";
import { modText, tr } from "../../../i18n/lang";
import { nameOfKey } from "../../../state/for-share/craft-stage-shelf";
import { RUNE_PREFIX } from "../../craft-stage/stage-runes";
import { catalystTagOf } from "../sim-engine/hand-effect";

/**
 * 箱の中身の狙いの組に入る札 = 完成形の狙い + 発現で選んだ置き石 (hand F13) + 木の手で残したい MOD に ☑ した MOD (S-27b・hand G2、11-08)。
 * ☑ した完成形に無いエッセンスは、その後の箱でも ☑ の印のある人には狙い (消えたら「狙いが消えた」)。前は完成形の札だけで絞り、☑ しても外れに戻って
 * 「エッセンスが消えて外れが残った」と「外れが消えてエッセンスが残った」が同じ枠で合流した (11-08 オーナー「エッセンスかも扱い　残す方の挙動かなこれ」)
 */
const contentAims = (data: PatchData, doc: TreeDoc): Aim[] => onceHeld(AIMS, doc, () => contentRaw(data, doc));
/** 中身の狙いの組の鍵 (配置の覚え run F11 の木全体の鍵に入れる) */
export const contentAimsKey = (data: PatchData, doc: TreeDoc): string => JSON.stringify(contentAims(data, doc));
// 単体で選んだ火・冷気・雷の札 (eleOne) もほかの MOD の札と同じく入れる (印は本物の modId、S-10h2 ⑧)。同じ印の札がもうあれば足さない
const contentRaw = (data: PatchData, doc: TreeDoc): Aim[] => {
  // 札の元はネームドの元の 1 本 (tree-family-mark の namedSourcesOf、S-33n9) + 木の手の残したい MOD (印が付きうる札。ネームドは作らない)
  const s = namedSourcesOf(data, doc), flux = s.goal.slice((doc.memoAims ?? []).length); // (fixedCarry、hand E0b) 木に置いたフラックスで変わった先も s.goal に入る (namedSourcesOf)
  // 完成形のフラックスで変えた後の狙いも中身の狙い (見本の形 = カードで名前、S-31k ③)
  const out = [...(doc.memoAims ?? []), ...s.stone, ...keptOfTree(data, doc), ...s.mid], seen = new Set(out.map((a) => markOf(doc, a)));
  // 印 (modId) が完成形のほかの狙いと同じでも段が違えば足す (虚無で火耐性 T2 → 混沌耐性 T2 と完成形の混沌耐性 T1 など。印はどちらかが付いていれば付く = goalsOn)
  for (const a of flux) if (!out.some((x) => markOf(doc, x) === markOf(doc, a) && x.tier === a.tier)) { seen.add(markOf(doc, a)); out.push(a); }
  for (const a of s.single) if (!seen.has(a.modId)) { seen.add(a.modId); out.push(a); }
  return out;
};
/** ☑ の印 (aimed) の付いた中身の狙いの札 */
const aimedAims = (data: PatchData, doc: TreeDoc, aimed: ReadonlySet<string>): Aim[] => contentAims(data, doc).filter((a) => aimed.has(markOf(doc, a)));
/**
 * 狙いの組・木の族は木が変わらない間 (holdDocSig の 1 回の中) は 1 回だけ作る。どれも箱を全部なめるので、配置を作る間に箱ごとに作ると
 * 箱の数の 2 乗になった (171 箱の木で手を置く時の CPU の 6 割、11-17 オーナー「またつける時フリーズする」)。外 (木を書き換える途中) では毎回作る = 結果は同じ
 */
const AIMS = new WeakMap<TreeDoc, [number, Aim[]]>(), FAMS_HELD = new WeakMap<TreeDoc, [number, ReadonlySet<string>]>();
/** 木の手の残したい MOD (☑) のうち完成形に無い物 (同じ MOD かはエンジンの当て方 sameAimMod) */
const keptOfTree = (data: PatchData, doc: TreeDoc): Aim[] => {
  const out: Aim[] = [];
  for (const b of Object.values(doc.boxes)) for (const a of [...(b.hand?.keep ?? []), ...(b.handBack?.keep ?? [])]) if (![...(doc.memoAims ?? []), ...out].some((g) => sameAimMod(data, g, a))) out.push(a);
  return out;
};
/** アイテムに付いている名前の印になりうる MOD (完成形の狙い (段は完成形以上)・置き石・残したい MOD・木の手のエッセンス / 合金)。回す時の印の絞りも同じ物 (tree-run) */
// ✦ の印の狙い (2 つ持ち) は当たりの札と同じ段で見る (start E14、heldGoal = 品に ✦ があれば普通側の段)
// 完成形と同じ MOD の置き石も同じ MOD = 完成形の狙いの印 (別の札にしない、S-33n4・⑦ R8)
// 印は札の印 (tree-ele-mark の markOf: 「いずれか」は自分の印 ele:<番号>、単体で選んだ火・冷気・雷もほかの MOD と同じ本物の modId、S-10h2 ⑧)。
// 骨・発現の窓で火・冷気・雷を選んだ 3 つの当たりと外れは、それぞれの元素の印で別の中身 (11-24 オーナー r/itsZsY1o「普通枝が4つ分かれるはず」)
export const goalsOn = (data: PatchData, doc: TreeDoc, it: StageItem): Set<string> => { const no = eleNosOn(data, contentAims(data, doc), it); return new Set(contentAims(data, doc).filter((a) => (no && a.anyEle ? no.has(a.anyEle) : aimHeldOn(data, it, heldGoal(a, it), { sameText: true }))).map((a) => markOf(doc, a))); };
/** 品が完成形の狙い (フラックスで変えた後の形) を全部持つか。「いずれか」は完成形の札だけで結ぶ (☑ の印・前の品の番号は見ない、S-54 ②) */
export const goalFilled = (data: PatchData, doc: TreeDoc, it: StageItem): boolean => { const g = judgeGoals(data, doc), any = g.filter((a) => a.anyEle), no = any.length ? new Set([...eleClaimOf(it, missAims(data, any)).values()].map((t) => t.anyEle!)) : null; return g.length > 0 && g.every((a) => (a.anyEle ? !!no?.has(a.anyEle) : aimHeldOn(data, it, heldGoal(a, it), { sameText: true }))); };
/**
 * (スイッチ eleNoMark、S-10h2 ⑥・決め 4) 品に付いている「いずれか」の番号 = 結び (eleClaimOf、前の品の番号の印を先に見る) で取った本。
 * 数え (n 本付いていれば 1〜n 番) では ① が消えて ② が残った品も「① が付いている」になった。スイッチの外・「いずれか」の無い札は null (今までの数え)
 */
function eleNosOn(data: PatchData, aims: readonly Aim[], it: StageItem): Set<number> | null {
  const any = aims.filter((a) => a.anyEle);
  return any.length ? new Set([...eleClaimOf(it, missAims(data, any)).values()].map((t) => t.anyEle!)) : null;
}
/** 始まりの ☑ (始まりの MOD の完成形の狙いと ✦ の印) */
export function startAimed(data: PatchData, doc: TreeDoc, it: StageItem): ReadonlySet<string> {
  const on = goalsOn(data, doc, it);
  // 完成形のフラックスで変えた後の狙い (見本の形) と同じ始まりの MOD も ☑ (S-31k ③)
  const mods = (doc.start?.mods ?? []).filter((m) => !m.fractured), fx = goalFluxAims(data, doc).filter((a) => mods.some((m) => sameAimMod(data, a, m)));
  return new Set([...startGoalAims(data, doc), ...fx, ...fractureMarks(doc)].map((a) => markOf(doc, a)).filter((id) => on.has(id)));
}
/** 打つ前の印のうち、この手で消えない MOD の物 (S-27e、候補の外は自動で残したい MOD。お告げの有無では分けない) */
export function outsideAimed(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, prev: ReadonlySet<string> | null | undefined, before: StageItem | null | undefined): string[] {
  if (!h || !prev || !before) return [];
  // 消えうるかは窓の候補と同じ数え (削減は外れを付きうる段に差し替えた結果も、S-27d の頭の 1 本)
  const gone = goneOf(data, before, h.currency, h.omens, aimedList(data, doc, prev), goalCut(data, doc));
  if (!gone) return [];
  const mods = [...before.prefixes, ...before.suffixes].filter((m) => gone.has(m.modId)), o = aimOpts(data);
  return [...prev].filter((id) => { const g = contentAims(data, doc).find((a) => markOf(doc, a) === id), ts = g ? targetsOf(data, [g]) : null; return !mods.some((m) => m.modId === id || (ts && isAimMod(m, ts, o))); });
}
/**
 * (S-27d・S-33n5 ①、オーナー 12-02 夜「２そろえるで」) 光のお告げの消去 (tree-keep の isLightAnnul) は残したい MOD の決まりを当てない: この手で消えうる冒涜 MOD の印を
 * 手の残したい MOD と打つ前の印の両方から落とす = 印ありの冒涜 MOD が消えても「外れが消えた」。消えない MOD の印はそのまま (outsideAimed)。光でない手は渡した物をそのまま返す
 */
export function lightKept(data: PatchData, doc: TreeDoc, h: Hand | null | undefined, before: StageItem, aimed: ReadonlySet<string> | null | undefined): { h: Hand | null | undefined; aimed: ReadonlySet<string> | null | undefined } {
  if (!h || !isLightAnnul(data, h, before)) return { h, aimed };
  const all = new Set([...(aimed ?? []), ...(h.keep ?? []).map((a) => markOf(doc, a))]);
  if (!goneOf(data, before, h.currency, h.omens, aimedList(data, doc, all), goalCut(data, doc))) return { h, aimed };
  const stay = new Set(outsideAimed(data, doc, h, all, before));
  return { h: h.keep ? { ...h, keep: h.keep.filter((a) => stay.has(markOf(doc, a))) } : h, aimed: aimed ? new Set([...aimed].filter((id) => stay.has(id))) : aimed };
}
/**
 * 「いずれか」の当たりで付いた本の印 (S-10h2 ⑩、11-23): その本の札がもう印にある時 (① を消して ② が残った品に ② を ☑ して当たった、など) は、
 * 印に無い一番小さい番号の「いずれか」の札。印は札の組なので、同じ札を足しても付いた元素耐性が印に入らず、当たりの箱が外れ (残った本 + 外れ 1 つ) と
 * 同じ中身に見え、外れの人が自動の ↩ で当たりの箱に合わさった (11-22 やふやふの提出、デイリーの数えで 21 人が 2 本目の無い品で完成の箱へ)。無ければ undefined
 */
function eleFreeId(data: PatchData, doc: TreeDoc, a: Aim, base: ReadonlySet<string>): string | undefined {
  if (!a.anyEle || a.eleOne || !base.has(markOf(doc, a))) return undefined;
  return contentAims(data, doc).filter((g) => g.anyEle && !g.eleOne).sort((x, y) => x.anyEle! - y.anyEle!).map((g) => markOf(doc, g)).find((id) => !base.has(id));
}
/** 箱 boxId に着いた時の ☑ (prev = 着く前、item = 着いた時のアイテム、before = 打つ前のアイテム。打たずに着いた時は無し) */
export function nextAimed(data: PatchData, doc: TreeDoc, prev: ReadonlySet<string>, boxId: string, item: StageItem, before?: StageItem | null): ReadonlySet<string> {
  const b = doc.boxes[boxId];
  // ヒネコラのハズレ (打たない、S-39) の箱は手を使わないので印も前のまま
  if (!b || b.seen) return prev;
  // 消える手 (カオス・パーフェクトエッセンス・骨) の残したい MOD も消去と同じ (S-27d)
  // パーフェクトエッセンスも例外にせず同じ: ☑ しなかった元の MOD は印なし (S-33n3 ①・S-33n5 ①、⑦ R3)
  const keep = keepHeld(doc, keepCut(doc, b) ?? keptAimsOf(data, doc, b.parent ? doc.boxes[b.parent]?.hand : null), before && goalsOn(data, doc, before)); // (hand C2b、スイッチ keepHeldMark) 打つ前に付いていた札だけ
  // 消去の後も ✦ の印の狙いは残る (消去では消えない。S-28b2: 前は全部消えてよい消去の後に ✦ まで外れに数え、✦ だけの箱がスタートと別の中身になった、木 oWkFcwYX の b8)
  // 残したい MOD を聞く手の後は、候補なのに ☑ しなかった MOD は付け方に関わらず外れ (途中の狙い = エッセンスも。S-27e の基本動作 1 本、11-07。
  // 前はカオス・骨の後だけ途中の狙いを残した = midKept)。候補の外 (お告げで触らない側) は outsideAimed で残る
  const ph = b.parent ? doc.boxes[b.parent]?.hand : null, base = new Set(keep ? [...[...keep, ...fractureMarks(doc)].map((a) => markOf(doc, a)), ...outsideAimed(data, doc, ph, prev, before), ...(before && isWhittleHand(ph) && lvPart(doc.boxes[b.parent!]?.junkKey) === "lo" ? whittleAimed(data, doc, ph, prev, before) : [])] : prev); // (S-27e2、revealKeep) 「低い」の枠の削減で消えない狙い (whittleAimed の自動の残し) も残す。枠の無い箱は人ごとの外れの段で ☑ が変わるので候補の外 (outsideAimed) だけ (↩ で戻った人が止まった、11-29)
  if (b.out === "hit" && b.aim) for (const a of [...boxAims(b), ...(b.anyOf ?? [])]) base.add((ph && effectOf(ph.currency) === "fracture" ? undefined : eleFreeId(data, doc, a, base)) ?? markOf(doc, a)); // フラクチャーの当たりは MOD が増えないので ⑩ の空き番号を使わない (要望 c2f5c5fd)
  // 「2 つとも付いた」の当たりの箱 (鍵 a:、hand C8) は付いた組の狙いを全部 ☑ (前は箱の狙い 1 つだけで、もう 1 つがカードで「外れ MOD」と出た、11-10 猿 /r/bI798yYJ b4)。
  // 鍵は保存した箱と合わせるため modId のまま (「いずれか」は借りた元素) なので、読む時に印へ (keyMarkOf)
  if (b.out === "hit") for (const id of bothOf(b.junkKey)) base.add(keyMarkOf(doc, id, b));
  // 狙いが消えた・狙いが付いた の箱は付いた狙いも ☑ (S-27d、ズレ 9)
  if (b.out === "lost") for (const id of gotOf(b.junkKey)) base.add(keyMarkOf(doc, id));
  // 偶然付いた狙いの箱 (鍵 o:、hand C6) も付いた狙いを ☑ (鍵の札は「いずれか」の番号を持つ)
  if (ODD_OUTS.has(b.out)) for (const a of oddAimsOf(b.junkKey)) base.add(markOf(doc, a));
  // 木の手のエッセンス / 合金で付けた完成形に無い MOD は、付いた時に名前の印 (カードで名前のまま、hand G2)。外れるのは後の残したい MOD の窓で選ばれなかった時だけ (上の keep)。
  // 11-08 オーナー「エッセンスと合金 一度付けた奴で名前がハズレＭＯＤになるのは残すを選択しなかった場合とかどうかね」
  // (スイッチ essKeep) ブリーチのエッセンス (鍵に modId が無い) も付けた MOD に名前の印 (essenceModsOf)
  const es = essenceModsOf(data, b.parent ? doc.boxes[b.parent]?.hand?.currency : undefined);
  if (es.length) for (const a of midAims(data, doc)) if (es.some((e) => sameAimMod(data, a, { modId: e, tier: 99 }))) base.add(markOf(doc, a));
  // 耐性のフラックスで狙いの MOD を変えた先も狙い (S-31h)。(スイッチ fixedCarry、hand E0b) 変わった先の候補に木の中身の狙い (冒涜で ☑ した「いずれか」の火・冷気・雷など) も入れる
  if (fluxOn(b.parent ? doc.boxes[b.parent]?.hand?.currency : undefined)) for (const id of fluxAimed(data, doc, prev, before, item, fixedCarryOn() ? contentAims(data, doc) : undefined)) base.add(id);
  const on = goalsOn(data, doc, item);
  return new Set([...base].filter((id) => on.has(id)));
}
/**
 * アイテムの中身の鍵 (名前の印の組 # 体 # 品質)。名前の印 (aimed) = 箱のカードで名前で出る MOD: ☑ した完成形の狙い・置き石・木の手で付けたエッセンス / 合金
 * (付いた時に印が付き、残したい MOD の窓で選ばれなければ外れる。nextAimed)。印の無い MOD は外れで、外れは側ごとの数だけ (種類は見ない)。
 * カードの札 (tree-row-tags) も同じ印を見るので、カードの名前が同じなら同じ枠 (S-60、11-08 オーナー「名前一致で枠を決めるって感じがまるいか？」
 * 「名前ありだけどハズレMOD扱いにしようが、途中のエッセンス付与で狙いMODとしてみようが、枠おなじなんだからあわせるべきじゃろ」。前はエッセンスを付けた所では外れ、
 * 残したい MOD に選んだ後は狙いと数え、同じ MOD の 10 段目と 13 段目が別の枠になった)。
 * 体 (bodyOf) の外れは印の札での外れの式 1 本 (tree-miss の isMissMod。同じ文の別 modId も当たり = 印の札と外れの両方には数えない)
 */
export function contentOf(data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string>, eleJunk = false): string {
  const c = contentParts(data, doc, it, aimed, eleJunk);
  // 狙いとして発現した冒涜の MOD の数 (#a。骨の手のある箱と比べる時だけ見る = 冒涜の MOD は 1 品 1 つ E-60。外れの冒涜は #d)
  const da = [...it.prefixes, ...it.suffixes].filter((m) => m.desecrated && !m.unrevealed && !m.fractured && !isMissMod(m, c.miss, it)).length;
  // 完成形と同じ MOD の置き石は完成形の狙いと同じ印 (名前と側・冒涜で付いたか「印@冒」で分ける、S-33n4。前の別の札 #s は ⑦ R8 でやめた)
  return `${[...c.keys].sort().join(",")}${frameOf(it)}#${junkOne(c.body)}#a${da}`;
}
/** 中身の鍵の部分 (keys = 印の札、miss = 印の札での外れの式の相手、body = 体)。contentOf と止まりの文 (contentDiff) が同じ物を使う */
// eleJunk = 体の外れの数えで「いずれか」の札を使わない (一般の火・冷気・雷耐性は全部外れの数に入る。付いている本数は keys の n 番で見る)。
// 精査の混ざり (tree-frame の bestOf) だけが使う: 狙い無しの手で 2 つ目の元素耐性が付いた人 (外れに数えない、S-10h ③) と外れが付いた人を同じ形と見る
export function contentParts(data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string>, eleJunk = false): { keys: Set<string>; miss: MissAims; body: string } {
  // 完成形と同じ MOD の置き石もほかのネームドと同じ: 印ありは名前の印、印なしは外れ (S-33n3・S-33n4、⑦ R8)
  const goals = aimedAims(data, doc, aimed), opts = aimOpts(data), miss = missAims(data, goals);
  const keys = new Set<string>(), dupN = new Map<string, number>(); // (S-60・hand D14) 同じ名前の印の MOD が 2 つ以上なら「印×2」も鍵に (1 つと 2 つは別の中身)
  for (const m of [...it.prefixes, ...it.suffixes]) { const g = goals.find((a) => !a.anyEle && isAimMod(m, targetsOf(data, [heldGoal(a, it)]), opts)); if (g) { const mk = markOf(doc, g); if (keys.has(mk) && !m.unrevealed) { const n = (dupN.get(mk) ?? 1) + 1; dupN.set(mk, n); keys.add(`${mk}×${n}`); } keys.add(mk); } const w = g && !m.fractured && !m.unrevealed ? (m.desecrated ? "冒" : m.crafted || craftedKindOf(data, m) ? "E" : "") : ""; if (w) keys.add(`${markOf(doc, g!)}@${w}`); if (g && m.abyssMark) keys.add(`${markOf(doc, g)}@${m.side === "prefix" ? "p" : "s"}`); } // (S-60) 名前の印のうちアビサルロードの紋章だけはどちらの側にも付く (E-52) ので「印@p」「印@s」も入れる = 側違いは別の中身 (r/P0faWp98)。(スイッチ wayJoin、S-60e) 名前の印の MOD が冒涜・エッセンス / 合金で付いたら「印@冒」「印@E」も入れる = どの MOD が冒涜で付いたかが違えば別の中身 (オーナー 11-25「冒涜絡むと違う箱判定でいいのでは」)
  // いずれかの元素耐性の n 番は、当たる元素耐性が n 個ある時だけ (S-10h ②。MOD ごとに 1 番目の札へ寄せると 2 番が鍵に入らなかった)
  // (スイッチ eleNoMark、S-10h2 ⑥・決め 4) 番号は結び (eleClaimOf、前の品の番号の印を先に見る) で取った本 = ① が消えて ② が残った箱と ② が消えて ① が残った箱は別の中身
  const claimed = eleNosOn(data, goals, it);
  for (const a of goals) if (a.anyEle && (claimed ? claimed.has(a.anyEle) : aimHeldOn(data, it, a, { sameText: true }))) keys.add(markOf(doc, a));
  // (S-33e3 ③) 人が選んだ狙いと同じ系統の外れの系統の印は中身の鍵に入れない: 外れの箱は外れ全部を 1 つで受ける (S-21) ので、入れると枠が見本の乱数で決まり、
  // 見本と違う人が止まり・保存→開き直しで木が変わった (R-06c、12-02)。名前を出すのは札だけ (tree-row-tags・tree-gone-tags)
  return { keys, miss, body: bodyOf(data, doc, it, eleJunk ? missAims(data, goals.filter((a) => !a.anyEle)) : miss) };
}
/** contentParts の ☑ の札 (aimed の付いた中身の狙い)。外れの付き方の鍵の数え (tree-way-key の wayFast、run F11 ⑥) が結果ごとに作り直さないように */
export const aimedGoalsOf = (data: PatchData, doc: TreeDoc, aimed: ReadonlySet<string>): Aim[] => aimedAims(data, doc, aimed);
/** contentParts の外れの札 (体の数えの札 = ☑ の札) と同じ物 */
export const contentMissOf = (data: PatchData, goals: readonly Aim[]): MissAims => missAims(data, goals);
/**
 * この人 (item・aimed) が箱 to の代表の品 (配置) と違う所の言葉 (止まりの文、S-64)。判定 (fitsItem) と同じ部品で比べ、違う狙い・外れは MOD の名前で出す。
 * 前は見本と人の側の数だけを出し、違いが側の数の外にあると「見本 (プレ 2・サフィ 1) と形の違う人 (プレ 2・サフィ 1)」になった (要望 b3956330)
 */
export function contentDiff(data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string>, to: string): string[] {
  const f = frameOfDoc(data, doc).frames.get(to);
  if (!f || f.note) return [];
  const a = contentParts(data, doc, it, aimed), b = contentParts(data, doc, f.item, f.aimed), opts = aimOpts(data), out: string[] = [];
  const aimText = (x: StageItem, id: string): string => { const g = contentAims(data, doc).find((y) => markOf(doc, y) === id.replace(/@[冒Eps]$/, "")), m = g && [...x.prefixes, ...x.suffixes].find((y) => isAimMod(y, targetsOf(data, [g]), opts)); return m ? (g.anyEle ? eleAnyText(modText(m), eleShown(g).anyEle, (doc.memoAims ?? []).filter((x) => x.anyEle).length) : modText(m)) : id; }; // 「いずれか」は元素を出さない (S-10h2 ④)
  for (const id of [...a.keys].sort()) if (!b.keys.has(id)) out.push(tr(`狙い「${aimText(it, id)}」が付いている`, `has the target "${aimText(it, id)}"`));
  for (const id of [...b.keys].sort()) if (!a.keys.has(id)) out.push(tr(`狙い「${aimText(f.item, id)}」が無い`, `lacks the target "${aimText(f.item, id)}"`));
  // 体 (bodyOf の `n.c.x.u|n.c.x.u|✦…|レアリティ`): 側ごと・付き方 (普通 / エッセンス・合金 / 冒涜の発現済み / 未発現) ごとの外れの数 (junkOne、sim-rules-box D2)。光のお告げ・骨 / エッセンスの手の箱へは末尾の冒涜 / クラフトの外れの数も (keyFor と同じ)
  const pa = a.body.split("|"), pb = b.body.split("|");
  // 名前を出す外れは体と同じ外れの式 (前は modId で見る写しで、同じ文の別 modId の狙いを外れの名前に出しえた)
  const isJunk = (m: StageMod): boolean => !m.fractured && !m.unrevealed && isMissMod(m, a.miss, it);
  (["prefix", "suffix"] as const).forEach((side, i) => {
    const [n = 0, c = 0, x = 0, u = 0] = (pa[i] ?? "").split(".").map(Number), [n2 = 0, c2 = 0, x2 = 0, u2 = 0] = (pb[i] ?? "").split(".").map(Number);
    const ja = side === "prefix" ? "プレ" : "サフィ";
    const names = (side === "prefix" ? it.prefixes : it.suffixes).filter(isJunk).map((m) => modText(m)).join(tr("・", ", "));
    if (n + c + x !== n2 + c2 + x2) out.push(tr(`${ja}の外れ ${n + c + x} (見本 ${n2 + c2 + x2})${names ? `: ${names}` : ""}`, `${n + c + x} ${side} miss (example ${n2 + c2 + x2})${names ? `: ${names}` : ""}`));
    else if (x !== x2) out.push(tr(`${ja}の冒涜の外れ ${x} (見本 ${x2})`, `${x} desecrated ${side} miss (example ${x2})`));
    else if (c !== c2) out.push(tr(`${ja}のエッセンスの外れ ${c} (見本 ${c2})`, `${c} essence ${side} miss (example ${c2})`));
    if (u !== u2) out.push(tr(`${ja}の未発現 ${u} (見本 ${u2})`, `${u} unrevealed ${side} (example ${u2})`));
  });
  if (pa[2] !== pb[2]) out.push(tr("フラクチャーの付き方が違う", "different fractured mods"));
  if (pa[3] !== pb[3]) out.push(tr("レアリティが違う", "different rarity"));
  // 枠 (frameOf を配置の鍵 frameKeyOf にした物 = エンチャント・刺さったルーン・予見済み。品質は見ない = S-60b)
  const [, , ea = ""] = frameKeyOf(frameOf(it)).split("~"), [, , eb = ""] = frameKeyOf(frameOf(f.item)).split("~");
  if (ea !== eb) out.push(tr("エンチャントが違う", "different enchantment"));
  const ra = runesOf(it), rb = runesOf(f.item), runeName = (s: string): string => (s ? s.split("+").map((en) => nameOfKey(`${RUNE_PREFIX}${en}`, it)).join(tr("・", ", ")) : tr("なし", "none"));
  if (ra !== rb) out.push(tr(`刺さったルーンが違う (${runeName(ra)} / 見本 ${runeName(rb)})`, `different runes (${runeName(ra)} / example ${runeName(rb)})`));
  if ((it.sockets ?? 0) !== (f.item.sockets ?? 0)) out.push(tr(`ソケット ${it.sockets ?? 0} (見本 ${f.item.sockets ?? 0})`, `${it.sockets ?? 0} sockets (example ${f.item.sockets ?? 0})`));
  if (!!it.foreseen !== !!f.item.foreseen) out.push(tr("予見済みかが違う", "foreseen differs"));
  return out;
}
/** 木の族 = 完成形の狙いと、木の手で付けるエッセンスの MOD の系統 (E-11a)。外れの印 (S-200 ② の (g)) で見る */
const FAMS = new WeakMap<PatchData, Map<string, ReadonlySet<string>>>();
export function treeFamilies(data: PatchData, doc: TreeDoc): ReadonlySet<string> {
  return onceHeld(FAMS_HELD, doc, () => familiesRaw(data, doc));
}
function familiesRaw(data: PatchData, doc: TreeDoc): ReadonlySet<string> {
  const ids = [...new Set([...(doc.memoAims ?? []).map((a) => a.modId), ...Object.values(doc.boxes).flatMap((b) => essenceModsOf(data, b.hand?.currency))])].sort();
  let m = FAMS.get(data);
  if (!m) FAMS.set(data, (m = new Map()));
  const k = ids.join(","), had = m.get(k);
  if (had) return had;
  const out = new Set(ids.flatMap((id) => { const md = data.mods.get(id); return md ? occupiedFamiliesOf(md) : []; }));
  if (m.size > 200) m.clear();
  m.set(k, out);
  return out;
}
/**
 * 外れの印 (S-200 ② の (g)、11-06 オーナー「3おけ」): 外れ MOD (狙いに数えない MOD) のうち、木の族を塞ぐ物の族。同じ系統の MOD は 1 品に 1 つ (E-11a) なので、
 * 塞いでいれば狙い・エッセンスが付かない。枠の比べ (contentOf) には入れない (外れは一律 S-60 のまま。入れると完成形より低い段の狙いの MOD を外れに持つだけで
 * 人と箱が合わなくなり、見張りの木 23 本中 17 本で止まりが増えた)。代表と印の違う枝を探して手を当て、打てない・当たらない所を木のチェックに出すのに使う (tree-frame)
 */
export function blockMarkOf(data: PatchData, doc: TreeDoc, it: StageItem, aimed: ReadonlySet<string>): string {
  const fams = treeFamilies(data, doc);
  if (!fams.size) return "";
  const famsOf = (m: StageMod): string[] => { const md = data.mods.get(m.modId); return md ? occupiedFamiliesOf(md).filter((f) => fams.has(f)) : []; };
  const near = [...it.prefixes, ...it.suffixes].filter((m) => !m.unrevealed && famsOf(m).length);
  if (!near.length) return "";
  let memo = MARKS.get(it);
  if (!memo) MARKS.set(it, (memo = new Map()));
  const mk = [...fams].sort().join(",") + "|" + [...aimed].sort().join(","), had = memo.get(mk);
  if (had !== undefined) return had;
  const miss = missAims(data, aimedAims(data, doc, aimed)), out = new Set<string>();
  for (const m of near) if (isMissMod(m, miss, it)) for (const f of famsOf(m)) out.add(f);
  const r = [...out].sort().join("+");
  memo.set(mk, r);
  return r;
}
/** 外れの印の覚え (品ごと) */
const MARKS = new WeakMap<StageItem, Map<string, string>>();
/**
 * 枠に入れるエンチャント・予見済み。全部同じ時だけ同じ枠 (S-60b)。品質 (値・カタリストの種類・カタリストの品質) は 11-08 から入れない (オーナー「品質はやっぱり無視だな。
 * 同じ箱リストにはいれないでおこう」「カタリストって絶対にしょくばい使うならそのカタリストで上書きする」。前は 11-04「品質も枠に入れて全部同じ時だけで」)。
 * 品質の欄 ~q0.. は配置の鍵 (tree-frame の frameKeyOf) と理由の文 (contentDiff) の並びのために空で残す
 * 品に刺さっているルーン (augments) は名前の組で入れる (順は見ない、11-05)。刺したルーンで確率・打てる手が変わるので別の状態 (11-07 オーナー「ルーンは手で付けたところとかでおｋ
 * ツリーはあくまでもゲーム仕様にして」= S-60e)。ルーンの MOD の印 (m.rune = コルの狩りを差すと混ざるマークスマンの MOD) は入れない (外れは何の MOD でも外れ。前は入れていて、
 * 外れがマークスマンの MOD の人だけ別の枠になって止まった = 要望 b3956330)。ソケットの数も入れる (ルーンの手は空きがあれば空きへ、無ければ左から置き換える = 空きの有る無しで結果が違う。ソケットを足すのは熟練工のオーブ、エンジンの applyRune)
 */
const frameOf = (it: StageItem): string => `~q0..~e${it.enchant?.id ?? ""}.${it.enchant2?.id ?? ""}~r${runesOf(it)}.${it.sockets ?? 0}${it.foreseen ? "~f" : ""}`; // 予見済み (ヒネコラ、S-39) も別の枠
/** 刺さっているルーンの名前の組 (順は見ない) */
const runesOf = (it: StageItem): string => (it.augments ?? []).map((a) => a.en).sort().join("+");
/**
 * 外れは名前で分けず、側ごと・付き方 (普通.エッセンス・合金.冒涜の発現済み.未発現) ごとの数を体にそのまま入れる (sim-rules-box D2・sim-rules-hand-table B4。前の「外れ.未発現 の 2 つに」は 12-03 に読み違いと分かった)。
 * 末尾の `#d<プレ>.<サフィ>` (冒涜の発現済み)・`#c` (クラフト) は光のお告げ・骨・エッセンスの手のある箱と比べる時だけ見る (ふだんは looseKey で落とす)
 */
function junkOne(body: string): string {
  const [p = "", s = "", ...rest] = body.split("|");
  const side = (v: string): [string, number, number] => { const [n = 0, c = 0, x = 0, u = 0] = v.split(".").map(Number); return [`${n}.${c}.${x}.${u}`, x, c]; }; // 外れも普通・エッセンス・冒涜の数を分けて見る
  const [pp, px, pc] = side(p), [ss, sx, sc] = side(s);
  return `${[pp, ss, ...rest].join("|")}#d${px}.${sx}#c${pc}.${sc}`;
}
/** (S-60d ②) 人にクラフト MOD の空きがあるか (アストリッドの創造性で枠が増えた人はクラフトの外れを持っていてもエッセンスを打てる、E-11h のエンジンの craftedSlot と同じ数え) */
const craftRoom = (it: StageItem): boolean => allMods(it).filter((m) => m.crafted).length < craftedLimitOf(it);
export { looseKey, failRuneFreeAt, runeFreeAt, needsDesecrated, needsBoneFree, aimCount } from "./tree-judge-keys";
import { runeCutAt, runesAt, keyAt, looseKey, needsDesecrated, needsBoneFree, aimCount } from "./tree-judge-keys";
/** クラフト MOD を付ける手 (エッセンス・液化した感情) の箱か (クラフト MOD は 1 品 1 つ E-11h。クラフト MOD の外れを持つ人は打てないので、その数も合わせる、S-60d) */
export const needsCrafted = (doc: TreeDoc, id: string): boolean => { const h = doc.boxes[id]?.hand; return !!h && (effectOf(h.currency) === "essence" || kindOf(h.currency) === "emotion"); };
/** 箱 to の手で比べる中身の鍵 (judgeMemo の keyFor と同じ。最終チェックの「中身の違う形の人が着く」も同じ比べ、run B3) */
export const keyForBox = (doc: TreeDoc, to: string, k: string): string => runesAt(doc, to, keyAt(k, needsDesecrated(doc, to), needsCrafted(doc, to), needsBoneFree(doc, to)));

/** 見本の ☑ (見本の item ごと、木を替えて見本が作り直されたら別の物) */
const AIMED = new WeakMap<StageItem, Map<string, ReadonlySet<string>>>(), aimedKey = (doc: TreeDoc, id: string): string => `${id}|${JSON.stringify([doc.memoAims ?? null, doc.eleAny ?? null])}`; // 見本の品は道の鍵で木をまたいで使い回す (run F11) が ☑ は完成形でも変わるので、箱と完成形の狙いで覚える (11-29、前の木の ☑ を引いて止まった)
/** 箱 id の seed 番目の見本の ☑ (始まりから見本の打ち方の順に) */
export function sampleAimed(data: PatchData, doc: TreeDoc, id: string, seed: number): ReadonlySet<string> {
  const s = sampleOf(data, doc, id, seed);
  let m = AIMED.get(s.item);
  const had = m?.get(aimedKey(doc, id));
  if (had) return had;
  const b = doc.boxes[id];
  const out = !b || b.out === "start" || !b.parent ? startAimed(data, doc, s.item) : nextAimed(data, doc, sampleAimed(data, doc, b.parent, seed), id, s.item, sampleOf(data, doc, b.parent, seed).item);
  if (!m) AIMED.set(s.item, (m = new Map()));
  m.set(aimedKey(doc, id), out);
  return out;
}
/** 見本を出す時の写し (値を揃えたカード、tree-fixed-values) → 元の見本 */
const COPY_OF = new WeakMap<StageItem, StageItem>();
/** copy は sample の写し (☑ は元の見本の物を引く) */
export const copyOfSample = (copy: StageItem, sample: StageItem): StageItem => { COPY_OF.set(copy, sample); return copy; };
/** 見本のアイテムの ☑ (sampleAimed で覚えた物。無ければ null)。カードの写しは元の見本で引く (前は引けずに道の当たりの組で数え、エッセンスの狙いが「外れ MOD」と出た、S-82。スイッチ boxShape) */
export const aimedOfSample = (doc: TreeDoc, id: string, item: StageItem): ReadonlySet<string> | null => AIMED.get(COPY_OF.get(item) ?? item)?.get(aimedKey(doc, id)) ?? null;
/**
 * カードの札が使う ☑。aimedOfSample は誰かが sampleAimed を呼んだ後しか引けない。組む間はつなぎを回さない (run A0) ので手を足した直後は誰も呼ばず、
 * 札が道の数え (heldSets) へ落ち、狙いが消えた箱の下のカードで残っている狙いが全部「外れ MOD」と出た (S-27e)。ここで見本の順に引く
 */
export function aimedOfCard(data: PatchData, doc: TreeDoc, id: string, item: StageItem): ReadonlySet<string> | null {
  // 判定と同じ ☑ = 配置の ☑ (S-200、箱の代表の品と同じ道で数える)。見本の道で数えると、残したい MOD の手の後で前の箱の ☑ が配置と食い違い、
  // お告げで触らない側の狙いがカードだけ「外れ MOD」と出た (11-07 カオス + 左側の抹消のお告げの打った後、S-27e)。画面の部品だけが呼ぶ (配置の計算の中では呼ばない)。
  // 枝の来ない箱 (nobranch) も配置の印 (その下の箱は配置から出すので、カードと下の箱が同じ印から)
  const f = frameOfDoc(data, doc).frames.get(id);
  if (f && (!f.note || f.note === "nobranch")) return f.aimed;
  const had = aimedOfSample(doc, id, item);
  if (had) return had;
  for (let seed = 1; seed <= SINGLE_SEEDS; seed++) { sampleAimed(data, doc, id, seed); const am = aimedOfSample(doc, id, item); if (am) return am; }
  return null;
}

export interface Judge {
  /** 箱の見本の中身 (見本ごとに違えば 2 つ以上。見本が作れない箱は null = 分からない) */
  contents(id: string): ReadonlySet<string> | null;
  /** 箱どうし: from と to の中身が同じ (両方分かって、見本の中身の組がそっくり同じ) */
  fitsBox(from: string, to: string): boolean;
  /** 人と箱: この人のアイテムの中身が to の見本の中身のどれかと同じ (to が分からない箱は合う扱い) */
  fitsItem(item: StageItem, aimed: ReadonlySet<string>, to: string): boolean;
  /**
   * 狙いが消えた箱 to へ枝で着いた人: どの狙いが消えたかは見ず、☑ の狙いの数と体・枠が同じなら同じ箱 (箱の鍵 = 狙いが消えた + 側の増減・未発現。
   * 付く MOD の決まっていない骨・カオスは「狙いが消えた」1 箱 = オーナーの決め。前は中身の比べで消えた狙いの違う人が止まった = bone3、11-07 エミュでの枝の確かめ)
   */
  fitsLost(item: StageItem, aimed: ReadonlySet<string>, to: string): boolean;
  /** 中身が item と同じ箱 (手のある箱・完成 / 失敗の箱。浅い段・先に作った箱から。ok で更に絞る) */
  boxesOf(item: StageItem, aimed: ReadonlySet<string>, ok?: (id: string) => boolean): string[];
  /** 中身が item と同じ、決め (手・戻り・完成 / 失敗・分かれ目) の無い箱 (浅い段・先に作った箱から。S-64) */
  openOf(item: StageItem, aimed: ReadonlySet<string>): string[];
  /** 箱の見本ごとの ☑ で付いた狙い (作れない見本は入れない) */
  aimedOf(id: string): ReadonlySet<string>[];
  /** 箱の見本に消せる (✦ でない) ☑ の狙いがあるか (「狙いが消えた」の箱を作るか、setHand) */
  holdsAim(id: string): boolean;
  /** 箱の見本が全部、完成の狙いを ☑ で持っているか (スマホの自動の完成 S-91) */
  holdsAll(id: string): boolean;
  /** 箱の見本の品が完成形の狙いを全部持つか (☑ の印は見ない。狙いが消えた・外れの箱の「完成にする」、S-54 ②) */
  fillsGoal(id: string): boolean;
  /** 箱の見本にカタリストの品質が入っているか (品質を上げた後、S-31b) */
  afterQuality(id: string): boolean;
  /** (S-51d、スイッチ catBack) 箱の見本が全部、カタリスト currency を打ち直しても変わらない (同じ種類で品質が上限) か品質を使い切った (0) か。挟むカタリストを自動の ↩ の邪魔にしない */
  catSkip?(id: string, currency: string): boolean;
  /** from の代表の品に to の手が打てるか (自動の ↩ の先を選ぶ時。枠の比べ fitsBox は手を見ないまま。11-11 骨の発現の後の外れが骨の箱へ戻って打てなかった) */
  playsAt(from: string, to: string): boolean;
  /** 箱どうし: ✦ で固定された狙いの MOD だけが違い、ほかの中身は同じ (スイッチ fracSplit で分けた合流の写し、S-11b) */
  fracOnly(from: string, to: string): boolean;
  /** 札 aims のうち箱の代表の品に付いている物の印 (完成形の狙いの goalsOn か、札そのものが品に付いている。見本が作れない箱は null)。手を合流先へ移す時の残したい MOD の合わせ (end D4b。完成形の狙いでない耐性を残す消去も残す、r/s0hIXAlm 10 段目) */
  heldAt(id: string, aims: readonly Aim[]): ReadonlySet<string> | null;
}

/** 中身を作る途中で止めた印 (judgeMemo の fullUntil) */
const REJECTED = Symbol("rejected");

export function judgeMemo(data: PatchData, doc: TreeDoc): Judge {
  const memo = new Map<string, ReadonlySet<string> | null>(), looseMemo = new Map<string, ReadonlySet<string> | null>();
  // 配置で比べる (S-200 段階 2): 箱の中身 = 代表の品 1 個の枠、見本は代表の品だけ (打ち直さない)。出せない箱 (note) は作れない見本と同じ
  const fr = frameOfDoc(data, doc);
  /** 人の中身の鍵 (品質の % を抜く) */
  const own = frameKeyOf;
  const frameAt = (id: string): Frame | null => { const f = fr.frames.get(id); return f && !f.note ? f : null; }, bq = (it: StageItem | undefined, to: string): boolean => breachQualityFits(doc, to, it, frameAt(to)?.item);
  /** 代表の品の ☑ */
  const aimedAt = (id: string): ReadonlySet<string> => frameAt(id)?.aimed ?? new Set();
  /**
   * 低ティアの道の鍵 (lt:<A>) = 低ティアの箱か、低ティアの箱の下で代表の品がまだ低い段の A を持つ箱。ほかの箱は null (S-33g ⑧)。
   * 1 段下 (低ティアの箱に消去を打ってサフィが消えた箱) が普通の外れの道の箱と同じ枠になり、外れの人が低ティアの道へ ↩ した (11-16 ベルトの b14 → b9)
   */
  const ltMemo = new Map<string, string | null>();
  const ltOf = (id: string): string | null => {
    if (!ltMemo.has(id)) ltMemo.set(id, pathMarkOf(doc, id, isLowTierBox, (b) => { const a = lowTierAimOf(doc, b, true), f = frameAt(id); /* 狙いは親の手の当たりの箱から先に (箱の名前と同じ。デイリーの写しの札で完成形の modId が違う木 = ごめんねさんの木、S-33g ⑨) */ return !!(a && f && holdsLowTier(data, f.item, a)); }));
    return ltMemo.get(id)!;
  };
  /**
   * 「打てない」の道の鍵 (ec:<E>、S-33e2 ⑧) = 「打てない」の箱か、その下で代表の品がまだ E を打てない (同じ系統の MOD が残る、エンジンの E-56) 箱。ほかは null。
   * 低ティアの道 (ltOf) と同じ受け継ぎ。前はその箱だけを守り、下に手を置いた結果 (創造性など、同じ系統の MOD は残る) が外れの道の箱へ自動の ↩ でまとまり、消す手を組めなかった (要望 c3f65d08)
   */
  const ecMemo = new Map<string, string | null>();
  const ecOf = (id: string): string | null => {
    if (!ecMemo.has(id)) ecMemo.set(id, pathMarkOf(doc, id, isClashBox, (b) => { const e = clashEssOf(b.junkKey), f = frameAt(id); return !!(e && f && clashOn(data, f.item, e)); }));
    return ecMemo.get(id)!;
  };
  /** (S-33e2 ⑧、12-02) 人の行き先も印を見る: 「打てない」の道の箱へは塞ぐ MOD が残る人だけ (エンジンの E-56 = clashOn) */
  const ecFits = (item: StageItem, to: string): boolean => { const e = clashEssOf(ecOf(to) ?? undefined); return !e || clashOn(data, item, e); };
  /** 箱の作れる見本 (代表の品 1 つ) */
  const samples = (id: string): Array<{ seed: number; item: StageItem }> => { const f = frameAt(id); return f ? [{ seed: 1, item: f.item }] : []; };
  /** 箱の中身 (ふだんの比べ = 冒涜の発現済みの数を落とす。光のお告げの手のある箱と比べる時は full) */
  const contents = (id: string): ReadonlySet<string> | null => {
    if (looseMemo.has(id)) return looseMemo.get(id)!;
    const f = full(id), out = f ? new Set([...f].map(looseKey)) : null;
    looseMemo.set(id, out);
    return out;
  };
  /** to と比べる中身 (to が光のお告げの手のある箱なら冒涜の発現済みの数も) */
  // room = 人にクラフト MOD の空きがある (S-60d ②): エッセンスの手の箱へもエッセンスの外れの数を見ない (打てるので分けない)
  const keyFor = (to: string, k: string, room = false): string => runesAt(doc, to, keyAt(k, needsDesecrated(doc, to), needsCrafted(doc, to) && !room, needsBoneFree(doc, to)));
  const setFor = (to: string, id: string, room = false): ReadonlySet<string> | null => {
    const d = needsDesecrated(doc, to), c = needsCrafted(doc, to) && !room, a = needsBoneFree(doc, to), r = runeCutAt(doc, to);
    if (!d && !c) { const s = contents(id); return s && r ? new Set([...s].map(r)) : s; }
    const f = full(id);
    return f ? new Set([...f].map((k) => runesAt(doc, to, keyAt(k, d, c, a)))) : null;
  };
  /** 箱の中身 (代表の品の枠 1 つ)。stop を渡すと、その中身で stop が真なら REJECTED を返す (覚えない、run F11 ⑲) */
  const fullUntil = (id: string, stop?: (k: string) => boolean): ReadonlySet<string> | null | typeof REJECTED => {
    if (memo.has(id)) return memo.get(id)!;
    const f = frameAt(id), out = f ? new Set([f.key]) : null;
    if (f && stop?.(f.key)) return REJECTED;
    memo.set(id, out);
    return out;
  };
  const full = (id: string): ReadonlySet<string> | null => fullUntil(id) as ReadonlySet<string> | null;
  let order: string[] | null = null;
  // 並びは木の並び (S-50e の足し、tree-order。前は段と箱の番号で、開き直すと回す人の移り先が入れ替わりえた)
  const targets = (): string[] => (order ??= Object.values(doc.boxes).filter((b) => !!b.hand || !!b.done).map((b) => b.id).sort(treeOrder(doc)));
  // 削減の手前の枠 (S-65c、鍵 l:): 中身の比べは MOD レベルを見ないので、枠の組 (外れの MOD レベルが低い・同じ・高い) は箱の鍵と人の品で別に見る
  const lvOf = (id: string): string | null => lvPart(doc.boxes[id]?.junkKey);
  // 比べるのは枠の削減の手のお告げで消える側の MOD だけ (tree-whittle-pre と同じ)
  // 削減の手は枠の組の手 (手の無い兄弟の枠も、tree-whittle-scene の frameHandOf)
  // 答えは品・☑・枠で決まるので、この判定の 1 回の中は覚える (配置 fr と同じく木を変えない間。削減の木の整理が同じ箱数の木の約 3 倍だった、12-04 chaos-cut #6)
  const lvMemo = new Map<unknown, WeakMap<StageItem, WeakMap<ReadonlySet<string>, string | null>>>();
  const lvFits = (item: StageItem, aimed: ReadonlySet<string>, to: string): boolean => { const c = lvOf(to); if (!c) return true; const h = frameHandOf(doc, to); let a = lvMemo.get(h); if (!a) lvMemo.set(h, (a = new WeakMap())); let b = a.get(item); if (!b) a.set(item, (b = new WeakMap())); let r = b.get(aimed); if (r === undefined) { const w = whittleCompare(data, doc, h, aimed, item); b.set(aimed, (r = lvClassOf(item, w.miss, w.side))); } return r === c; };
  return {
    contents,
    playsAt(from, to) {
      // 打てるかは手の窓・棚と同じ 1 本 (tree-hand-block の handBlockOn、S-60f・S-190d 11-17)。前はエンジンで 1 回打つだけで、確定フラクチャー・木のフラクチャー 1 回・予見・フラックス・触媒のお告げの品質を見なかった
      const h = doc.boxes[to]?.hand, f = h ? frameAt(from) : null;
      if (!h || !f || f.note) return true;
      return !handBlockOn(data, doc, from, f.item, h, null);
    },
    fitsBox(from, to) {
      // 箱どうしは枠 (配置) だけで比べる。to に置いた手 (触媒のお告げ・カタリストの n %・光のお告げ・骨・エッセンス) は見ない
      // (11-06 オーナー「同じ枠判定は見るところは枠だけでええからなその後のカレンシーは見なくていいから」、S-60c・S-60d の箱どうしの所を外した)
      if (from === to || !doc.boxes[from] || !doc.boxes[to]) return false;
      // (S-33g ⑧) 低ティアの箱と違う箱 (普通の外れ・別の狙いの低ティア) は箱どうしでは同じ枠にしない = 自動の ↩・まとめの相手にしない。
      // 中身の鍵は低い段の A を外れ 1 つと数えるので同じに見えるが、低ティアの人は以後 A が付かない。人の行き先 (fitsItem) は変えない (11-16 オーナー「両方Ａで」)
      // (S-33e2 ⑧) 「<エッセンス> が打てない」の箱 (S-33e2、鍵 ec:) も同じ: 中身の鍵は同じ系統の外れ 1 つを外れ 1 つと数えるので、人が手を置いたその箱 (消去など) が普通の箱と同じ枠に見え、エッセンスの手の箱 (理想手) が ↩ に畳まれて下ごと消えた (要望 12-01 14:34Z)
      if (ecOf(from) !== ecOf(to)) return false;
      if (ltOf(from) !== ltOf(to) || !bq(frameAt(from)?.item, to)) return false; // ブリーチの手の箱へは品質が上限を超えているかも見る (S-60b のブリーチの例外)
      const lf = lvOf(from), lt = lvOf(to);
      if (lf !== lt) {
        // 削減の手前の枠 (l:) を持たない箱 (削減を打った後など) は中身 (名前の印は ☑ どおり) が同じなら枠へ戻る (S-65c ⑩、11-10 オーナー「おｋ」。前は札で比べ、中身が全部同じでも枠に戻れず
        // 人が削減の枠を足し続けた = 要望 0b039a19)。戻り先は外れの MOD レベルの組が合う枠か、組の頭 (削減の手を持つ枠)。回す人は着いた所で lvFits が枠へ分ける
        const f = lf || !lt ? null : frameAt(from);
        if (!f || (!lvFits(f.item, f.aimed, to) && !isWhittleHand(doc.boxes[to]!.hand))) return false;
      }
      // to の中身に無い中身が from の見本に出たら、from の中身を作り切らずに違う枠 (同じ枠を探す自動の ↩ は、ほとんどの候補と最初の見本で違う。run F11 ⑲)
      // 失敗の箱へは刺さったルーンの組を見ずに比べる
      const rf = runeCutAt(doc, to), strip = (s: ReadonlySet<string> | null): ReadonlySet<string> | null => (s && rf ? new Set([...s].map(rf)) : s);
      const b = strip(contents(to));
      if (!b) return false;
      if (fullUntil(from, (k) => !b.has(rf ? rf(looseKey(k)) : looseKey(k))) === REJECTED) return false;
      const a = strip(contents(from));
      return !!a && a.size === b.size && [...a].every((k) => b.has(k));
    },
    fracOnly(from, to) {
      // ✦ で固定された狙いの MOD だけが違う (スイッチ fracSplit、S-11b): 両方分かり、✦ を数に戻すと同じ中身で、そのままでは違う
      if (from === to || !doc.boxes[from] || !doc.boxes[to] || lvOf(from) !== lvOf(to)) return false;
      const a = contents(from), b = contents(to);
      if (!a || !b || a.size !== b.size || [...a].every((k) => b.has(k))) return false;
      const bc = new Set([...b].map(fracCountKey));
      return [...a].every((k) => bc.has(fracCountKey(k)));
    },
    fitsItem(item, aimed, to) {
      const m = craftRoom(item), b = setFor(to, to, m);
      return (!b || b.has(keyFor(to, own(contentOf(data, doc, item, aimed)), m))) && lvFits(item, aimed, to) && bq(item, to) && ecFits(item, to);
    },
    fitsLost(item, aimed, to) {
      const m = craftRoom(item), b = setFor(to, to, m);
      if (!lvFits(item, aimed, to) || !bq(item, to)) return false;
      if (!b) return true;
      const k = aimCount(keyFor(to, own(contentOf(data, doc, item, aimed)), m));
      return [...b].some((x) => aimCount(x) === k);
    },
    boxesOf(item, aimed, ok) {
      const k = own(contentOf(data, doc, item, aimed)), m = craftRoom(item);
      return targets().filter((id) => !!setFor(id, id, m)?.has(keyFor(id, k, m)) && lvFits(item, aimed, id) && bq(item, id) && ecFits(item, id) && (!ok || ok(id)));
    },
    openOf(item, aimed) {
      const k = own(contentOf(data, doc, item, aimed)), m = craftRoom(item);
      return Object.values(doc.boxes).filter((b) => b.id !== "start" && !b.hand && !b.back && !b.done && !b.split && !!setFor(b.id, b.id, m)?.has(keyFor(b.id, k, m)) && lvFits(item, aimed, b.id)).map((b) => b.id).sort(treeOrder(doc));
    },
    aimedOf: (id) => samples(id).map(() => aimedAt(id)),
    heldAt: (id, aims) => { const f = frameAt(id); if (!f) return null; const g = goalsOn(data, doc, f.item); return new Set(aims.filter((a) => g.has(markOf(doc, a)) || aimHeldOn(data, f.item, heldGoal(a, f.item), { sameText: true })).map((a) => markOf(doc, a))); },
    // 当たるかは外れの式 1 本 (☑ の完成形の狙い・☑ の置き石に当たる = 外れでない。同じ文の別 modId も持っている狙い。置き石も消えたら狙いが消えた = sim-rules-hand F13・G-02)
    holdsAim: (id) => { const am = aimedAt(id), miss = missAims(data, [...(doc.memoAims ?? []), ...placedAims(data, doc)].filter((g) => am.has(markOf(doc, g)))); return samples(id).some((s) => [...s.item.prefixes, ...s.item.suffixes].some((m) => !m.fractured && !isMissMod(m, miss, s.item))); },
    holdsAll(id) { const goals = judgeGoals(data, doc), ss = samples(id); return goals.length > 0 && ss.length > 0 && ss.every(() => { const am = aimedAt(id); return goals.every((g) => am.has(markOf(doc, g))); }); }, // 比べるのは完成形の見本の形 (フラックスで変えた後の狙い、S-31k ③)。スイッチの外は打った後だけ
    fillsGoal: (id) => samples(id).some((s) => goalFilled(data, doc, s.item)),
    afterQuality: (id) => samples(id).slice(0, 1).some((s) => !!s.item.qualityTag && (s.item.catalystQuality ?? s.item.quality ?? 0) > 0),
    catSkip: (id, cur) => { const ss = samples(id); return ss.length > 0 && ss.every((s) => catalystRoom(s.item, catalystTagOf(cur)).full || catalystOf(s.item).pct <= 0); },
  };
}
