/**
 * start-cost.ts — ③ ベースの値段の「白から作る」「MOD 付きレアを買う」「グレーターの道」の費用 (calc) と、反対側の狙いの取り方 (keep)、
 * 始め方ごとの「フラクチャー済みのベースになるまで」の費用 (startCostOf)。画面の状態を読まない純粋な関数 (2026-10-22、use-sim-calc・use-sim-starts から出した。
 * ツリーの始まりの箱のベースの値段にも使う)。値段は price (高貴建て)、ベースの値段は引数
 */
import { runeEnForId } from "./pattern";
import { blankWith, fractureOdds, fracturePathPool, fractureWallFor } from "./sim-odds";
import { greaterRouteCost, type GreaterRoute } from "./sim-greater";
import { essenceKey, sideOfMod, type PatchData, type RouteGrade, type StageItem } from "../craft-stage/engine";
import { spamCounts, spamCountsSteps, type SpamCounts } from "../simulator/sim-engine";
import { addGradeFor, anyOfAddOdds } from "../simulator/sim-engine";
import { keepCompare } from "./keep-compare";
import { startRarityOf } from "../craft-stage/spec/judge";
import type { SimTargetIn } from "./quiz-build";
import type { SimStartKind, SimTargetLike } from "./sim-methods";

/** フラクチャーの反対側の狙い 1 つの取り方 (白から自作は安い方、買う始め方はカオス) */
interface KeepPlan { host: string; together: number; chaos: number; chaosKey: string | null; chaosN: number | null; use: "together" | "chaos"; detail: { p: number; q: number; share: number; augKey: string } }

/**
 * 候補を作るマジックのループの回数 (2026-10-20 S1c、表 docs/org/simulator/notes/2026-10-20-start-routes.md): スパムシミュレーターの増強の道
 * (変成 → 狙いの側に MOD があれば消去、空なら増強) で狙いが付くまで。前の「(増強 + 消去 × 2) × 1 ÷ 当たり」はエンジンの半分だった (手袋 −48%・靴 −52%)。
 *   - 候補が 1 つ: エンジンの入口の spamCounts (打って数える、300 人)。値段に関係ないので狙い・段・等級・ルーンごとに覚える (1 回 60〜190 ms)
 *   - 候補が 2 つ以上 (どれか 1 つ): 同じ spamCounts の anyOf (前の式 magicLoopCounts は 10-22 にやめた。解析君 math/notes/2026-10-22-magic-anyof.md でエンジン 25 通りと 2.5% 以内)
 */
const loopCache = new Map<string, SpamCounts>();
/** withLoopsSoon の間: 覚えに無いループは打たずに一覧へ足して LOOP_MISS で抜ける */
let wanted: Array<{ key: string; run: () => Generator<void, SpamCounts> }> | null = null;
const LOOP_MISS = Symbol("loop-miss");
function augmentLoop(d: Parameters<typeof spamCounts>[0], white: Parameters<typeof spamCounts>[1], grade: RouteGrade, cands: ReadonlyArray<{ modId: string; minTierIndex: number }>): SpamCounts {
  const key = `${white.base}|${white.itemLevel}|${(white.augments ?? []).join(",")}|${grade}|${cands.map((c) => `${c.modId}:${c.minTierIndex}`).join(",")}`;
  let r = loopCache.get(key);
  if (!r) {
    const run = (): Generator<void, SpamCounts> => (cands.length === 1 ? spamCountsSteps(d, white, "augment", grade, cands, { seed: 20261020 }) : spamCountsSteps(d, white, "augment", grade, [], { seed: 20261020, anyOf: cands }));
    if (wanted) { wanted.push({ key, run }); throw LOOP_MISS; }
    const g = run();
    for (;;) { const x = g.next(); if (x.done) { r = x.value; break; } }
    loopCache.set(key, r);
  }
  return r;
}
/**
 * fn (中で startCalc を呼ぶ) を、ループの打ち (300 人、1 回 0.5 秒ほど) を区切って先に済ませてから呼ぶ。区切りごとに pause で画面を返す
 * (ツリーを開いた直後の始まりの値段で画面が 0.6 秒止まった、11-06 sim-light4)。答えは fn をそのまま呼んだ時と同じ
 */
