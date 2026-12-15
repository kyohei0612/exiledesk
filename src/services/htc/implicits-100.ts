/**
 * implicits-100.ts — 1.0.0 のベースの暗黙 (E-15 の 1.0 の行、ジン部長の手伝い 12-10)。
 *
 * 表は implicits-100.json (パッチノート 1.0.0 の数と文)。元のデータ (extra-bases.json・poe2db-implicit-fixes.json・implicit-stats.json) は書き換えない。
 *   bases = そのベースの暗黙の全部 (文と stat)。前の暗黙は同じ名前の別物 (implicitVariants) に残す
 *           (1.0 の前に落ちた品は暗黙が変わらない "Existing items are not affected" ので、貼り付けの読みが前の暗黙にも当たるように)
 *   swaps = 部位の全部のベースで同じ英語の文の暗黙を差し替える (ベルトのチャームスロット +1〜2)。並びは変えないので stat の並びもそのまま
 * patch.ts の applyExtras が poe2db-implicit-fixes の後に applyImplicits100 を当て、implicitStatsOf が implicitStats100 を先に見る。
 */
import tableJson from "./implicits-100.json";
import type { BaseInfo } from "./patch-types";

type Implicit = { en: string; ja: string };
type Line = Implicit & { stats?: Array<[string, number, number]>; tags?: string[] };
type Swap = { cls: string; from: string } & Implicit;
const TABLE = tableJson as unknown as { bases: Record<string, Line[]>; swaps: Swap[] };

const swapLine = (cls: string, l: Implicit): Implicit => {
  const s = TABLE.swaps.find((x) => x.cls === cls && x.from === l.en);
  return s ? { en: s.en, ja: s.ja } : l;
};

/** baseInfo に 1.0 の暗黙を当てた物 (元は変えない) */
export function applyImplicits100(info: Record<string, BaseInfo>): Record<string, BaseInfo> {
  const out = { ...info };
  for (const [base, cur] of Object.entries(out)) {
    const lines = TABLE.bases[base];
    const swap = (set: Implicit[]): Implicit[] => set.map((l) => swapLine(cur.cls, l));
    if (lines) {
      const old = cur.implicits ?? [];
      const now = lines.map(({ en, ja }) => ({ en, ja }));
      const changed = old.some((l, i) => l.en !== now[i]?.en);
      out[base] = { ...cur, implicits: now, ...(changed ? { implicitVariants: [old] } : {}) };
    } else if (TABLE.swaps.some((s) => s.cls === cur.cls) && (cur.implicits || cur.implicitVariants)) {
      out[base] = {
        ...cur,
        ...(cur.implicits ? { implicits: swap(cur.implicits) } : {}),
        ...(cur.implicitVariants ? { implicitVariants: cur.implicitVariants.map(swap) } : {}),
      };
    }
  }
  return out;
}

/**
 * そのベースの同じ英語の文の暗黙 MOD の日本語 (無ければ null)。client-100-bases.ts が、クライアント 1.0 の日本語が英語のままの行に使う
 * (12-15 最終チェック長・オーナー「あそこは暗黙MODって辞書登録ね」: 貫通の矢筒の暗黙 MOD が日本語の画面で英語のままだった)
 */
export const implicitJa100 = (base: string, en: string): string | null => TABLE.bases[base]?.find((l) => l.en === en)?.ja ?? null;

/** 1.0 で暗黙が替わったベースの stat (implicit-stats.json と同じ形、baseInfo.implicits と同じ並び)。替わっていなければ null */
export function implicitStats100(base: string): Array<{ stats: Array<[string, number, number]>; tags: string[] }> | null {
  const lines = TABLE.bases[base];
  return lines ? lines.map((l) => ({ stats: l.stats ?? [], tags: l.tags ?? [] })) : null;
}
