/**
 * tree-base-cost.ts — ツリーの始まりの箱のベースの値段 (2026-10-22 オーナー「始まりの MOD を置いたら、その形に着く始め方を前の ③ の計算で全部比べ、
 * 一番安い始め方と費用をベースの値段に自動で」)。式は ③ と同じ start-cost.ts (startCalc・startCostOf)、自前の式は作らない。
 *
 * 比べるのは ✦ がちょうど 1 つの木だけ (フラクチャー済みから始められるのは ✦ 1 つの時だけ = S-13。✦ が 2 つ以上は白ベースからで、始めの値段は白のベース代 = use-tree の startChoice)。
 * ✦ の MOD = フラクチャーの狙い、ほかの始まりの MOD は何個でも狙いに入れ、費用に入るのは ✦ の反対側の 1 つ (一番得な物、マジックの枠は 1 つ = keep-compare)・
 * グレーターの道ならエッセンスと残す MOD だけ。ほか (✦ と同じ側・2 つ目から) は費用に入らない (hand H11)。エッセンスの MOD ならグレーターの道 (白から自作だけ)。
 * 始め方 = フラクチャー済みを買う・4 MOD を買ってフラクチャー・白から自作 (増強の道 / グレーターの道)。白から自作は買う 2 つの高い方を超えたら道無し (③ と同じ、10-21)。
 * ベースの値段 (白・4 MOD・フラクチャー済み) は手入力の神、カレンシーは今の相場 (price、高貴建て)。結果は神
 */
import { freshItem, type PatchData } from "../../craft-stage/engine";
import { tierIndexOf } from "../../craft-stage/engine";
import { methodsFor, type SimStartKind } from "../sim-methods";
import type { SimTargetIn } from "../quiz-build";
import { startCalc, startCostOf } from "../start-cost";
import { fractureMarks, startOf, type TreeBasePrices, type TreeDoc } from "./tree-model";
import { tr } from "../../../i18n/lang";
import { markBlock, markKeys, markRow } from "../../craft-stage/apply-mark";
import { flag } from "../../../web/release-flags";

/** upgrade = 4 MOD を買って ✦ の MOD を城塞のアップグレードの素材で上げて固定 (スイッチ fortressMix、progress/sim-fortress-next.md Q11 = ブラックの仮 12-18) */
type TreeStartKind = Extract<SimStartKind, "white" | "four" | "fractured"> | "upgrade";
interface TreeBaseCost {
  /** 始め方ごとの「フラクチャー済みの始まりになるまで」の費用 (神。値段が無い・着かない時は null) と、比べから外す理由 */
  kinds: Array<{ k: TreeStartKind; label: string; cost: number | null; why: string | null }>;
  /** short = 箱の 1 行に入る短い名前 (箱の幅で全文が切れた、10-22) */
  best: { k: TreeStartKind; label: string; short: string; cost: number } | null;
  /** 比べられない時の理由 (✦ が 1 つでない)・費用に入らない始まりの MOD がある時の一言 */
  note: string | null;
}

