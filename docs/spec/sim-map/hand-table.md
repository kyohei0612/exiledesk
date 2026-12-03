<!-- node scripts/sim-rule-map.mjs --write で作る。手で書き換えない。正は紙 (sim-rules-*.md) とコードのコメントの印 -->
# 地図 — sim-rules-hand-table.md の行 → コード

直の印 = コメントに行の名前 (`hand-table A1` の形)。古い印 = 「元」の S-xx で引いた候補 (2 行以上に当たる S-xx は「ほか n 行」)。場所は ファイル:関数。

| 行 | コード | 直の印 | 古い印の候補 |
|---|---|---|---|
| A0 | ○ | — | — |
| A1 | ○ | — | — |
| A2 | ○ | — | — |
| A3 | ○ | — | — |
| A4 | ○ | — | — |
| A5 | ○ | — | — |
| A6 | ○ | — | — |
| A7 | ○ | — | — |
| A8 | ○ | — | — |
| A9 | ○ | — | — |
| A10 | ○ | — | — |
| A11 | ○ | — | — |
| A12 | ○ | — | — |
| A13 | ○ | — | — |
| A14 | ○ | — | — |
| A15 | ○ | — | — |
| A16 | ○ | src/views/simulator/tree/tree-hand-result.ts:RESULT | src/services/simulator/sim-engine/hand-effect.ts:fillCatalyst (S-31b ほか 5 行)・src/services/simulator/tree/tree-check.ts:afterCat (S-31b ほか 5 行)・src/services/simulator/tree/tree-judge.ts:afterQuality (S-31b ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:boxOutcomeRaw (S-31b ほか 5 行) ほか 4 |
| A17 | ○ | — | src/services/simulator/sim-engine/hand-effect.ts:fillCatalyst (S-31b ほか 5 行)・src/services/simulator/tree/tree-check.ts:afterCat (S-31b ほか 5 行)・src/services/simulator/tree/tree-judge.ts:afterQuality (S-31b ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:boxOutcomeRaw (S-31b ほか 5 行) ほか 4 |
| A18 | ○ | — | — |
| A19 | ○ | — | — |
| A20 | ○ | — | — |
| A21 | ○ | — | — |
| A22 | ○ | — | — |
| A23 | ○ | — | — |
| A24 | ○ | — | — |
| A25 | ○ | — | — |
| A26 | ○ | src/services/simulator/tree/tree-outcome.ts:possibleOutsIn | — |
| A27 | ○ | src/services/simulator/tree/tree-divine.ts:DIVINE_GE・src/services/simulator/tree/tree-migrate.ts:out・src/services/simulator/tree/tree-model.ts:setHand・src/services/simulator/tree/tree-recipe-v1.ts:divineHitKey | — |
| A28 | ○ | — | — |
| B0 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B1 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B2 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B3 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B4 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B5 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B6 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B7 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B8 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B9 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B10 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| B11 | ○ | — | src/services/simulator/tree/tree-mates.ts:(頭) (S-161 ほか 11 行)・src/services/simulator/tree/tree-mates.ts:fr (S-161 ほか 11 行)・src/services/simulator/tree/tree-row-verdict.ts:(頭) (S-161 ほか 11 行) |
| C1 | ○ | src/services/simulator/tree/tree-box-table.ts:HAND_NOTES | — |
| C2 | ○ | src/services/simulator/tree/tree-box-table.ts:HAND_NOTES | src/services/simulator/tree/tree-frac-pick.ts:junkKeyOf (S-41 ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:handOutcome (S-41 ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:nextKeyed (S-41 ほか 5 行)・src/services/simulator/tree/tree-sure-frac.ts:(頭) (S-41 ほか 5 行) ほか 3 |
| C3 | ○ | src/services/simulator/tree/tree-box-table.ts:HAND_NOTES | src/services/simulator/sim-engine/hand-effect.ts:fillCatalyst (S-31b ほか 5 行)・src/services/simulator/tree/tree-check.ts:afterCat (S-31b ほか 5 行)・src/services/simulator/tree/tree-judge.ts:afterQuality (S-31b ほか 5 行)・src/services/simulator/tree/tree-outcome.ts:boxOutcomeRaw (S-31b ほか 5 行) ほか 4 |
