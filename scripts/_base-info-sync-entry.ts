// _base-info-sync.mjs の中身 (2026-12-24 ジン部長): エンジンが持つベースの要求とスキルを返す。ホバーの表 base-info.json と比べる側は .mjs
import { htcBaseInfo } from "../src/services/htc/patch";
import { loadPatchSync } from "./_htc-bridge-entry";
import { reqOfItem } from "../src/services/craft-stage/stage-bases";
import type { StageItem } from "../src/services/craft-stage/types";

export interface EngineBase { req: { level?: number; str?: number; dex?: number; int?: number } | null; grants: string[] | null; cls: string }

export function engineBases(): Record<string, EngineBase> {
  loadPatchSync();
  const out: Record<string, EngineBase> = {};
  for (const [en, b] of Object.entries(htcBaseInfo())) {
    const item = { base: en, prefixes: [], suffixes: [], augments: [] } as unknown as StageItem;
    const g = (b as { grants?: Array<{ en: string }> }).grants;
    out[en] = { req: reqOfItem(item), grants: g ? g.map((x) => x.en) : null, cls: b.cls };
  }
  return out;
}
