/**
 * level-rows.ts — アイテムレベルで MOD の表の行を絞る (U-12l、ModTable の maxLevel。スイッチ ilvlTop はシミュの側で見る)。
 * 一般の節 (group "normal") の行だけ、段を MOD レベル ≤ maxLevel の物にし (選んでいる段 keep は残すが重みに入れない)、
 * 行の文・Lv (topLevel)・重み・出やすさ (share) を残った段で出し直す。段が 1 つも残らない行は出さない。ほかの節は今のまま。
 * 出やすさの式は modListFor と同じ (同じ側の、今付く一般の行の重みの合計に対する割合。付いている・止まる行は 0、M-43a)。
 */
import type { ListRow, ListTier } from "../../../services/craft-stage/engine";
import { tr } from "../../../i18n/lang";

/** 束ねた行の文は modListFor と同じ短くし方 (多い時は頭の 2 つ + 「ほか N 種」) */
const short = (xs: string[]): string => (xs.length > 4 ? `${xs.slice(0, 2).join(" / ")} / ${tr(`ほか ${xs.length - 2} 種`, `and ${xs.length - 2} more`)}` : xs.join(" / "));

export function rowsAtLevel(rows: readonly ListRow[], maxLevel: number, keep?: (r: ListRow, t: ListTier) => boolean): ListRow[] {
  const out: ListRow[] = [];
  for (const r of rows) {
    if (r.group !== "normal") { out.push(r); continue; }
    const fits = (t: ListTier): boolean => t.ilvl <= maxLevel;
    const tiers = r.tiers.filter((t) => fits(t) || !!keep?.(r, t));
    const live = tiers.filter(fits);
    if (!tiers.length) continue;
    // 束ねた行 (段ごとに modId) は MOD ごとに残った一番上の段の文、束ねていない行は残った一番上の段の文。
    // 段は T1 → 下の順なので MOD ごとに最初の 1 つ (前は Map で後の物 = 一番下の段が残り、シミュの完成の MOD の行が最低ティアの数で出た、11-27 オーナー)
    const tops = live.filter((t, i) => live.findIndex((x) => (x.modId ?? r.id) === (t.modId ?? r.id)) === i);
    const text = tops.length ? short(tops.map((t) => t.text)) : r.text;
    const weight = live.reduce((a, t) => a + t.weight, 0);
    const liveWeight = r.on || r.blocked ? 0 : live.filter((t) => !t.blockedBy).reduce((a, t) => a + t.weight, 0);
    out.push({ ...r, tiers, text, weight, liveWeight, topLevel: live.length ? Math.max(...live.map((t) => t.ilvl)) : r.topLevel });
  }
  // 出やすさ: 側ごとに、今付く一般の行の重みの合計で割る
  const sum = { prefix: 0, suffix: 0 };
  for (const r of out) if (r.group === "normal") sum[r.side] += r.liveWeight;
  return out.map((r) => (r.group === "normal" ? { ...r, share: sum[r.side] ? r.liveWeight / sum[r.side] : 0 } : r));
}
