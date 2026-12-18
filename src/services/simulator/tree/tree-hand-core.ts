/**
 * tree-hand-core.ts — 木の打ち方の組み合わせ (1 回分の手・打てるか・始めの形・打つ前後の比べ)。中身はエンジンの核の関数を呼ぶだけ
 * (2026-10-23 エンジンの for-sim から戻した。11-07 tree-sample.ts から分けた、1 ファイル 500 行まで)
 */
import { modIdSet, applyCurrency, baseSocketsOf, forceKey, freshItem, isCraftedSource, mulberry32, omenBlock, revealKey, revealOffers, sameAimTarget, unrevealedOf, useReason, type AimTarget, type PatchData, type StageApply, type StageItem, type StageMod } from "../../craft-stage/engine";
import { heldOn, junkOf, type AimDiffOpts, type TierAim } from "./tree-aim";
import { missAims } from "./tree-miss";
import { ECHO as ABYSSAL_ECHO_OMEN, isFortressHand, splitMark, splitOmens } from "./tree-hands";
import { REFORGE } from "../../craft-stage/apply-mark";
import { markReforgeBlock, markReforgeOutcomes, type StepOutcome } from "../sim-engine";
import { tr } from "../../../i18n/lang";
import { isRevealHand } from "./tree-veil";
import { aimTargetOf } from "./tree-ele-any";
import { newlyFractured } from "./tree-frac-pick";
import { sharesFamily } from "../../mods/mod-rules";

const targetOf = (data: PatchData, a: TierAim): AimTarget => aimTargetOf(data, a);
const modsOf = (item: StageItem): StageMod[] => [...item.prefixes, ...item.suffixes];

interface AimDiff<A extends TierAim = TierAim> {
  /** 前に無く後に付いている狙い (並びは aims のまま) */
  hits: A[];
  /** 前に付いていて後に無い狙い */
  lost: A[];
  /** 外れ (固定でも狙いでもない MOD) の数が減った */
  junkGone: boolean;
  /** 新しく ✦ (フラクチャー) になった MOD (無ければ null) と、それが当たる狙い */
  fractured: StageMod | null;
  fracturedHits: A[];
}

/** 1 手の前 (before) と後 (after) で狙いがどう変わったか */
export function aimDiff<A extends TierAim>(data: PatchData, before: StageItem, after: StageItem, aims: readonly A[], o: AimDiffOpts = {}): AimDiff<A> {
  const bm = modsOf(before), am = modsOf(after);
  const had = aims.filter((a) => heldOn(data, bm, a, o));
  const has = aims.filter((a) => heldOn(data, am, a, o));
  // 外れは外れの式 1 本 (tree-miss、いつも同じ文の別 modId も当たり)
  const miss = missAims(data, aims);
  const junk = (it: StageItem): number => { const j = junkOf(it, miss); return j.prefix.length + j.suffix.length; };
  const fractured = newlyFractured(before, after);
  return {
    hits: has.filter((a) => !had.includes(a)),
    lost: had.filter((a) => !has.includes(a)),
    junkGone: junk(after) < junk(before),
    fractured,
    fracturedHits: fractured ? aims.filter((a) => heldOn(data, [fractured], { ...a, anyEle: a.anyEle ? 1 : undefined, eleTiers: undefined } as TierAim, o)) : [], // 固定された 1 つが段を満たすか (割り当ての段の並びは渡さない)
  };
}

