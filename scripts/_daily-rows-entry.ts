/**
 * _daily-rows-entry.ts — 台本 scripts/daily-rows-table.mjs が束ねて読む入口 (12-04 デイリー部長)。
 * 表 daily-rows-table.ts と、表と同じかを見るコード (エンジンの部位・シミュの運の門と手の系統・称号) を 1 つにまとめて渡す
 */
import { ENGINE_CATEGORIES, clientClassOf } from "../src/services/mods/item-classes";
import { SLOTS, slotOfClass } from "../src/views/daily/daily-gen";
import { ALIGN_FROM, handFamily } from "../src/services/simulator/tree/tree-run-field";
import type { Hand } from "../src/services/simulator/tree/tree-model";
import { TITLES } from "../src/views/daily/daily-titles";
import { DAY_GATES } from "../src/views/daily/daily-rules-table";
import { ALIGN_FAMILY, COURSE_MARKS, NO_FRAC_AIMS, ROW_TEXT, TIER_RULE, WEEK_SLOTS } from "../src/views/daily/daily-rows-table";

/** 曜日の部位ごとの、今エンジンにある種類 (クライアントの部位の名前、エンジンの並び・重なりは 1 つ) */
const classesBySlot = (): string[][] => {
  const out: string[][] = WEEK_SLOTS.map(() => []);
  for (const c of ENGINE_CATEGORIES) {
    const k = clientClassOf(c);
    const i = k ? slotOfClass(k) : null;
    if (k && i != null && !out[i]!.includes(k)) out[i]!.push(k);
  }
  return out;
};

export const K = {
  WEEK_SLOTS,
  slotLabels: SLOTS.map((s) => [s.ja, s.en]),
  classes: classesBySlot(),
  engineClasses: [...new Set(ENGINE_CATEGORIES.map((c) => clientClassOf(c)).filter((k): k is string => !!k))],
  NO_FRAC_AIMS,
  TIER_RULE,
  COURSE_MARKS,
  ALIGN_FAMILY,
  familyOf: (key: string): string => handFamily({ currency: key } as Hand),
  alignCode: ALIGN_FROM,
  alignGate: DAY_GATES.align,
  titles: TITLES.map((t) => ({ id: t.id, ja: t.ja, rank: t.rank, ver: t.ver })),
  rowText: ROW_TEXT,
};
