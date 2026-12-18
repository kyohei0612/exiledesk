/**
 * blood-mods.ts — 血の小瓶 (ブラッドマーク) のリフォージで付く専用の「ブラッド MOD」(E-43)。
 * 中身は poe2db us の部位の頁の bloodmark の段 (12-14 に出た 185 段のうちトラップの頁の 2 段を除く 183 段 = 64 種、部位ごと。
 * scripts/build-blood-mods-100.mjs → blood-mods-100.json。オーナー 12-14「表に替える」)。前の仮ブラッド MOD 10 個 (12-09) はやめた。
 * 重みは poe2db もクライアント 1.0.0.1 も全部 1 (未公開) なので、表の中は同じ重み BLOOD_WEIGHT の仮置き。
 * 血の小瓶のリフォージはこの表の中だけから引く (一般の MOD は混ぜない。apply-mark.ts の markDrawOf。オーナー 12-18「ブラッドモッドのなかで確定やでブラッドマークは」)。
 * エンジンの MOD の表 (htc/patch.ts の applyExtras の最後) にも足してある = × で外す・MOD 一覧・確率の表など id で引く所が見つけられる (オーナー 12-09)。
 * 部位の置き場 (pools) には入れないので、カオス・高貴などの一般の抽選には出ない (エッセンス・冒涜専用の MOD が一般の置き場に無いのと同じ形)。
 */
import tableRaw from "./blood-mods-100.json";
import type { ItemBase, Mod, PatchData } from "../../vendor/poe2htc/engine/types";

interface BloodRow { id: string; families: string[]; name: string; level: number; text: string; textJa?: string; ranges: [number, number][]; stats?: string[]; pages: string[] }
const ROWS = (tableRaw as unknown as { mods: BloodRow[] }).mods;

/**
 * 表の中の 1 段の重み (仮置き)。poe2db の 1 は「未公開」の印なので使わず、全部同じ 1000 (オーナー 12-15「重みは全部1000で統一して」)。
 * 表の中だけから引くので、どの段も同じ出やすさ (1 / その部位の数)。本物の重みが出たら差し替える。
 */
export const BLOOD_WEIGHT = 1000;

/** 付いた MOD の id の頭 (ブラッド MOD か見分ける。品の MOD の札・色の目印に) */
export const BLOOD_MOD_PREFIX = "BloodVial/";
export const isBloodMod = (modId: string): boolean => modId.startsWith(BLOOD_MOD_PREFIX);

/** ブラッド MOD (サフィックス・1 段・MOD レベル 65) */
export const BLOOD_MODS: readonly Mod[] = ROWS.map((r) => ({
  id: `${BLOOD_MOD_PREFIX}${r.id}`,
  source: "normal",
  type: "suffix",
  // 系統の無い段 (Grants Skill など) は MOD ごとの系統 (ほかと重ならない)
  family: r.families[0] ?? `Blood_${r.id}`,
  ...(r.families.length > 1 ? { families: r.families } : {}),
  tags: [],
  text: r.text,
  ...(r.textJa ? { textJa: r.textJa } : {}),
  tiers: [{ name: r.name, ilvl: r.level, weight: BLOOD_WEIGHT, ranges: r.ranges, ...(r.stats ? { stats: r.stats } : {}) }],
}));

/** 部位の行 → poe2db の頁の名前 (scripts/_poe2db-common.mjs の pageOf と同じ) */
const pageOf = (cls: string): string => cls.replace(/^(Wands|Staves|Crossbows)_.*$/, "$1").replace(/^OneHand_/, "One_Hand_").replace(/^TwoHand_/, "Two_Hand_");
const BY_PAGE = new Map<string, string[]>();
for (const r of ROWS) for (const p of r.pages) BY_PAGE.set(p, [...(BY_PAGE.get(p) ?? []), `${BLOOD_MOD_PREFIX}${r.id}`]);
/** その部位で付くブラッド MOD の id (poe2db の頁に bloodmark の段が無い部位 = 矢筒・バックラー・フォーカス・セプターなどは空) */
export const bloodModIdsFor = (cls: ItemBase): readonly string[] => BY_PAGE.get(pageOf(cls.id)) ?? [];

/** データの MOD の表にブラッド MOD を足した物 (元のデータは変えない。htc/patch.ts が読み込みの最後に 1 回。置き場 pools は触らない) */
export const withBloodMods = (data: PatchData): PatchData => ({ ...data, mods: new Map([...data.mods, ...BLOOD_MODS.map((m) => [m.id, m] as const)]) });
