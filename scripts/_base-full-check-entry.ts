/**
 * _base-full-check-entry.ts — _base-full-check.mjs が束ねる入口 (2026-12-24、オーナー「ベースもフルチェクして」)。
 * エミュが画面に出すベースの形を、アプリと同じ関数で読む (自前で組まない)
 */
export { loadPatchSync } from "./_htc-bridge-entry";
export { classOfBase } from "../src/services/htc/bridge";
export { baseCatalog, UNIQUE_ONLY, isRemovedBase } from "../src/services/items/base-catalog";
export { htcBaseInfo } from "../src/services/htc/patch";
export { baseStatsOf, reqOfItem } from "../src/services/craft-stage/stage-bases";
export { runeforgedOf } from "../src/services/craft-stage/stage-runeforged";
export { baseArtFile } from "../src/components/art/base-art";
export { DEF } from "../src/services/craft-stage/defence";
export { socketCapOf } from "../src/services/craft-stage/stage-runes";
