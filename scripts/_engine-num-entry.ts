/**
 * _engine-num-entry.ts — engine-num-table.mjs が束ねる入口 (12-04、決まりの機械管理を engine.md へ広げる段 3)。
 * 紙 engine.md の数・一覧を写している行 (E-xx) の正になるコードの定数を集める。値はここで決めない (元の場所の物を出すだけ)。
 */
export { REQ_LEVEL_RATIO } from "../src/services/craft-stage/stage-bases";
export { CURRENCY_FLOOR } from "../src/vendor/poe2htc/engine/types";
export { ANCIENT_BONE_FLOOR, DESECRATION_EXCLUSIVE_COUNT } from "../src/vendor/poe2htc/engine/probability";
export { DEFAULT_LIMITS } from "../src/vendor/poe2htc/engine/item";
export { CHAOS_FLOOR } from "../src/services/craft-stage/spec/orb-specs";
export { MAGIC_LIMIT, GNAWED_MAX_ILVL } from "../src/services/craft-stage/stage-core";
export { RARE_START_BASES } from "../src/services/craft-stage/spec/judge";
export { UNIQUE_ONLY } from "../src/services/items/base-catalog";
export { OMEN_EXCLUSIVE, ALL_OMEN_SPECS } from "../src/services/craft-stage/spec/omen-layer";
export { jaOfOmen } from "../src/services/htc/game-names";
export { INFUSER_CORRUPT_P, ARCHITECT_DESTROY_P } from "../src/services/craft-stage/apply-extra";
export { CATALYSING_PER_PCT, OVER_PER_PCT, CATALYSING_FULL_PCT } from "../src/services/htc/catalysing-multiplier";
export { SANCTIFY_MIN, SANCTIFY_MAX } from "../src/services/craft-stage/stage-tuning";
export { MARK_FLOOR_RATIO } from "../src/services/craft-stage/spec/desecrate-specs";
export { QUALITY_STEP_ITEM_ROLLS } from "../src/services/craft-stage/apply-act";
export { BASE_MAX_QUALITY, RAISED_MAX_QUALITY, INFUSER_OVER_QUALITY, ABSOLUTE_MAX_QUALITY } from "../src/services/htc/quality";
export { CATALYST_ROLLS } from "../src/services/craft-stage/spec/parts";
export { QUALITY_PER_CATALYST } from "../src/services/htc/catalysing-setup";