export async function withLoopsSoon<T>(fn: () => T, pause: () => Promise<void>): Promise<T> {
  for (;;) {
    wanted = [];
    let miss = false, got: T | undefined;
    try { got = fn(); } catch (e) { if (e !== LOOP_MISS) { wanted = null; throw e; } miss = true; }
    const w = wanted;
    wanted = null;
    if (!miss) return got as T;
    for (const { key, run } of w) {
      if (loopCache.has(key)) continue;
      const g = run();
      for (;;) { const x = g.next(); if (x.done) { loopCache.set(key, x.value); break; } await pause(); }
    }
  }
}

/** フラクチャーの候補 (どれか 1 つが固定されれば良い) */
interface FracMember { modId: string; minTierIndex: number; text: string; rank: string }
interface StartCalcIn {
  data: PatchData;
  /** ベースの白のアイテム (ルーンを差していればそれも) */
  item: StageItem;
  itemLevel: number;
  /** フラクチャーの狙い (側を決める 1 つ目) と候補 */
  fracModId: string;
  fracMembers: readonly FracMember[];
  /** 狙い全部 (マジックの割る方にルーンの MOD を入れる) と、計算に渡す狙い */
  allTargets: readonly SimTargetLike[];
  targets: readonly SimTargetIn[];
  /** 白のベース・4 MOD のベースの値段 (高貴建て。無ければ 0 / null) */
  white: number | null;
  four: number | null;
  price: (key: string) => number;
  name: (key: string) => string;
}

/**
 * 計算の費用 (2026-10-05 オーナー「3 個買って 1 個成功品と仮定して、最低完全変成 3、次の完全増強、消去はセットで使う、フラクチャー 3 つは
 * 絶対にいる。深淵エッセンスは 3 個、ネクロマンシー、結晶化、骨それぞれ 3 回、確率的に計算してくれ。平均コスト 1 個作るコスト分かれば 3 倍」
 * 「完全やね消去 2 つ使うのは」)。
 *   1 回分 = 白 + 完全の変成 + (完全の増強 + 消去 × 2) × リロールの回数 + 王者 (無印) + 高貴 × (1 − p) + 骨 (壁) + フラクチャー
 *   リロールの回数 = 1 ÷ (完全の増強 1 回で狙いが付く確率)。確率はその側の普通の置き場の重み (下限 = 完全の増強の段の下限)
 *   1 個 = 1 回分 ÷ フラクチャーの当たり (骨の壁つき 3 MOD で 1/3。1.0 = patch100a は壁の代わりに高貴で 4 MOD の 1/4、hand H10b) + 固定できた後の消去 × 2 (2026-10-05 オーナー「消去 2 は必ずいるよ、完成後」)
 * 1 手の確率 (増強の当たり・側の割合・フラクチャーの当たり) はエンジンの入口から (sim-odds.ts、2026-10-20 手 4。前は modTierWeight・CURRENCY_FLOOR を自分で組んでいた)
 * お告げの側は、壁を置く側 = 狙いの反対側
 */
