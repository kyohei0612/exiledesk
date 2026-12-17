/**
 * mod-goal.ts — MOD 一覧の窓 (ModListWin) の「完成形の MOD」(U-12s。要望 e97f5b18 猫ごたつさん 12-09
 * 「デイリーのお題など、完成品に載っているMODについて、MOD一覧を見た際に、自動的に強調表示や別枠で表示されていると、探す手間がより省ける」)。
 * 渡された完成形 (デイリーのお題・シミュの完成形の設定) の狙いを一覧の行 (エンジンの modListFor の行) に当てる。行の作り・文・段の札はエンジンの答えのまま
 */
import { tierRankLabel, type ListRow } from "../../../services/craft-stage/engine";
import { tiersOfMod } from "../../../services/craft-stage/mod-list";
import type { ModFold } from "./ModTable.vue";
import { tr } from "../../../i18n/lang";

/** 完成形の狙い 1 つ: MOD の id と段 (tier = T 何以上、1 = T1 だけ)。skip = 外した段 (シミュの tierSkip) */
export type ModGoal = { readonly modId: string; readonly tier: number; readonly skip?: readonly number[] };

/** その行がその MOD を持つか (行の段のどれかがその MOD = エンジンの tiersOfMod。まとめた行は段ごとの MOD) */
export const rowHasMod = (r: ListRow, g: ModGoal): boolean => tiersOfMod(r, g.modId).length > 0;

/** 段の条件の札 (「T3 以上」・T1 は「T1」。外した段がある時は残る段を並べる「T2・T3」) */
export function goalTierText(g: ModGoal): string {
  const skip = g.skip ?? [];
  if (!skip.length) return tierRankLabel(g.tier);
  const ranks = Array.from({ length: g.tier }, (_, i) => i + 1).filter((n) => !skip.includes(n));
  return ranks.map((n) => tierRankLabel(n, false)).join(tr("・", "/"));
}

/** 箱に出す 1 行: 当たった行 (無ければ null = この品には付かない) と、行が畳む行の仲間ならその畳む行 */
export type GoalHit = { goal: ModGoal; row: ListRow | null; fold: ModFold | null };
export function goalHits(goal: readonly ModGoal[], rows: readonly ListRow[], folds: readonly ModFold[] = []): GoalHit[] {
  return goal.map((g) => {
    const row = rows.find((r) => rowHasMod(r, g)) ?? null;
    return { goal: g, row, fold: row ? folds.find((f) => f.members.includes(row.id)) ?? null : null };
  });
}

/** 行に付ける札の文 (行の段の MOD で当てる。まとめた行の 1 つの MOD だけの行 = mod-row-of にも当たる。12-17 前は行の id で当てて束の最後の行に付いて見えた。同じ行に狙いが 2 つ以上 = 同じ MOD を 2 つ、は段の札を並べる) */
export function rowGoalTextOf(hits: readonly GoalHit[], r: ListRow): string | null {
  const own = hits.filter((h) => h.row && rowHasMod(r, h.goal));
  return own.length ? own.map((h) => goalTierText(h.goal)).join(" / ") : null;
}