/** いずれかの元素耐性の札は番号も同じ時だけ同じ札 (1 番だけ付いた人が 2 番の箱に入らない、S-10h ②。エンジンの sameAimTarget は番号を見ない) */
const sameEleNo = (x: TierAim, a: TierAim): boolean => (x.anyEle ?? 0) === (a.anyEle ?? 0);
/** 札どうしが同じ MOD か (段は見ない、同じ文の別 modId も同じ) = エンジンの sameAimTarget (aimHits の sameText と同じ見方) */
export const sameAimMod = (data: PatchData, x: TierAim, a: TierAim): boolean => sameEleNo(x, a) && sameAimTarget(data, targetOf(data, x), targetOf(data, a));
/** 札どうしが同じ狙いか = 同じ MOD で段も同じ (エンジンの sameAimTarget の tier) */
export const sameAim = (data: PatchData, x: TierAim, a: TierAim): boolean => sameEleNo(x, a) && sameAimTarget(data, targetOf(data, x), targetOf(data, a), { tier: true });
/**
 * 発現の MOD m が、骨がこの手で消した MOD (gone) を取り戻すか (取り戻す物は発現で選ばない、box E4・hand F15。回す revealFirst と配置の tree-frame で 1 つ)。
 * (hand F15、12-08) 同じファミリー (エンジンの系統) も取り戻しに数える: 前は同じ MOD だけを見たので、右の死霊術で消えた完璧なエッセンスの
 * クリティカル倍率と同じファミリーの普通のクリティカル倍率を外れで選び、次のエッセンスが打てない箱へ流れた (r/Wy1d4AyF 18段D・20段H、オーナー 12-08「冒涜で選ぶ際は同一ファミリーを選ばない」)
 */
export const regains = (data: PatchData, gone: ReadonlyArray<{ modId: string }>, m: { modId: string }): boolean => gone.some((g) => sameAimMod(data, { modId: g.modId, tier: 99 }, { modId: m.modId, tier: 99 }) || sameFamily(data, g.modId, m.modId));
const sameFamily = (data: PatchData, x: string, y: string): boolean => { const a = data.mods.get(x), b = data.mods.get(y); return !!a && !!b && sharesFamily(a, b); };

/**
 * その手 (key + お告げ) がこのアイテムに打てない理由。打てるなら null。
 * - お告げ: 1 枚ずつ omenBlock。消せる物が無い側のお告げ・効かないお告げ (オーナー 10-22「進行不能」)
 * - 手そのもの: エンジンの useReason (クラフト台の棚の灰色と同じ判定。乱数で決まる物は打てる扱い、10-25 置き換え)
 */
export function canUse(data: PatchData, item: StageItem, key: string, omens: readonly string[] = []): string | null {
  const now = splitOmens(key, omens).now;
  // 後から打つ発現の手: エンジンの発現 (reveal:1、反響があれば引き直した組) が打てるか。revealFirst と同じ鍵
  if (isRevealHand(key)) return revealReason(data, item, now.includes(ABYSSAL_ECHO_OMEN));
  for (const o of now) { const why = omenBlock(data, item, key, now, o); if (why) return why; } // エミュと同じ判定 (「今は意味なし」も止める。前の「今は意味なしは掛けられる」は 11-06 撤回)
  return useReason(data, item, key, now);
}

interface HandSpec {
  /** 手に付けたお告げ (反響は tree-hands の splitOmens で発現の側へ) */
  omens?: readonly string[];
  /** 未発現が付いた時、そのまま発現まで打つ */
  reveal?: boolean;
  /** 発現で選ぶ手 (S-35) の ☑ に当たる MOD か。候補にあればそれを選ぶ (無ければ 1 つ目) */
  want?: (m: StageMod) => boolean;
  /** リフォージの手のリフォージ先 (Hand.marks、hand I1〜I3) */
  marks?: readonly string[];
}
interface HandResult extends StageApply {
  /** 手そのもので使ったお告げ (発現の前。発現の物は omensUsed) */
  handOmensUsed: string[];
  /** 反響を発現に使った */
  echoUsed: boolean;
}

/**
 * 発現 (魂の井戸) を打つ。want (発現で選ぶ手の ☑、S-35「☑ の物が選べたら当たり」) があれば、エンジンの候補 3 つ (revealOffers) に ☑ の MOD が出ればそれを選び、
 * 出なければ反響を掛けた手は引き直した 3 つから選ぶ (エンジンの reveal:N / reveal:N:reroll。窓の % = heldOdds の候補に出る確率と同じ数え)。どれにも無ければ 1 つ目。
 * want が無い手 (狙い無しの発現) は 1 つ目 (反響を掛けた手は引き直しの 1 つ目)。発現できなければ r のまま
 */
