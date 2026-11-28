/**
 * recipe-defs.ts — 決めた順番で作るシミュレーションの型と小さな決まり (recipe-sim.ts から分けた。2026-10-16、500 行の決まり)。
 * 回す側の recipe-sim.ts・recipe-pattern-run.ts は 11-02 に消した (どこからも使っていなかった)。membersOf は keep-compare.ts・quiz-build.ts が読む
 */
import type { MissRule, PatternKind } from "./pattern";

export type RecipeMethod = "exalt" | "chaos" | "augment" | "desecrate" | "essence" | "fracture";
/**
 * 狙いの 1 手順。alts があれば「どれか 1 つが付けば当たり」(2026-10-05 オーナー「マークスマンの MOD をプレで複数選んで狙いたい。
 * その 1 つの MOD の所は他の MOD でも当たりとする」)。alts は modId と同じ側・同じ付け方 (普通 / 冒涜) の物だけ
 */
export interface RecipeTarget {
  modId: string; minTierIndex: number; method: RecipeMethod; alts?: ReadonlyArray<{ modId: string; minTierIndex: number }>;
  /** 候補 (本体 + alts) のうちいくつ付けば当たりか (既定 1。2026-10-05 オーナー「どれか 2 つとかも選ばせたい」)。その数だけ枠を使う */
  need?: number;
}
/** その手順で当たりになる MOD (本体 + alts) */
export const membersOf = (t: Pick<RecipeTarget, "modId" | "minTierIndex" | "alts">): Array<{ modId: string; minTierIndex: number }> => [{ modId: t.modId, minTierIndex: t.minTierIndex }, ...(t.alts ?? [])];
/**
 * 候補のうちいくつ付けば当たりか (どれか N つ)。冒涜の手順でも N はそのまま: 冒涜で付けるのは候補のどれか 1 つ (冒涜の MOD は
 * アイテムに 1 つまで)、残りの N − 1 つは高貴で付ける (2026-10-05 オーナー「3 つのうちどれかは 3 つのうちどれが当たりでも可能とする話、
 * 今回の奴に関しては結局 3 パターンいる」)
 */
export const needOf = (t: RecipeTarget): number => Math.max(1, Math.min(t.need ?? 1, membersOf(t).length));
/** パターンの 1 手 (pattern.ts の手を狙いとつないだ物。打つ物はエッセンス以外セットで決まる) */
export interface CompiledStep {
  kind: PatternKind; currency: string; omens: string[];
  /** 狙う MOD の手順 (無ければ付ける物の無い手: 消去・ルーン) */
  target: RecipeTarget | null;
  /** 偉大の手で片方当たった後、残りを打つ手 (無ければ偉大だけ外す) */
  single?: { kind?: PatternKind; currency: string; omens: string[] };
  /** この手の間に消えた MOD (modId) → 戻る手の番号 (パターンの中の 0 始まり) */
  lostGoto?: Record<string, number>;
  /** ルーンを差す手の英語名 */
  rune?: string;
  onMiss: MissRule;
  /** 打って作るパターンの手 (ADR-002)。前の手の狙いが消えても自動で取り直さない (消えた形の手はユーザーが決めている) */
  play?: boolean;
  /** 反対の側に残っているはずの前の手の狙いの数 (打って作るパターン)。減っていたら揃っていても形の手で決める */
  gNeed?: number;
  /** 1 MOD 残し消去の戻り先 (並べた後の番号) */
  resetTo?: number;
  /** 両側の狙いのカオス (打って作る、side any): 打つ前に外れを 1 つまで消去で減らす */
  spam?: boolean;
  /** 揃った後の行き先 (無ければ次の手。pat.length = 完成の確かめ) */
  next?: number;
  /** 揃った後、当たった MOD の側で分ける行き先 */
  branch?: { prefix: number; suffix: number };
  /** 外す時の打つ物 + お告げ (無ければ自動)。kind はパーフェクトエッセンス (一番安い物を選ぶ)・冒涜 (発現まで) を見分ける */
  miss?: { kind?: PatternKind; currency: string; omens: string[] };
  /** お告げ無しの消去で反対の側が消えたら、もう一度消去 (PatternStep.otherGone) */
  otherGone?: "annul";
  /** お告げ無しの消去で外す時、外れが反対の側に付いたら消さずにもう一度打つ (PatternStep.otherJunk) */
  otherJunk?: "keep";
  /** 状況ごとの反応 (PatternStep.on をセットに直した物。goto は並べた後の番号) */
  /** 結果の状態ごとの行動 (PatternStep.policy をセットに直した物。キーは `${当たり}-${ハズレ}` (狙いの側)) */
  policy?: Record<string, { act?: { kind?: PatternKind; currency: string; omens: string[] }; pre?: Array<{ currency: string; omens: string[] }>; then?: "next" | "restart" | "goto" | "reset" | "miss"; goto?: number; keep?: number }>;
  on?: Partial<Record<"pre_full" | "partial" | "miss_t" | "miss_o" | "miss", { pre?: { kind?: PatternKind; currency: string; omens: string[] } | null; then: "repeat" | "next" | "restart" | "goto"; goto?: number; again?: { kind?: PatternKind; currency: string; omens: string[] } | null }>>;
  /**
   * 「残り」の手の元の手 (パターンの中の番号)。この手の間に候補が消えても、まだ 1 つでも付いていればこの手を続け、全部消えたら元の手へ
   * (2026-10-08 オーナー「全部消えたら高貴 → 2 手目へ戻る流れ、消去はそのまま普通の消去」)
   */
  restFrom?: number;
}
export interface RecipeRun {
  done: boolean; cost: number; steps: Array<{ currency: string; omen: string | null }>; seed: number; reason?: string;
  /** 白から作り直した時の、最後の作り直しの手の番号 (再生はここから。前の手は費用にだけ入る) */
  replayFrom: number;
  /** 使った白のベースの数 (始めの 1 個 + 作り直し。付いた状態で始めた時は 0) */
  bases: number;
  /** 終わった時に付いていた狙いの MOD (固定以外) */
  hits?: string[];
  /** パターンの手ごと (並べた後の番号): その手のカレンシーを打った数と、その手にいる間にかかった費用 (外しの消去なども込み)。「この手だけ回す」用 */
  stepPresses?: number[];
  stepCost?: number[];
}
