/**
 * blood-mods.ts — 血の小瓶 (ブラッドマーク) で付く専用の「ブラッド MOD」の仮 (E-43、オーナー 12-09 予想
 * 「ブラッドマークは専用 MOD + 一般 MOD から最低 MOD レベル以上がランダムに選ばれる。専用 MOD は仮で 10 個くらい」)。
 * 中身は未公開なので marks-100.json の bloodMods (仮ブラッド MOD 1〜10。サフィックス・1 段・重みは一般の MOD と並ぶ値) から Mod を作る。
 * 公開後はこの配列を本物に差し替える (差し込み口はここ 1 か所)。一般のサフィックスと一緒に引く (apply-mark.ts の fixMark)。
 * エンジンの MOD の表 (htc/patch.ts の applyExtras の最後) にも足してある = × で外す・MOD 一覧・確率の表など id で引く所が見つけられる (オーナー 12-09)。
 * 部位の置き場 (pools) には入れないので、カオス・高貴などの一般の抽選には出ない (エッセンス・冒涜専用の MOD が一般の置き場に無いのと同じ形)。
 */
import marksRaw from "./marks-100.json";
import type { Mod, PatchData } from "../../vendor/poe2htc/engine/types";

interface BloodRow { n: number; w: number; ilvl: number; range: [number, number] }
const ROWS = (marksRaw as unknown as { bloodMods: BloodRow[] }).bloodMods;

/** 付いた MOD の id の頭 (ブラッド MOD か見分ける。品の MOD の札・色の目印に) */
export const BLOOD_MOD_PREFIX = "BloodVial/";
export const isBloodMod = (modId: string): boolean => modId.startsWith(BLOOD_MOD_PREFIX);

/** 仮のブラッド MOD (サフィックス・1 段) */
export const BLOOD_MODS: readonly Mod[] = ROWS.map((r) => ({
  id: `${BLOOD_MOD_PREFIX}Tmp${String(r.n).padStart(2, "0")}`,
  source: "normal",
  type: "suffix",
  family: `BloodMod${r.n}`,
  tags: [],
  text: `Provisional Blood Mod ${r.n}: #`,
  textJa: `仮ブラッド MOD ${r.n}: #`,
  tiers: [{ name: "", ilvl: r.ilvl, weight: r.w, ranges: [r.range] }],
}));

/** データの MOD の表にブラッド MOD を足した物 (元のデータは変えない。htc/patch.ts が読み込みの最後に 1 回。置き場 pools は触らない) */
export const withBloodMods = (data: PatchData): PatchData => ({ ...data, mods: new Map([...data.mods, ...BLOOD_MODS.map((m) => [m.id, m] as const)]) });