function revealFirst(data: PatchData, r: StageApply, rng: () => number, echo: boolean, want?: (m: StageMod) => boolean): StageApply {
  let n = 0, re = echo;
  // 候補は同じ種から引くので、見た候補と reveal:N の結果が一致する (エンジンの revealOffers の約束)
  const seed = Math.floor(rng() * 2 ** 31), at = (): (() => number) => mulberry32(seed);
  // 骨がこの手で消した MOD (r.removed) は発現の選びで取り戻さない (候補の 1 つ目がそれなら次。配置の tree-frame の outsOf も同じ)。取り戻すと「狙いが消えた人」が冒涜で付き直して
  // 外れの入れ替えの人と同じ外れの箱に入り、箱の中身が割れた (要望 1a08967b・eca16017・df857f7e、S-60e2。オーナー 12-02「一緒に直して」)
  const back = (m: StageMod): boolean => regains(data, r.removed, m), ok = want ? (m: StageMod): boolean => want(m) && !back(m) : null;
  let hit = false;
  if (ok || r.removed.length) {
    const off = revealOffers(data, r.item, at());
    const i = ok ? off.first.findIndex(ok) : -1, k = ok && i < 0 && echo ? off.reroll.findIndex(ok) : -1;
    if (i >= 0) { n = i; re = false; hit = true; } else if (k >= 0) { n = k; hit = true; }
    if (!hit) { const l = re ? off.reroll : off.first, j = l.findIndex((m) => !back(m)); if (j > 0) n = j; }
  }
  const x = re ? applyCurrency(data, r.item, revealKey(n + 1, true), at(), [ABYSSAL_ECHO_OMEN]) : applyCurrency(data, r.item, revealKey(n + 1), at());
  return x.applied ? { ...x, added: [...r.added, ...x.added], removed: [...r.removed, ...x.removed] } : r;
}
/** 発現が打てない理由 (エンジンの useReason。打てるなら null) */
const revealReason = (data: PatchData, item: StageItem, echo: boolean): string | null =>
  echo ? useReason(data, item, revealKey(1, true), [ABYSSAL_ECHO_OMEN]) : useReason(data, item, revealKey(1));

/** 手を 1 回打つ (エンジンの applyCurrency を 1 回、骨の後は発現まで) */
export function applyHand(data: PatchData, item: StageItem, key: string, rng: () => number, spec: HandSpec = {}): HandResult {
  const { now, reveal } = splitOmens(key, spec.omens ?? []);
  // 後から打つ発現の手。反響はこの手のお告げ。打てるかは canUse と同じエンジンの発現
  if (isRevealHand(key)) {
    const echo = now.includes(ABYSSAL_ECHO_OMEN), why = revealReason(data, item, echo);
    if (why) return { applied: false, item, added: [], removed: [], reason: why, handOmensUsed: [], echoUsed: false };
    return { ...revealFirst(data, { applied: true, item, added: [], removed: [] }, rng, echo, spec.want), handOmensUsed: [], echoUsed: echo };
  }
  if (isFortressHand(key)) return { ...applyReforgeHand(data, item, key, rng, spec.marks ?? []), handOmensUsed: [], echoUsed: false };
  const r = applyCurrency(data, item, key, rng, now);
  const base = { handOmensUsed: r.omensUsed ?? [] };
  if (!r.applied || !unrevealedOf(r.item) || !spec.reveal) return { ...r, ...base, echoUsed: false };
  const echo = reveal.includes(ABYSSAL_ECHO_OMEN);
  return { ...revealFirst(data, r, rng, echo, spec.want), ...base, echoUsed: echo };
}

/**
 * リフォージの手 (hand I1): 城塞の素材をリフォージ先ごとに打ち (エンジンの applyCurrency + hint.remove、MOD の id か系統はエンジンが引く)、最後にリフォージ (鍵 reforge) を 1 回。
 * 打てるか・結果はエンジンだけ (E-43・hand I0、打てない訳はジン部長の markReforgeBlock)。どこかで打てなければ品は打つ前のまま
 */
