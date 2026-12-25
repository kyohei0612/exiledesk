/**
 * _gem-names-trade.mjs — ジェムの日本語名をトレードの名前に合わせる部品 (2026-12-25 ジン、オーナー「トレード優先で合わせて欲しい」)。
 * 表は src/i18n/gem-names-trade-ja.json (トレード jp の写しとクライアント・poe2db で違う物だけ)。ジェムの名前の表を作る台本が、書き出す前にこれを通す。
 * 説明文・MOD の文の中の名前はクライアントの文のまま (トレードの MOD の文にも出ない) なので、逆引き (skill-grants) はクライアントの名前も引く
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** 英語名 → { trade: トレードの日本語名, client: クライアントの日本語名 } */
export const TRADE_JA = JSON.parse(readFileSync(resolve(ROOT, "src/i18n/gem-names-trade-ja.json"), "utf8")).names;
/** その英語名のジェムの日本語名 (トレードに違う名前があればそれ) */
export const tradeJa = (en, ja) => TRADE_JA[en]?.trade ?? ja;
/** その英語名のクライアントの日本語名 (トレードに合わせて名前を替えた物だけ。無ければ null) */
export const clientJaOf = (en) => TRADE_JA[en]?.client ?? null;
