/**
 * mod-chip-table.ts — MOD 表の小枠 (出やすさ・ティア・Lv・系統の数) の色の表 (shared-ui U-12r2 ⑤。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。色そのものは styles/mod-source.css に置き (CSS の方が速い)、台本 scripts/shared-ui-table.mjs が
 * 「表の各行の css の字が mod-source.css にあるか」を照らす (ずれたら止まる)。紙 shared-ui.md の U-12r2 の表もここから作る (手で書き換えない)。
 * 印は ModTable の data-chip。スイッチ modJumpHint2 の下。import を持たない (台本が node で直に読むため)。
 */

export interface ChipRule {
  /** 紙に出す名前 */
  ja: string;
  /** ModTable の data-chip の値 */
  chip: "share" | "tier" | "lv" | "count";
  /** 紙に出す色の名前 */
  color: string;
  /** 色の RGB (CSS の --chip) */
  rgb: string;
  /** mod-source.css にそのまま有るはずの字 (台本が照らす) */
  css: string;
}

/** 小枠の種類ごとの色 (オーナー 12-02「色変えて枠作って詰めたい」「右詰めで頼む」。並びは紙の並び) */
export const CHIP_RULES: readonly ChipRule[] = [
  { ja: "出やすさ", chip: "share", color: "金", rgb: "240, 208, 128", css: `[data-chip="share"] { --chip: 240, 208, 128; }` },
  { ja: "出やすさ (持っている物の確率の時)", chip: "share", color: "水色", rgb: "140, 205, 245", css: `[data-chip="share"].text-sky-200 { --chip: 140, 205, 245; }` },
  { ja: "ティア (段の表は T1 など)", chip: "tier", color: "緑", rgb: "130, 205, 150", css: `[data-chip="tier"] { --chip: 130, 205, 150; }` },
  { ja: "Lv", chip: "lv", color: "灰", rgb: "185, 185, 195", css: `[data-chip="lv"] { --chip: 185, 185, 195; font-weight: 400; }` },
  { ja: "「〇系統」の数 (節と列の見出し)", chip: "count", color: "灰", rgb: "200, 190, 170", css: `[data-chip="count"] { --chip: 200, 190, 170; font-weight: 400; }` },
];

/** 小枠の色を置く CSS (台本が照らす) */
export const CHIP_CSS = "src/styles/mod-source.css";