export function startCalc(o: StartCalcIn) {
  const { data: d, item: it, price: priceOf, name: nameOf } = o;
  const m = d.mods.get(o.fracModId);
  if (!m) return null;
  /**
   * 変成・増強の等級は完全 (オーナー「最低完全変成、次の完全増強」)。完全の段の下限で狙いの段が出ない時 (兜のライフ T2 以上など) は
   * 上級 → 無印に落とす (2026-10-05、前は 0% と「—」で止まって見えた)
   */
  // 狙いのルーンを差した MOD の無いマジック (ウートレッドの時間術などルーンの MOD を狙う時、ルーンで増える MOD も割る方に入れる。前は差していない置き場で割り、
  // 靴の移動スピードが増強 1 回で 75% と出ていた。2026-10-20 見本の靴。2 の付きやすさ shareOf と同じ)。アイテムレベルは ③ の入力
  const blank = blankWith(d, it, o.itemLevel, "magic", o.allTargets.flatMap((t) => [t, ...(t.alts ?? [])]));
  const gr = addGradeFor(d, blank, o.fracMembers);
  // フラクチャーの当たり (狙い・反対側・王者 / 高貴の 3 MOD + 骨の壁。4 MOD を買う道も壁つき 4 MOD で同じ。1.0 は壁の代わりに高貴の 4 MOD = 1/4、hand H10b)
  const fracT = o.fracMembers.map((r) => ({ modId: r.modId, minTierIndex: r.minTierIndex }));
  const fracP = fractureOdds(d, blank, fracT);
  // 道の形はエンジンの数えから (sim-odds の fracPath): 壁を置くか・道の品で固定されうる MOD の数 (4 MOD を買う道の × n、hand H10a・H10b)
  const t0 = fracT[0] ?? { modId: o.fracModId, minTierIndex: 0 }, wall = fractureWallFor(d, blank, t0), fourMul = fracturePathPool(d, blank, t0);
  // 狙いのルーン (ルーンの MOD をフラクチャーで狙う時は、作り直すたびに白へ差す。2026-10-20 見本の靴: ウートレッドの代金が入っていなかった)
  const fracRunes = [...new Set(o.fracMembers.map((r) => d.mods.get(r.modId)?.rune).filter((r): r is string => !!r))].map((id) => runeEnForId(id)).filter((r): r is string => !!r);
  const runeLines = fracRunes.map((en) => ({ name: nameOf(`rune:${en}`), n: 1, each: priceOf(`rune:${en}`) }));
  // 候補ごとの付きやすさと合計 (どれか 1 つで良い)
  // 候補ごとに自分の側の候補の中で (候補は両側でも良い)。回数は pHit (側の割合込みの pAny を使うと側の割合を 2 回掛ける、解析君 10-22)
  const any = anyOfAddOdds(d, gr.odds, o.fracMembers), pHit = any.pHit;
  const each = any.each.map((x, i) => ({ ...x, name: `${o.fracMembers[i]!.text} (${o.fracMembers[i]!.rank} 以上)` }));
  const abyss = essenceKey("perfect", `${it.cls.id}/PerfectEssence_EssenceAbyss`);
  // マジックのループの変成・増強・消去の平均 (上の augmentLoop の説明)
  const fside = sideOfMod(d, m.id);
  // 増強で付く確率が 0 の MOD (金の指輪の見本の特殊な MOD など) は回して数えない (打ち止めまで打ち続け 1 回 4 秒、ツリーを開くと真っ黒、10-22。結果は前も ∞)
  // 白・マジックの無いベース (E-18c、スイッチ rareStartBase) には変成・増強の道が無い (∞ = 選ばれない)
  const noMagic = startRarityOf(it.base, it.cls.category) === "rare";
  const loop = pHit > 0 && !noMagic ? augmentLoop(d, { ...blank, rarity: "normal" }, gr.g, o.fracMembers.map((r) => ({ modId: r.modId, minTierIndex: r.minTierIndex }))) : null;
  const lc = loop && !loop.off && loop.hitRate > 0
    ? { transmute: loop.uses[gr.tra] ?? 1, augment: (loop.uses[gr.aug] ?? 0) / loop.hitRate, annul: (loop.uses.annul ?? 0) / loop.hitRate }
    : { transmute: 1, augment: Infinity, annul: Infinity };
  const rerolls = lc.augment;
  const white = o.white ?? 0;
  // buy = 4 MOD のベースを買っても要る物 (壁とフラクチャー)
  // 1 から (自前): 壁は王者の後に骨 1 本だけ (側を選ばないのでお告げも深淵のエッセンスも要らない)。増強のリロールで狙いの 1 つだけ
  // になった時 (最初の増強で付かなかった時、確率 1 − p) は、王者で 2 つにしかならないので高貴で 3 つにしてから骨
  // (2026-10-05 オーナー「1 からの場合骨壁は単純で王者後は骨 1 個でいい、選ぶ必要ない」「増強リロールで 1 個だけ付いたら王者すると 1 個足りないから高貴打って 3 つに」)
  const lines: Array<{ name: string; n: number; each: number }> = [
    { name: "白のベース", n: 1, each: white },
    ...runeLines,
    { name: nameOf(gr.tra), n: lc.transmute, each: priceOf(gr.tra) },
    { name: `${nameOf(gr.aug)} (リロール)`, n: lc.augment, each: priceOf(gr.aug) },
    { name: `${nameOf("annul")} (リロール)`, n: lc.annul, each: priceOf("annul") },
    // マジック → レアにする王者 (等級は問わないので無印。2026-10-05 オーナー「適当な王者がいるのか、レア化に。チャレンジ品作る時だから 3 個か」)
    { name: nameOf("regal"), n: 1, each: priceOf("regal") },
    { name: `${nameOf("exalt")} (リロールで 1 つだけの時)`, n: Math.max(0, 1 - pHit), each: priceOf("exalt") },
    // 4 つ目: 骨の壁 (1.0 の前)・1.0 (patch100a) は冒涜を数えないので高貴で本物の 4 つ目 (hand H10b)
    wall ? { name: `${nameOf("desecrate")} (壁)`, n: 1, each: priceOf("desecrate") } : { name: `${nameOf("exalt")} (4 MOD に)`, n: 1, each: priceOf("exalt") },
    { name: nameOf("fracture"), n: 1, each: priceOf("fracture") },
  ];
  const once = lines.reduce((a, l) => a + l.n * l.each, 0);
  /** 固定できた後に 1 度だけ: 消去 × 2 (固定した物と骨の壁のほかの外れ 2 つ。1.0 は固定した物のほかの外れ 3 つのうち 2 つ = どちらも「固定 + 外れ 1 つ」の品になる、hand H10b) */
  const after = 2 * priceOf("annul");
  /**
   * 4 MOD・当たり 1 のベースを買う時の 1 回分 = ベース代 + フラクチャー。× 3 (2026-10-21 オーナー「4MOD の方はフラクチャー 3 とベース代 3 で計算」。
   * 前は壁 (深淵のエッセンス・結晶化・骨・ネクロマンシー) と固定後の消去 × 2 も足していた)
   */
  const buyLines: Array<{ name: string; n: number; each: number }> = [
    { name: nameOf("fracture"), n: 1, each: priceOf("fracture") },
  ];
  const buyRest = buyLines.reduce((a, l) => a + l.n * l.each, 0);
  const breakEven = once - buyRest;
  const fourN = o.four;
  const fourB = fourN;
  const buyOnce = fourB != null ? fourB + buyRest : null;
  /** 4 MOD を買う道の 1 個 (フラクチャー済みになるまで) = (ベース代 + フラクチャー) × fourMul (道の品で固定されうる MOD の数 = エンジンの数え。今は 3、1.0 は 4)。確定フラクチャー (E-104・S-43a) と同じ「通ったらそこまでの 3 倍 (1.0 は 4 倍)」(hand H10・H10a) */
  const fourTotal = buyOnce != null ? buyOnce * fourMul : null;
  // 適当なレアを消去で 1 MOD → カオスの道は 2026-10-21 に外した (オーナー「誤差やろもはや消してくれ」。白からは増強スパムの道だけ)
  const g = greaterRouteCost({ data: d, targets: o.targets, fracSide: sideOfMod(d, m.id), p: pHit, grade: gr, odds: gr.odds, white, runeLines, price: priceOf, name: nameOf, wall });
  if (g) {
    // グレーターエッセンスを巻き込む道: 自前のフラクチャーだけ (買う始め方・適当なレアの道は無し)。固定の後に消さない (残す MOD を持ったまま進む)
    return { pHit, each, rerolls: g.augment, loop: null as { augment: number; annul: number; share: number } | null, lines: g.lines, buyLines, once: g.once, after: 0, total: fracP > 0 ? g.once / fracP : Infinity, fracP, noAbyss: false, cantRoll: pHit === 0 || g.cantKeep, grade: gr.ja, buyRest, breakEven: 0, buyOnce: null, fourTotal: null as number | null, fourMul,
      greater: g, keep: null as KeepPlan | null, augKey: gr.aug };
  }
  /**
   * フラクチャーの反対側の狙い (1 つ) をどう取るか (keep-compare.ts、2026-10-20 オーナー「白から自作の費用に入れて、買う始め方と並べて一番安い始め方」)。
   * 白から自作 = 「マジックで一緒に揃える」と「固定してから 2 MOD のレアにカオス」の安い方、買う始め方 = 固定してからカオス。
   * 反対側の狙いが複数ある時は、揃えると一番得になる 1 つ (マジックの枠は 1 つ)
   */
  const kc = keepCompare({ data: d, item: it, itemLevel: o.itemLevel, targets: o.targets, price: priceOf }).filter((x) => x.chaos != null && Number.isFinite(x.together));
  const kBest = kc.length ? kc.reduce((a, x) => (x.chaos! - x.together > a.chaos! - a.together ? x : a)) : null;
  const keep = kBest ? { host: kBest.host, together: kBest.together, chaos: kBest.chaos!, chaosKey: kBest.chaosKey, chaosN: kBest.chaosN, use: kBest.together < kBest.chaos! ? "together" as const : "chaos" as const, detail: kBest.detail } : null;
  return { pHit, each, rerolls, loop: { augment: lc.augment, annul: lc.annul, share: gr.odds.share[fside] }, lines, buyLines, once, after, total: fracP > 0 ? once / fracP + after : Infinity, fracP, noAbyss: !(priceOf(abyss) > 0), cantRoll: pHit === 0, grade: gr.ja, buyRest, breakEven, buyOnce, fourTotal, fourMul,
    greater: null as GreaterRoute | null, keep, augKey: gr.aug };
}
type StartCalc = NonNullable<ReturnType<typeof startCalc>>;

/**
 * 始め方の費用 (高貴建て。値段が無ければ null)。フラクチャー予定がある時 (fractured) は「フラクチャー済みのベースになるまで」の費用で比べる
 * (ベースの値段だけだと、白が一番安いと出てしまう。2026-10-18 初めての 10 人の 6 人目)。4 の段の比べ (use-sim-result の routes) と同じ式。
 * 反対側の狙いが付くまで (白から自作は「一緒に揃える」と「固定してからカオス」の安い方、買う始め方はカオス。2026-10-20)
 */
export function startCostOf(k: SimStartKind, base: number | null, c: StartCalc | null, o: { fractured: boolean }): number | null {
  if (!o.fractured || k === "item" || base == null) return base;
  if (k === "fractured") return base + (c?.keep?.chaos ?? 0);
  if (!c || c.cantRoll) return null;
  const kp = c.keep ? (k === "white" ? Math.min(c.keep.together, c.keep.chaos) : c.keep.chaos) : 0;
  if (k === "four") return c.fourTotal != null ? c.fourTotal + kp : null;
  return (k === "white" ? c.total : (c.fracP > 0 ? (base + c.buyRest) / c.fracP : Infinity) + c.after) + kp;
}
