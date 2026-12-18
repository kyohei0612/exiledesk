/**
 * _poe2db-match-100-entry.ts — poe2db-crawl-match.mjs が束ねる入口 (2026-12-18、リサーチ長)。
 * 照らしの相手をアプリと同じ 1.0 の重ねにする (監査の紙 progress/audit-pre100-now.md の 17、ブラック 272 の A):
 *   ルーン系 = stage-runes-data.ts (stage-runes.json + stage-runes-100.json)・決まり = augment-rules.ts の augmentRule (1.0 の bound・limit)・
 *   説明文 = currency-hover.ts (currency-hover-*.json + currency-hover-100-*.json + アストリッドの文)
 */
import { RUNES_RAW, BONDED_RAW, runeEnNow } from "../src/services/craft-stage/stage-runes-data";
import { augmentRule } from "../src/services/craft-stage/augment-rules";
import { loadCurrencyHover, currencyHoverOf } from "../src/services/currency/currency-hover";
import { lang, type Lang } from "../src/i18n/lang";

export { RUNES_RAW, BONDED_RAW, runeEnNow, augmentRule };

/** 両方の言語の説明文 (1.0 を重ねた物) を読み込む */
export const loadHover = (): Promise<unknown> => Promise.all([loadCurrencyHover("en"), loadCurrencyHover("ja")]);
/** 鍵 (英語名をならした物) で引く。アプリと同じ currencyHoverOf を通す */
export const hoverOf = (l: Lang, key: string) => { lang.value = l; return currencyHoverOf(key); };
