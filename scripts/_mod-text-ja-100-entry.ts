/**
 * _mod-text-ja-100-entry.ts — build-mod-text-ja-100.mjs が束ねる入口 (2026-12-15)。データはアプリと同じ applyExtras を通した物
 */
export { loadPatchSync } from "./_htc-bridge-entry";
export { jaOfModLine, jaOfMod } from "../src/services/htc/mod-text";