export function treeBaseCost(data: PatchData, doc: TreeDoc, prices: TreeBasePrices, price: (key: string) => number, name: (key: string) => string): TreeBaseCost {
  const st = startOf(doc);
  const marks = fractureMarks(doc);
  const none = (note: string): TreeBaseCost => ({ kinds: [], best: null, note });
  if (!marks.length) return none(tr("✦ (フラクチャー) の MOD が無いので比べない", "No ✦ (fractured) mod, nothing to compare"));
  if (marks.length > 1) return none(tr("✦ が 2 つ以上は白ベースから (始めの値段は白のベース代)", "2+ ✦ mods start from a white base (white base price)"));
  const fr = marks[0]!;
  const others = st.mods;
  const div = price("divine") || 1;
  const ex = (v: number | undefined): number | null => (v != null && Number.isFinite(v) && v >= 0 ? v * div : null);
  const ixOf = (modId: string, tier: number): number => tierIndexOf(data, modId, tier);
  const item = freshItem(data, doc.base, doc.itemLevel, "normal");
  const fracMembers = [{ modId: fr.modId, minTierIndex: ixOf(fr.modId, fr.tier), text: fr.modId, rank: `T${fr.tier}` }];
  const targets: SimTargetIn[] = [
    { modId: fr.modId, minTierIndex: ixOf(fr.modId, fr.tier), method: "fracture" },
    ...others.map((o): SimTargetIn => ({ modId: o.modId, minTierIndex: ixOf(o.modId, o.tier), method: methodsFor(data, o.modId)[0]! })),
  ];
  const c = startCalc({ data, item, itemLevel: doc.itemLevel, fracModId: fr.modId, fracMembers, allTargets: targets, targets, white: ex(prices.white), four: ex(prices.four), price, name });
  if (!c) return none(tr("計算できない形", "Can't calculate this shape"));
  // 費用に入る始まりの MOD = 反対側の 1 つ (keep) か、グレーターの道のエッセンスと残す MOD。ほか (✦ と同じ側・2 つ目から) は入らない (hand H11)
  // (費用に入る物は狙い = 始まりの MOD から選ばれるので、数の引き算で足りる)
  const costed = c.greater ? 1 + (c.greater.keep ? 1 : 0) : c.keep ? 1 : 0;
  const uncosted = Math.max(0, others.length - costed);
  // アップグレードの素材 (その部位で打てる物。打てるかはエンジンの markBlock)。✦ の MOD は 1 つ下の段を買って上げる = 確定で固定 (hand I4)。エッセンスの MOD (グレーターの道) は上げられない (E-43)
  const up = flag("fortressMix") && !c.greater ? markKeys().find((k) => markRow(k)?.mark === "upgrade" && !markBlock(freshItem(data, doc.base, doc.itemLevel, "rare"), k)) ?? null : null;
  const label = (k: TreeStartKind): string => k === "upgrade" ? tr(`4 MOD を買って${name(up!)}で固定`, `Buy a 4-mod rare and fix it with ${name(up!)}`) : k === "fractured" ? tr("フラクチャー済みを買う", "Buy fractured")
    : k === "four" ? tr(`4 MOD を買ってフラクチャー (費用 ×${c.fourMul})`, `Buy a 4-mod rare and fracture (cost ×${c.fourMul})`)
    : c.greater ? tr("白から自作・グレーターの道", "Craft from white (Greater Essence route)") : tr(`白から自作・${name("augment")}の道`, `Craft from white (${name("augment")} route)`);
  const base = (k: TreeStartKind): number | null => ex(k === "white" ? prices.white : k === "four" || k === "upgrade" ? prices.four : prices.fractured);
  // グレーターの道はフラクチャーを自前でするだけ (買う始め方は無し、③ と同じ 10-20)
  const ks: TreeStartKind[] = c.greater ? ["white"] : ["fractured", "four", ...(up ? (["upgrade"] as const) : []), "white"];
  const costOf = (k: TreeStartKind): number | null => (k === "upgrade" ? (base(k) == null ? null : base(k)! + price(up!)) : startCostOf(k, base(k), c, { fractured: true }));
  const buys = ks.filter((k) => k !== "white").map(costOf).filter((x): x is number => x != null && Number.isFinite(x));
  const cap = buys.length ? Math.max(...buys) : null;
  const kinds = ks.map((k) => {
    const cost = costOf(k);
    const why = base(k) == null ? tr("ベースの値段が無い", "No base price")
      : k === "upgrade" && !(price(up!) > 0) ? tr("素材の値段が相場に無い", "No market price for the material")
      : cost == null || !Number.isFinite(cost) ? tr("この形には着かない", "Can't reach this shape")
      : k === "white" && cap != null && cost > cap ? tr("買う方より高いので道無し", "Costs more than buying, so skipped") : null;
    // 上限を超えた白から自作は費用も見せる (一番安いの候補には入れない)
    return { k, label: label(k), cost: cost != null && Number.isFinite(cost) ? cost / div : null, why };
  });
  const ok = kinds.filter((x): x is typeof x & { cost: number } => x.cost != null && !x.why);
  const best = ok.length ? ok.reduce((a, x) => (x.cost < a.cost ? x : a)) : null;
  const short = (k: TreeStartKind): string => k === "upgrade" ? tr("4 MOD + アップグレード", "4-mod + upgrade") : k === "fractured" ? tr("済みを買う", "buy fractured") : k === "four" ? tr("4 MOD 買い", "4-mod buy") : c.greater ? tr("白からグレーター", "white, Greater") : tr(`白から${name("augment")}`, `white, ${name("augment")}`);
  return { kinds, best: best ? { k: best.k, label: best.label, short: short(best.k), cost: best.cost } : null, note: uncosted ? tr(`始まりの MOD ${uncosted} つは費用に入らない (入るのは ✦ の反対側の 1 つまで)`, `${uncosted} start mod(s) aren't costed (only one on the side opposite ✦ is)`) : null };
}
