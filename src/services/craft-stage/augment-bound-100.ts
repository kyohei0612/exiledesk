/**
 * augment-bound-100.ts — 1.0.0 で名指しでソケットバウンドになったオーグメント (E-77a の 1.0 の行)。表 (augment-rules.json) は 0.4 の説明文のまま。
 * エンジン (augment-rules.ts の boundIn100) とカードの上の説明文 (currency-hover.ts) が同じ一覧を読む。重い表を引かない軽い置き場。
 * 原文: "The Astrid's Creativity Rune is now Socket-Bound." (docs/org/research/notes/poe2-683-craft/list-2.md [1366])。
 * アルダーの遺産 ("Aldur's Legacy Runes are now Socket-Bound.") は上限の種類 AldursLegacyLimit1 で augment-rules.ts が決める
 * (ルーン系の 1.0 = runes100On() と一緒。その時はカードの文も 1.0 のデータで見直す)
 */
export const BOUND_IN_100_EN: readonly string[] = ["Astrid's Creativity"];
