/**
 * feedback-scene-table.ts — 要望の「送った画面」ごとに何を添えるかの表 (shared-ui U-05e。段 3、12-04 デザイン部長。オーナー 12-03「機械的に管理しようルールを全て」)。
 * 正はこの表 1 枚。紙 shared-ui.md の U-05e の表は台本 scripts/shared-ui-table.mjs がここから作る (手で書き換えない)。
 * 送った画面 (ScenePage) を足すと、ここに答えを書くまで型が通らない。見分けの順 (どの画面か) は feedback-scene.ts の scenePage。
 * import を持たない (台本が node で直に読むため)。
 */

/** 送った画面 (窓の下にある画面。並びは紙の並び) */
export const SCENE_PAGES = ["emu", "sim", "daily", "routes", "tutorial", "recipes", "skins"] as const;
export type ScenePage = (typeof SCENE_PAGES)[number];

export interface SceneRule {
  /** 紙に出す名前 */
  ja: string;
  /** エミュの欄 (base・itemLevel・item・hand) とエミュのまとめ (作っている物・今の MOD・打った手・持っている物) を付ける */
  emu: boolean;
  /** 作りかけの木を開いて読み、木のまとめ (ベース・完成形・木の大きさ・最後に置いた手・開いた時の途中の未設定) と scene.tree を付ける。窓の下の一言も「今の木」 */
  tree: boolean;
  /** デイリーの欄 (scene.daily = 見ている所・お題の日・挑戦の状態・始めてからの分) を付ける */
  daily: boolean;
}

export const SCENE_RULES: Record<ScenePage, SceneRule> = {
  emu: { ja: "エミュ (クラフト台・ベース選び)", emu: true, tree: false, daily: false },
  sim: { ja: "シミュの木", emu: false, tree: true, daily: false },
  daily: { ja: "デイリー", emu: false, tree: true, daily: true },
  routes: { ja: "スパムシミュ", emu: true, tree: false, daily: false },
  tutorial: { ja: "使い方・コース", emu: false, tree: false, daily: false },
  recipes: { ja: "レシピ", emu: false, tree: false, daily: false },
  skins: { ja: "コスメ (スキン)", emu: false, tree: false, daily: false },
};

/** エミュの欄・まとめを付ける画面か */
export const emuScene = (p: ScenePage): boolean => SCENE_RULES[p].emu;
/** 木のまとめを付ける画面か (窓の下の一言も木の言い方) */
export const treeScene = (p: ScenePage): boolean => SCENE_RULES[p].tree;