export function applyReforgeHand(data: PatchData, item: StageItem, key: string, rng: () => number, marks: readonly string[]): StageApply {
  marks = junkFirst(item, marks); // 木を持たない口 (打てるかの見張り) は外れの印を側の先頭の MOD に (木を持つ入口は tree-reforge の reforgeHandOn で先に直す)
  const why = reforgeBlockOf(data, item, key, marks); // 混ぜた手 (fortressMix) は素材を印ごとに渡す
  if (why) return { applied: false, item, added: [], removed: [], reason: why };
  let cur = item;
  for (const mk of marks) { const [t, by] = splitMark(mk), x = applyCurrency(data, cur, by ?? key, rng, [], { remove: t }); if (!x.applied) return { ...x, item }; cur = x.item; }
  const r = applyCurrency(data, cur, REFORGE, rng);
  return r.applied ? r : { ...r, item };
}

/** 混ぜた手の印 (手の素材と違う素材、tree-hands の splitMark) */
const isMixMark = (k: string): boolean => splitMark(k)[1] != null;
/** リフォージ先 → [印を付ける MOD の id, 印ごとの素材] (混ぜた手の @mark: を外し、無い印は手の素材) */
const splitTargets = (key: string, targets: readonly string[]): [string[], string[]] => [targets.map((t) => splitMark(t)[0]), targets.map((t) => splitMark(t)[1] ?? key)];
/** リフォージの手の行き先の一覧 (ジン部長の markReforgeOutcomes。混ぜた手 fortressMix は素材を印ごとに渡す = b4da2092f の口) */
// 同じ品・手・リフォージ先の一覧は覚えて使う (手を置く時の結果の一覧 reforgeOuts と枠の outsOf が同じ数え上げを 2 回していた。
// 置いた瞬間に 1.8 秒固まった、オーナーの要望 538c296b 12-18)。呼ぶ側は一覧を書き換えない (filter・map だけ)
const REFORGE_MEMO = new WeakMap<PatchData, WeakMap<StageItem, Map<string, StepOutcome[] | null | "tooMany">>>();
export function reforgeOutcomesOf(data: PatchData, item: StageItem, key: string, targets: readonly string[]): StepOutcome[] | null | "tooMany" {
  let byItem = REFORGE_MEMO.get(data);
  if (!byItem) REFORGE_MEMO.set(data, (byItem = new WeakMap()));
  let m = byItem.get(item);
  if (!m) byItem.set(item, (m = new Map()));
  const k = `${key}|${targets.join(",")}`, got = m.get(k);
  if (got !== undefined) return got;
  const [ts, keys] = targets.some(isMixMark) ? splitTargets(key, targets) : [null, null];
  const r = ts ? markReforgeOutcomes(data, item, keys!, ts) : markReforgeOutcomes(data, item, key, targets);
  m.set(k, r);
  return r;
}
/**
 * (hand A9e) 札まとめのリフォージの行き先: 同じ札の並び (印の順のまま = ordered、ジン 48550ff9a) の行き先は割合を足して 1 本、代表は一番重い道。
 * sig = 札を決める物 (呼ぶ側の覚えの鍵)。前は見本 1 つで 2 万 3 千通りの品を全部作り、置いた 1 回目が 1〜2 秒固まった (要望 538c296b 12-18)
 */
export function reforgeCardOutcomesOf(data: PatchData, item: StageItem, key: string, targets: readonly string[], card: (m: StageMod, gone: boolean) => string, sig: string): StepOutcome[] | null | "tooMany" {
  let byItem = REFORGE_MEMO.get(data);
  if (!byItem) REFORGE_MEMO.set(data, (byItem = new WeakMap()));
  let m = byItem.get(item);
  if (!m) byItem.set(item, (m = new Map()));
  const k = `${key}|${targets.join(",")}|card:${sig}`, got = m.get(k);
  if (got !== undefined) return got;
  const [ts, keys] = targets.some(isMixMark) ? splitTargets(key, targets) : [null, null];
  const r = markReforgeOutcomes(data, item, ts ? keys! : key, ts ?? targets, { card, ordered: true });
  m.set(k, r);
  return r;
}
/** リフォージの手が打てない理由 (null = 打てる)。エンジンの札そのまま (H10c) */
export function reforgeBlockOf(data: PatchData, item: StageItem, key: string, targets: readonly string[]): string | null {
  if (!targets.some(isMixMark)) return markReforgeBlock(data, item, key, targets);
  const [ts, keys] = splitTargets(key, targets);
  return markReforgeBlock(data, item, keys, ts);
}

