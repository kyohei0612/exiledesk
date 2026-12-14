/**
 * mod-source-table.ts — MOD の特殊な出どころの絵と色の表 (shared-ui U-12p。12-04 決まりの機械管理を強くする、デザイン部長。オーナー 12-04「あ、い」)。
 * 正はこの表 1 枚。mod-source.ts が引き、紙 shared-ui.md の U-12p の表は台本 scripts/shared-ui-table.mjs がここから作る (手で書き換えない)。
 * 色の値は styles/mod-source.css の CSS 変数に置き、台本が「その変数がその値で CSS にあるか」を照らす (ずれたら止まる)。
 * MOD の節の種類 (エンジンの ModGroup) を足すと、ここに答え (絵・色) を書くまで型が通らない。
 * import を持たない (台本が node で直に読むため。型は import type だけ)。
 */
import type { ModGroup } from "../../../services/craft-stage/engine";

export interface SourceRule {
  /** 紙に出す名前 */
  ja: string;
  /** 絵 (public/ui-art/mod-src/<名前>.webp)。null = 絵なし */
  icon: string | null;
  /** ジュエルの時の絵 (無ければ icon) */
  jewelIcon?: string;
  /** 字・札・行の棒の色の CSS 変数 (styles/mod-source.css)。null = 色を変えない */
  color: "--mod-ess" | "--mod-tree" | "--mod-abyss" | null;
}

/** MOD の節の種類ごとの絵と色 (並びは紙の並び。ルーンの節の絵は下の RUNE_ICON でルーンごと) */
export const GROUP_SOURCE: Record<ModGroup, SourceRule> = {
  normal: { ja: "一般", icon: null, color: null },
  desecrated: { ja: "冒涜専用", icon: "desecrated", color: "--mod-abyss" },
  otherworldly: { ja: "異界 (変質した鎖骨)", icon: "otherworldly", color: "--mod-abyss" },
  essence: { ja: "エッセンス", icon: "essence", jewelIcon: "delirium", color: "--mod-ess" },
  perfect_essence: { ja: "パーフェクトエッセンス", icon: "essence", jewelIcon: "delirium", color: "--mod-ess" },
  special: { ja: "創生の樹など", icon: "genesis", color: "--mod-tree" },
  rune: { ja: "特殊 MOD のルーン (下の 6 つ)", icon: null, color: null },
  blood: { ja: "ブラッド MOD (血の小瓶、エミュの MOD 一覧だけ。絵はスイッチ modTabStone の下)", icon: "blood", color: null },
};

/** 特殊 MOD のあるルーン (エンジンの RUNES の pool の 6 つ) の英語名 → 絵 */
export const RUNE_ICON: Readonly<Record<string, string>> = {
  "Thrud's Might": "rune-thruds-might",
  "Uhtred's Sidereus": "rune-uhtreds-sidereus",
  "Kolr's Hunt": "rune-kolrs-hunt",
  "Katla's Gloom": "rune-katlas-gloom",
  "Vorana's Carnage": "rune-voranas-carnage",
  "Medved's Tending": "rune-medveds-tending",
};

/** 色の CSS 変数の値 (オーナー 12-01「エッセンス色B創生の樹C」)。台本が styles/mod-source.css の字と照らす */
export const SOURCE_COLORS: Readonly<Record<NonNullable<SourceRule["color"]>, { value: string; css: string; ja: string }>> = {
  "--mod-ess": { value: "#38b4f2", css: "--mod-ess: #38b4f2", ja: "エッセンス (濃い水色、案 B)" },
  "--mod-tree": { value: "#e09cff", css: "--mod-tree: #e09cff", ja: "創生の樹 (赤みの紫、案 C)" },
  "--mod-abyss": { value: "#86b84a", css: "--mod-abyss: #86b84a", ja: "冒涜と異界" },
};

/**
 * 目次の札の石の板の下からの光の色 (U-12p、スイッチ modTabStone。オーナー 12-15「C」= 暗い石の板に下から色の光・冒涜は冒涜の窓の絵)。
 * 種類ごと (CSS 変数のある物はその変数)。ルーンの節は下の RUNE_GLOW (ルーンの絵の色)
 */
export const TAB_GLOW: Readonly<Record<ModGroup, string>> = {
  normal: "var(--exile-color-mod-glow-normal)", desecrated: "var(--mod-abyss)", otherworldly: "var(--mod-abyss)", essence: "var(--mod-ess)", perfect_essence: "var(--mod-ess)",
  special: "var(--mod-tree)", rune: "var(--exile-color-mod-glow-rune)", blood: "var(--exile-color-mod-glow-blood)",
};
/** 特殊 MOD のルーンの光の色 (絵の色。メドヴェッドは銀白。値は src/style.css の --exile-color-mod-glow-*) */
export const RUNE_GLOW: Readonly<Record<string, string>> = {
  "Thrud's Might": "var(--exile-color-mod-glow-thrud)", "Uhtred's Sidereus": "var(--exile-color-mod-glow-uhtred)", "Kolr's Hunt": "var(--exile-color-mod-glow-kolr)",
  "Katla's Gloom": "var(--exile-color-mod-glow-katla)", "Vorana's Carnage": "var(--exile-color-mod-glow-vorana)", "Medved's Tending": "var(--exile-color-mod-glow-medved)",
};
