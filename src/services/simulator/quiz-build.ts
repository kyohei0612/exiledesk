/**
 * quiz-build.ts — シミュの狙いの形 (SimTargetIn・付け方 SimMethod) と、狙いの付け方を決める methodOfTarget。
 * 前はシミュの入力からクイズのレシピを組む quizFromSim (ADR-003、2026-10-12) もあったが、呼ぶ所が無くなったので 11-23 に消した
 * (フラクチャーの候補がプレとサフィにまたがると 1 つ目の側だけで組む線が残っていた、調べ係の K2)。
 */
import type { QuizRule } from "./quiz-recipe";
import { methodsFor } from "./sim-methods";
import type { PatchData } from "../craft-stage/engine";
export interface QuizRules { v: 3; rules: Record<string, QuizRule[]> }
export type SimMethod = "exalt" | "chaos" | "augment" | "desecrate" | "essence" | "fracture";
export interface SimTargetIn { modId: string; minTierIndex: number; method: SimMethod; alts?: Array<{ modId: string; minTierIndex: number }>; need?: number; /** フラクチャー予定の狙い: 固定されなかった方も要る時の付け方 */ rest?: "exalt" | "chaos" | "desecrate" }

/** その MOD に使える付け方 (最初が既定) は sim-methods の methodsFor 1 本 (シミュの 2 狙う MOD と同じ) */
export { methodsFor };
export const methodOfTarget = (data: PatchData, t: { modId: string; method?: SimMethod }): SimMethod =>
  t.method === "fracture" ? "fracture" : t.method && methodsFor(data, t.modId).includes(t.method) ? t.method : methodsFor(data, t.modId)[0]!;

