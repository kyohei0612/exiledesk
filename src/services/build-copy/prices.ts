/**
 * 取引所の MOD の文面 → 条件の番号 (2026-09-26 忍者ビルドコピーの値段から)
 *
 * 2026-12-21 (G-07): 忍者ビルドコピーと poe.ninja のユニークの相場は消した。残すのは文面 → 条件の番号だけ
 * (取引所の検索のリンク services/pob-check/trade-links.ts が使う。Web のシミュの取引所検索も通る)。
 */

/**
 * 条件の番号 → 取引所の条件。「番号|選択肢」(From Nothing の範囲内のノータブルなど、選ぶ形の MOD) は option で指定する
 * (数値の下限は付けない)
 */
export function statFilter(id: string, value?: { min?: number; max?: number }): { id: string; value?: { min?: number; max?: number; option?: number } } {
  const [sid, opt] = id.split("|");
  if (opt != null) return { id: sid!, value: { option: Number(opt) } };
  return value ? { id, value } : { id };
}

/** MOD の文の数値 (「Adds 5 to 10」は平均) */
function valueOf(text: string): number | null {
  const nums = [...text.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
  if (!nums.length) return null;
  return /\d+(\.\d+)? to \d+/.test(text) && nums.length >= 2 ? (nums[0]! + nums[1]!) / 2 : nums[0]!;
}

/**
 * 取引所の MOD の文面 → 条件の番号 (src/i18n/trade2-stat-text.json、scripts/build-trade2-stat-text.mjs)。
 * 上位プレイヤーMOD一覧用の表 (getModStatIds) では、レアの MOD の半分以上が引けなかった (2026-09-26)
 */
let statText: Record<string, string[]> | null = null;
export async function loadStatText(): Promise<void> {
  statText ??= ((await import("../../i18n/trade2-stat-text.json")).default ?? {}) as Record<string, string[]>;
}
const statKey = (t: string) => t.replace(/[0-9]+(\.[0-9]+)?/g, "#").replace(/[+]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** 文面から引いた 1 行 (条件の番号と、付いている数値) */
export interface TextStat {
  /** 元の文 (英語) */
  text: string;
  ids: string[];
  /** 付いている数値 (「Adds 5 to 10」は平均)。数値の無い行は null */
  value: number | null;
  /** reduced の行 (取引所では increased の負の値なので、条件は上限になる) */
  negative: boolean;
}

/** 1 つの MOD → 明示の番号と数値 */
function statFor(mod: string): TextStat | null {
  const d = statText ?? {};
  const pick = (k: string) => (d[k] ?? []).filter((id) => id.startsWith("explicit."));
  // 「-10% to all Elemental Resistances per Power Charge」は取引所では「#% to …」(負の値)
  let ids = pick(statKey(mod));
  if (!ids.length) ids = pick(statKey(mod).replace(/(^|\s)-(?=#)/g, "$1"));
  let negative = false;
  if (!ids.length && /reduced/i.test(mod)) {
    ids = pick(statKey(mod.replace(/reduced/i, "increased")));
    negative = ids.length > 0;
  }
  if (!ids.length) return null;
  return { text: mod, ids, value: valueOf(mod), negative };
}

/**
 * 文面から条件を引く (ジュエルなど計算機に無い物・計算機で作れない特殊な MOD の検索用。rare-query.ts)。
 * 数値をどこまで下げるかは rare-query.ts の側で決める。直せない行は missing に
 */
export function textStats(mods: readonly string[]): { lines: TextStat[]; missing: string[] } {
  const lines: TextStat[] = [];
  const missing: string[] = [];
  for (const mod of mods) {
    const st = statFor(mod);
    if (st) lines.push(st);
    else missing.push(mod);
  }
  return { lines, missing };
}
