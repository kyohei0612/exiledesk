/**
 * 提出の木 (recipe) の大きさの上限 (D-56・D-50h)。画面とサーバー (server/live/src/daily/api.ts) で同じ数を使う。
 * 数えるのは UTF-8 のバイト (D1 の 1 値の上限 2MB もバイト)。11-27 に 48KB → 1MB (オーナー「1mbは賛成いったん」)
 */
export const RECIPE_MAX = 1024 * 1024;
/** 木の UTF-8 のバイト数 */
export const recipeBytes = (s: string): number => new TextEncoder().encode(s).length;
/** 見せる KB (切り上げ) */
export const recipeKb = (b: number): number => Math.ceil(b / 1024);
/** 断られた時の訳の材料: 木の大きさと上限 (どちらも KB) */
export type RecipeLarge = { kb: number; maxKb: number };
