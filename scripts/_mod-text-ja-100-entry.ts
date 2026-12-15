/**
 * _mod-text-ja-100-entry.ts — build-mod-text-ja-100.mjs が束ねる入口 (2026-12-15)。データはアプリと同じ applyExtras を通した物
 * htcBaseInfo = ベースの地の行 (loadPatchSync の後に読む。12-15 矢筒の地の行の英語の残りの見張り)
 */
export { loadPatchSync } from "./_htc-bridge-entry";
export { htcBaseInfo } from "../src/services/htc/patch";
export { jaOfModLine, jaOfMod } from "../src/services/htc/mod-text";
