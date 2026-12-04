/**
 * _pre-deploy-daily.ts — 出す前の見張りの前後の比べ (U-88) のデイリーの 1 行: 本番の型 (D1 daily_samples の 326 品、scripts/pre-deploy-samples/daily-samples.json) で
 * お題を組む計算 (D-06 型 → 狙い・D-04b エッセンス・D-06 週の予定・D-82 予定 → お題・やさしいの狙い・D-03g フラクチャー禁止) を回し直す。
 * 12-04 デイリー部長が一度きりで回した「HEAD と今で同じ入口を束ねて違い 0」を、版ごとに控えて前の版と比べる形にした (デザイン部長、ブラック 263 の表 1 ②)。
 * 日は決めた 2 週 (見本の週 11-16〜 と、日の門をまたぐ 11-30〜)。結果は「鍵 → 値」の平たい形。scripts/pre-deploy-guard.mjs が比べる
 */
import sampleFile from "./pre-deploy-samples/daily-samples.json";
import type { PatchData } from "../src/services/craft-stage/engine";
import { aimsOfSample, easyAims, essenceSwap, planWeek, topicOfPlan, TOPIC_ILVL, type DailySample, type GenAim } from "../src/views/daily/daily-gen";
import { noFracOf } from "../src/views/daily/daily-cost";
import { seedOfDay } from "../server/live/src/daily/time";
import { loadPatchSync } from "./_htc-bridge-entry";

const WEEKS = [
  ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21", "2026-11-22"],
  ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"],
];

const aimsKey = (a: readonly GenAim[] | null | undefined): string | null =>
  a ? a.map((x) => `${x.modId}:${x.tier}${x.anyEle ? "*ele" : ""}${x.noFrac ? "*nofrac" : ""}`).join(",") : null;

export function run(): Record<string, unknown> {
  const samples = (sampleFile as unknown as { samples: DailySample[] }).samples;
  const data: PatchData = loadPatchSync();
  const out: Record<string, unknown> = {};
  for (const s of samples) {
    const aims = aimsOfSample(data, s, TOPIC_ILVL);
    out[`aims:${s.id}`] = aimsKey(aims);
    if (aims) out[`ess:${s.id}`] = aimsKey(essenceSwap(data, s.base, TOPIC_ILVL, aims, samples).aims);
  }
  for (const days of WEEKS) {
    const plan = planWeek(data, days, samples, []);
    plan.forEach((p, i) => {
      const day = days[i]!;
      out[`plan:${day}`] = p ? `${p.slot}|${p.base}|${p.sampleId}` : null;
      const t = p ? topicOfPlan(data, p, samples) : null;
      out[`topic:${day}`] = t ? `${t.base}|${t.sampleId}|${aimsKey(t.aims)}` : null;
      if (!t) return;
      out[`easy:${day}`] = aimsKey(easyAims(data, t.base, t.ilvl, t.aims, seedOfDay(day), day));
      out[`nofrac:${day}`] = JSON.stringify(noFracOf(day, t.aims) ?? null);
    });
  }
  return out;
}
