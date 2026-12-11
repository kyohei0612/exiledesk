/**
 * rng.ts — 決まった種の乱数 (回すたびに同じ分布になるように)
 *
 * シミュレーター ([[sim-route.ts]]) と作り方のツリーで共通に使う。
 */
export function mulberry32(seed: number): () => number { // E-82 乱数はこれ 1 つ
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 新しい種 (1〜2^31−1)。種を決めて mulberry32 に渡すだけの所はみなこれ (12-11 エミュ・チュートリアルの頼み。録画の種は呼ぶ側が先に見る) */
export function randomSeed(): number {
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint32Array) => Uint32Array } }).crypto;
  const n = c?.getRandomValues ? c.getRandomValues(new Uint32Array(1))[0]! : Math.floor(Math.random() * 4294967296);
  return (n % 2147483647) + 1;
}
