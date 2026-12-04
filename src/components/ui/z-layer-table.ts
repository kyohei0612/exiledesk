/**
 * z-layer-table.ts — 重なりの段 (z-index) の表 (shared-ui U-15・U-17 ④。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。段は各部品が Tailwind の class や style で持つ (持ち場ごと) ので、台本 scripts/shared-ui-table.mjs が
 * ① 行ごとの at (ファイルにその字が有るか) と ② src の中の 1000 以上の段がみな表にあるか を照らす (ずれたら止まる)。紙の表もここから作る (手で書き換えない)。
 * 決まり: 1000 以上はチュートリアル専用 (幕 1100・光る枠 1200・札 1300)。画面の部品・帯・窓は 1000 未満。例外は下の「例外」の行だけ。
 * import を持たない (台本が node で直に読むため)。
 */

export interface ZLayer {
  /** 紙に出す名前 */
  ja: string;
  /** 段 (紙に出す字。1400 + i のような式も) */
  z: string;
  /** 組: 窓 = 1000 未満の窓 / チュートリアル = チュートリアル専用 / 例外 = 1000 以上に置いてよい画面の物 */
  group: "窓" | "チュートリアル" | "例外";
  /** 置き場のファイル (repo の根から) と、そこに有るはずの字 */
  at: { file: string; has: string };
}

/** 並びは段の低い順 (紙の並び) */
export const Z_LAYERS: readonly ZLayer[] = [
  { ja: "窓 (ModalShell)", z: "300", group: "窓", at: { file: "src/components/ui/ModalShell.vue", has: "'z-[300]'" } },
  { ja: "確かめの窓 (ModalShell の layer=\"confirm\")", z: "310", group: "窓", at: { file: "src/components/ui/ModalShell.vue", has: "'z-[310]'" } },
  { ja: "チュートリアルの幕", z: "1100", group: "チュートリアル", at: { file: "src/views/simulator/tutorial/SimTutorialGuide.vue", has: "z-[1100]" } },
  { ja: "チュートリアルの作り台の選びの枠 (開発の道具)", z: "1199", group: "チュートリアル", at: { file: "src/views/simulator/tutorial/SimTutorialEditor.vue", has: "z-[1199]" } },
  { ja: "チュートリアルの光る枠", z: "1200", group: "チュートリアル", at: { file: "src/views/simulator/tutorial/SimTutorialGuide.vue", has: "z-[1200]" } },
  { ja: "チュートリアルの札", z: "1300", group: "チュートリアル", at: { file: "src/views/simulator/tutorial/SimTutorialGuide.vue", has: "z-[1300]" } },
  { ja: "ホバーのカード (HoverStack、重なるごとに +1)", z: "1400 + i", group: "例外", at: { file: "src/components/decor/HoverStack.vue", has: `:z="1400 + i"` } },
  { ja: "ホバーのカード (ルーンフォージ版のベースの一覧)", z: "1400", group: "例外", at: { file: "src/views/craft-stage/StageRuneforgedBases.vue", has: `:z="1400"` } },
  { ja: "乗せて開く説明 (HelpTip)", z: "1400", group: "例外", at: { file: "src/components/ui/HelpTip.vue", has: "fixed z-[1400]" } },
  { ja: "乗せて開く説明 (MOD の名前の説明 ModNameTip)", z: "1400", group: "例外", at: { file: "src/components/for-share/mod-list/ModNameTip.vue", has: "zIndex: 1400" } },
  // ↓ 12-04 に例外へ足した 2 つ (今の動きのまま。オーナー 12-04「おすすめ」= ア、ブラック 263 経由)
  { ja: "シミュの木の畳みで滑る箱 (vue-flow の箱の中だけの段。外の窓・幕とは比べない)", z: "3000", group: "例外", at: { file: "src/views/simulator/tree/use-fold-slide.ts", has: "z-index:3000" } },
  { ja: "スマホの縦持ちの向きの幕 (TurnSideways、U-53d。全部を覆う)", z: "2147483000", group: "例外", at: { file: "src/components/for-share/TurnSideways.vue", has: "z-index: 2147483000" } },
];

/** 台本が src の中で探す 1000 以上の段の字 (Tailwind の z-[n]・CSS の z-index・style の zIndex・部品の :z) */
export const Z_SCAN = String.raw`z-\[(\d{4,})\]|z-index: *(\d{4,})|zIndex: *(\d{4,})|:z="(\d{4,})`;
