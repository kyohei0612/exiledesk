/**
 * mod-range.ts — MOD の 1 行の後ろに添える段の幅 (U-10d)。エミュ・シミュ・デイリーのカード (StageItemCard) で 1 つの書き方。
 * 行の数はそのまま (品の実の値。シミュの完成形・デイリーのお題は段の下限 = S-202 ②・D-60e2)、後ろに薄い字でその MOD 自身の段の幅「スピリット +47 (47-50)」。
 * 狙いの MOD は狙いの段そのものの幅 (T3 以上なら T3 の幅。上は札のティアで分かる、オーナー 11-27「下限で以上って書いてんだから下限の数字の幅で表示でいいよ
 * ｔ３ならＴ３の幅で完成形に表示させる感じで。ティア見たら分かるしね」)。品質で伸びる MOD は伸びた後の幅 (カードの数と同じ boostedMod)。
 * 幅の数はエンジンの段 (tierDisplayRanges) から引くだけで、部品の中で作らない (U-02)。もとはシミュの goal-range.ts (sim-amu-tier2、未 push) を吸った物。
 */
import { boostedMod, tierDisplayRanges, type PatchData, type StageItem, type StageMod } from "../../../services/craft-stage/engine";

/** 減少の文 (データの値は負、文は正の数で出す) */
const DOWN = /減少|低下|少なく|短く|遅く|reduced|less|slower|shorter/i;

/** 1 つの値の幅の字 (減少の文で値が負の時は正の向きで小さい方から) */
function span(lo: number, hi: number, down: boolean): string {
  let [a, b] = [Math.min(lo, hi), Math.max(lo, hi)];
  if (down && b <= 0) [a, b] = [-b, -a];
  return `${a}-${b}`;
}

/**
 * 行の後ろに添える幅「(47-50)」(値が 2 つの MOD は「(10-15 / 20-25)」)。text = 行に出している文 (減少の向きを見るだけ)。
 * 出さない (null): 数の無い MOD・未発現・段が引けない・数の数が段と合わない・幅が全部 1 点 (スペルスキルのレベル +3 など)
 */
export function modRangeTail(data: PatchData | null | undefined, item: StageItem, m: StageMod, text: string): string | null {
  const p = modRangeParts(data, item, m, text);
  return p ? `(${p.join(" / ")})` : null;
}

/** 値ごとの幅「47-50」(値の数と同じ長さ。出さない条件は modRangeTail と同じ = null) */
function modRangeParts(data: PatchData | null | undefined, item: StageItem, m: StageMod, text: string): string[] | null {
  if (!data || !m.values.length || m.unrevealed) return null;
  const tier = data.mods.get(m.modId)?.tiers[m.tierIndex];
  if (!tier) return null;
  const rs = tierDisplayRanges(tier);
  if (rs.length !== m.values.length) return null;
  const boost = (vs: number[]): number[] => boostedMod(item, { ...m, values: vs }, data)?.values ?? vs;
  const lo = boost(rs.map((r) => r[0]!)), hi = boost(rs.map((r) => r[1]!));
  if (lo.every((a, i) => a === hi[i])) return null;
  const down = DOWN.test(text);
  return lo.map((a, i) => span(a, hi[i]!, down));
}

/**
 * 値のすぐ後ろに幅を入れた文 (スイッチ modRangeInline、オーナー 12-01「見本などの表示を MOD と合わせて。（）の位置が後方だと見ずらい」→ B):
 * 「25(25-29)から37(37-45)の火ダメージをアタックに追加する」。行の数を文の中で順に探して (向きは正負を問わない) その後ろに付ける。
 * 数が文の中に順に見つからない時は null (後ろに添える今の出し方のまま)。幅が 1 点の値には付けない
 */
export function modRangeInline(data: PatchData | null | undefined, item: StageItem, m: StageMod, text: string, vals: readonly number[]): string | null {
  const parts = modRangeParts(data, item, m, text);
  if (!parts || parts.length !== vals.length) return null;
  const toks = [...text.matchAll(/\d+(?:\.\d+)?/g)];
  let out = "", at = 0, k = 0;
  for (const t of toks) {
    if (k >= vals.length) break;
    if (Math.abs(vals[k]!) !== Number(t[0])) continue;
    const end = t.index! + t[0].length;
    out += text.slice(at, end) + (/^(\d+)-\1$/.test(parts[k]!) ? "" : `(${parts[k]})`);
    at = end;
    k++;
  }
  return k === vals.length ? out + text.slice(at) : null;
}
