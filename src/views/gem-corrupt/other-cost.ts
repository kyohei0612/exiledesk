/**
 * other-cost.ts — ヴァールの天秤の収支の「その他経費」(A-35、12-28)
 * オーナー 12-28「収支にその他経費って欄作って自分で入れれるようにしたいな　デフォは０でおｋだから」。
 * 打った数と単位 (カオス / 神、高貴は無し) のまま覚え (高貴に直して丸めない)、収支の時だけ今のレートで高貴に直す。
 * 帳簿 (ledger-book.ts) と残した履歴 (vaal-memory.ts の HistoryRow) の両方が読む。無い・0・マイナス・壊れた値は「無い」= 0
 */
import { rateOf } from "../../state/display-currency";

export type OtherCostCur = "chaos" | "divine";
/** 打った額と単位 */
export interface OtherCost {
  v: number;
  c: OtherCostCur;
}

/** 覚えた値を読む (0 以下・数でない・単位が違う物は undefined = 0 として数える) */
export function cleanOtherCost(x: unknown): OtherCost | undefined {
  if (!x || typeof x !== "object") return undefined;
  const o = x as { v?: unknown; c?: unknown };
  const v = typeof o.v === "number" && Number.isFinite(o.v) && o.v > 0 ? o.v : null;
  const c = o.c === "chaos" || o.c === "divine" ? o.c : null;
  return v != null && c ? { v, c } : undefined;
}

/** 高貴に直した額 (無い時は 0) */
export function otherCostEx(o: OtherCost | null | undefined): number {
  return o && o.v > 0 ? o.v * rateOf(o.c) : 0;
}
