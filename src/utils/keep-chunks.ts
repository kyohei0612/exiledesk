/**
 * keep-chunks.ts — 文を「中で折らないかたまり」と地の文に分ける (2027-01-01、ブラック 274 の急がない残り 1)。
 * 12-30 のオーナーのスマホ (iPhone の Chrome) で、カードの MOD の行が「5(5-」/「6)%」、棚の札が「高貴なオーブ (」/「上級)」と
 * 数の範囲・カッコの中で折れていた。かたまり = 数 (符号・小数・範囲「5-6」・% 付き) と、カッコの中 (前に付いた数と後ろの % ごと)。
 * かたまりの前と後ろでは今までどおり折れる (地の文の折り方は変えない)。描くのは components/ui/KeepWrap.vue。
 * 相場の表 (アプリの持ち物) などほかの画面もこの形を使える。
 */
export type KeepPart = { t: string; keep: boolean };

/** カッコの中 (前の数・後ろの % ごと) | 数 (範囲・% ごと) */
const KEEP = /[+\-−]?\d*(?:\.\d+)?[(（][^()（）]{1,24}[)）]%?|[+\-−]?\d+(?:\.\d+)?(?:[-–~〜]\d+(?:\.\d+)?)?%?/g;

export function keepChunks(s: string): KeepPart[] {
  const out: KeepPart[] = [];
  let at = 0;
  for (const m of s.matchAll(KEEP)) {
    const i = m.index ?? 0;
    // 1 字のかたまり (「5」だけなど) は折れる所が無いので地の文のまま
    if (m[0].length < 2) continue;
    if (i > at) out.push({ t: s.slice(at, i), keep: false });
    out.push({ t: m[0], keep: true });
    at = i + m[0].length;
  }
  if (at < s.length) out.push({ t: s.slice(at), keep: false });
  return out;
}
