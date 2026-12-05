/**
 * tree-luck-band.ts — 1 個あたりの運の幅 (sim-rules-run D16b、12-05 オーナー「ア」・案の紙 docs/org/daily/notes/2026-12-05-luck-plan.md)。
 * 100 人回しの 1 人ずつの費用と完成の印から、1 個あたり (使った費用の合計 ÷ 完成の数) の真ん中 95% をブートストラップで出す。
 * シミュの結果の欄 (TreeRunReport) とデイリーの順位表が同じこの 1 か所を呼ぶ
 */
import { mulberry32 } from "../../craft-stage/engine";

/** 1 人分 (tree-run の TreeRunResult["persons"] と同じ形の要る所だけ) */
export interface LuckPerson { cost: number; done: boolean }
/** 幅 (0.1 神で丸め) / 完成が低くて出さない (low) */
export type LuckBand = { kind: "band"; lo: number; hi: number } | { kind: "low" };

/** 引き直しの回数 */
export const LUCK_DRAWS = 1000;
/** 幅を出す完成率の下限 (8 割未満は出さない、オーナー 12-05 夜「ア」) */
export const LUCK_MIN_RATE = 0.8;

const round1 = (x: number): number => Math.round(x * 10) / 10;
/** 引き直しの種 = 100 人の費用と完成から決める (同じ木・同じ回しの種なら同じ 100 人 = 同じ幅、D-58 の「同じ木なら同じ数」) */
function seedOf(ps: readonly LuckPerson[]): number {
  let h = 0x811c9dc5 ^ ps.length;
  for (const p of ps) { h = Math.imul(h ^ Math.round(p.cost * 1000), 0x01000193) >>> 0; h = Math.imul(h ^ (p.done ? 1 : 2), 0x01000193) >>> 0; }
  return h >>> 0;
}
/**
 * 1 個あたりの運の幅。人がいなければ null、完成率が 8 割未満 (完成 0 人も) なら low。
 * 100 人から 100 人を同じ人も選べる形で引き直して 1 個あたりを出し、draws 回の小さい順の 2.5% と 97.5% の所 (1,000 回なら 26 番目と 975 番目)
 */
export function luckBandOf(persons: readonly LuckPerson[] | null | undefined, draws = LUCK_DRAWS): LuckBand | null {
  const ps = persons ?? [], n = ps.length;
  if (!n) return null;
  if (ps.filter((p) => p.done).length < n * LUCK_MIN_RATE) return { kind: "low" };
  const rng = mulberry32(seedOf(ps)), per: number[] = [];
  for (let k = 0; k < draws; k++) {
    let spend = 0, done = 0;
    for (let i = 0; i < n; i++) { const p = ps[Math.floor(rng() * n)]!; spend += p.cost; if (p.done) done++; }
    per.push(done ? spend / done : Infinity);
  }
  per.sort((a, b) => a - b);
  const lo = per[Math.floor(draws * 0.025)]!, hi = per[Math.ceil(draws * 0.975) - 1]!;
  return Number.isFinite(hi) ? { kind: "band", lo: round1(lo), hi: round1(hi) } : { kind: "low" };
}
