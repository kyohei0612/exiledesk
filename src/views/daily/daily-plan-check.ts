/**
 * daily-plan-check.ts — 管理画面で週の予定の 1 行を直す時の検査 (D-80g、Y-113 の ⑦A)。
 * 管理画面のサーバー (node) が書く前に、9:00 の組み (scripts/_daily-roll-entry.ts) が pinned の日を見直す時に、同じここを呼ぶ。
 * Vue・localStorage・fetch に触らない (台本が import する)。判定は箱の投稿と同じ関数 (floorAims・boxCheck の付く並び・fullMods・cleanQuality) を借りるだけで、新しい決まりは作らない
 */
import { catalystQualityApplies, freshItem, maxQualityOf, type PatchData } from "../../services/craft-stage/engine";
import { goalBlock } from "../../services/simulator/sim-engine";
import { floorAims, TOPIC_ILVL, type GenAim } from "./daily-gen";
import { fullMods, genesisOver, noNormalBase } from "./daily-check";
import { cleanQuality, TOPIC_QUALITY_MAX, type TopicQuality } from "./daily-quality";

/** 直す 1 行 (daily_plan の base・ilvl・aims・quality)。聖別あり難易度は狙いの印 noFrac で持つ (D-14f と同じ) */
export type PlanEdit = { base: string; ilvl?: number | null; aims: readonly GenAim[]; quality?: unknown };
/** 落ちた訳 (管理画面がそのまま出す)。goalBlock の訳 (付かない並び) はそのまま why に入る */
export type PlanWhy = "no-base" | "no-normal" | "ilvl" | "no-mods" | "genesis-2" | "not-full" | "no-frac-2" | "quality" | "quality-part" | string;

/**
 * 予定の 1 行を検査する (D-80g)。通れば段を D-04 に上げた狙いと整えた品質、落ちたら訳。
 * ① ベースがあり、ノーマルのあるベース (D-05) ② アイテムレベル 1〜100 (省くと 82) ③ 段を D-04 に上げる (floorAims)
 * ④ 創生の樹の MOD は 1 つまで (D-14) ⑤ 1 つずつ付くか (goalBlock、D-83) ⑥ フル MOD (D-82、fullMods) ⑦ 印 noFrac は 1 つまで (D-14f)
 * ⑧ 品質は形 (cleanQuality)・上限はその品の元の上限 (D-03d、エンジンの maxQualityOf = ブリーチのエッセンス無しの上限)・カタリストの品質の部位だけ
 */
export function planCheck(data: PatchData, p: PlanEdit): { aims: GenAim[]; ilvl: number; quality: TopicQuality | null } | { why: PlanWhy } {
  if (!p.base || !safeFresh(data, p.base, TOPIC_ILVL)) return { why: "no-base" };
  if (noNormalBase(p.base)) return { why: "no-normal" };
  const ilvl = p.ilvl == null ? TOPIC_ILVL : Number(p.ilvl);
  if (!Number.isInteger(ilvl) || ilvl < 1 || ilvl > 100) return { why: "ilvl" };
  if (!p.aims.length) return { why: "no-mods" };
  const aims = floorAims(data, p.base, ilvl, p.aims);
  if (genesisOver(data, aims)) return { why: "genesis-2" };
  const done: GenAim[] = [];
  for (const a of aims) {
    const why = goalBlock(data, p.base, ilvl, done.map((x) => ({ modId: x.modId, tier: x.tier })), { modId: a.modId, tier: a.tier });
    if (why) return { why };
    done.push(a);
  }
  if (!fullMods(data, p.base, aims)) return { why: "not-full" };
  if (aims.filter((a) => a.noFrac).length > 1) return { why: "no-frac-2" };
  let quality: TopicQuality | null = null;
  if (p.quality != null) {
    quality = cleanQuality(p.quality);
    const item = safeFresh(data, p.base, ilvl);
    if (!quality || quality.value > (item ? maxQualityOf(item) : TOPIC_QUALITY_MAX)) return { why: "quality" }; // 白の品の上限 = 元の上限 (1.0 でブリーチの MOD が消えない、オーナー 12-09)
    if (!item || !catalystQualityApplies(item)) return { why: "quality-part" };
  }
  return { aims, ilvl, quality };
}

const safeFresh = (data: PatchData, base: string, ilvl: number): ReturnType<typeof freshItem> | null => { try { return freshItem(data, base, ilvl); } catch { return null; } };