/** 外れの印 `junk:<側>` (hand I3) をその側の固定でない MOD の並びの先頭に (ネームドの印の MOD は飛ばす。混ぜた手の素材の印 @mark: はそのまま後ろに) */
function junkFirst(item: StageItem, marks: readonly string[]): readonly string[] {
  if (!marks.some((k) => k.startsWith("junk:"))) return marks;
  const named = modIdSet(marks.map((k) => splitMark(k)[0]).filter((k) => !k.startsWith("junk:"))), used = new Set<StageMod>();
  return marks.map((k) => { const [t, by] = splitMark(k); if (!t.startsWith("junk:")) return k; const m = modsOf(item).find((x) => !used.has(x) && !x.fractured && x.side === t.slice(5) && !named.holds(x.modId)); if (!m) return k; used.add(m); return by ? `${m.modId}@${by}` : m.modId; });
}

interface StartMod { modId: string; tier: number; fractured?: boolean }
interface StartWith {
  /** 始まりのレアリティ。マジック・ノーマルはノーマルから付ける (付けるとマジック)。フラクチャーがあればレア (force がレアにする) */
  rarity: StageItem["rarity"];
  mods: readonly StartMod[];
  /** 先に差すルーン (英語名)。ソケットは規格外の数のまま (埋まっていれば入れ替わる) */
  runes?: readonly string[];
}

/** 始まりの品のフラクチャー (✦) は 6 つまで (道具で付ける固定の上限 = エンジン E-40 の TOOL_FRACTURE_MAX。オーナー 12-18「フラクチャーは最高6個まで」。オーブの手は 1 つのまま) */
const START_FRACTURE_MAX = 6;

/** 始めのアイテム。note = 打てなかった理由 (無ければ null、その時の item は打てた所まで) */
export function startWith(data: PatchData, base: string, itemLevel: number, s: StartWith, rng: () => number): { item: StageItem; note: string | null } {
  const magic = (s.rarity === "magic" || s.rarity === "normal") && !s.mods.some((m) => m.fractured);
  let item = freshItem(data, base, itemLevel, magic ? "normal" : "rare");
  // ソケットはエミュの手で打つ新品と同じく規格外の数から (エミュの fullSockets、2026-10-04 オーナー「ソケットも初めからデフォでマックス」)。
  // 前は 0 で、ツリーの棚に特別なルーン・その他のルーンが出なかった (10-23 オーナー「打つ中身はエミュと同じ」)
  const full = baseSocketsOf(item.base, item.cls.category);
  if (full > (item.sockets ?? 0)) item = { ...item, sockets: full };
  if (s.mods.filter((m) => m.fractured).length > START_FRACTURE_MAX) return { item, note: tr(`フラクチャーは ${START_FRACTURE_MAX} つまで`, `Up to ${START_FRACTURE_MAX} Fractured mods`) };
  // 選んだルーンを先に差す。ルーンの MOD はそのルーンを差して付く (force が差す、手袋の投射物 +2 = コルの狩り、10-22)。
  // ソケットは規格外の数より開けない: 埋まっていればエンジンの applyRune どおり左から置き換えられる物と入れ替わる
  // (11-07 オーナー「ソケットバウンドないルーンとかは入れ替え可能」。前は要るルーンの数だけソケットを開けていた)
  const runes = s.runes ?? [];
  for (const en of runes) {
    const r = applyCurrency(data, item, `rune:${en}`, rng);
    if (!r.applied) return { item: r.item, note: r.reason ?? null };
    item = r.item;
  }
  for (const m of s.mods) {
    // エッセンスの MOD (グレーターの道の始まり) はクラフト MOD の印で付ける (エッセンスの MOD かはエンジンの isCraftedSource)
    const r = applyCurrency(data, item, forceKey(m.modId, `T${m.tier}`, m.fractured ? "f" : isCraftedSource(data.mods.get(m.modId)?.source) ? "e" : "n"), rng);
    if (!r.applied) return { item: r.item, note: r.reason ?? null };
    item = r.item;
  }
  return { item, note: null };
}
