/**
 * client-100-bases.ts — クライアント 1.0.0.1 の装備のベース (E-10 の 1.0 の行。オーナー 12-11「まずｄｂと合わせて」。スイッチ client100 は 12-18 に片付けた = いつも当てる)
 *
 * 表は client-100-bases.json (scripts/build-client-100-bases.mjs)。今のエミュのベースとの差だけを持つ。
 *   bases[英語名] = 変わった所 (row = 新しいベースの置き場の行・cls・ja・lvl・implicits・implicitStats・grants・limits・stats・req・art・was = 前の英語名)
 *   gone = 1.0 に無い名前 (置き場の行と baseInfo から外す)。noRow = 置き場の行の無いベース (斧・爪・フレイル = poe2db が部位を disabled)。
 *   片手剣・両手剣・ダガー・トラップの行は db-100.json の rows (client-100.ts が足す)
 * 1.0 は英語名が入れ替わる (Falchion → Slaughter Blade など) ので、同じベースはクライアントの Id で見て名前を付け替えてある。
 * 元のデータ (extra-bases.json・stage-bases.json・stage-bases-pob.json・base-art.json) は書き換えない
 */
import table from "./client-100-bases.json";
import artJson from "./client-100-art.json";
import type { BaseInfo } from "./patch-types";
import type { ItemBase } from "../../vendor/poe2htc/engine/types";
import { implicitJa100 } from "./implicits-100";

type Implicit = { en: string; ja: string };
const HAS_JA = /[぀-ヿ一-鿿]/;
/**
 * クライアント 1.0 の日本語が英語のままの暗黙 MOD は、1.0 の暗黙の辞書 (implicits-100.json) の同じ英語の文の日本語を使う。
 * 12-15 最終チェック長・オーナー「あそこは暗黙MODって辞書登録ね」: 日本語の画面のベース選びで貫通の矢筒の暗黙 MOD が英語のままだった。
 * 辞書に無い行 (クロスボウの「… Projectiles of Merging Skills」= poe2db jp もゲームも英語) は英語のまま
 */
const jaImplicit = (base: string) => (l: Implicit): Implicit => {
  if (HAS_JA.test(l.ja)) return l;
  const ja = implicitJa100(base, l.en);
  return ja ? { en: l.en, ja } : l;
};
type ImplicitStat = { stats: Array<[string, number, number]>; tags: string[] };
type Stats = { cls: string; lvl?: number; armour?: number; evasion?: number; es?: number; block?: number; phys?: [number, number]; aps?: number; crit?: number };
type Req = { level?: number; str?: number; dex?: number; int?: number };
interface Entry {
  row?: string; cls?: string; was?: string; ja?: string; lvl?: number;
  implicits?: Implicit[]; implicitStats?: ImplicitStat[]; grants?: Array<{ en: string; level?: number }>;
  /** 同じ名前で暗黙だけ違う別物 (クライアントの Id が a / b / c の版 = poe2db の同じ名前のカード。トーナメントメイル・ツーストーンリングなど)。貼り付けの読みに使う */
  implicitVariants?: Implicit[][];
  limits?: { prefixes: number; suffixes: number } | null; stats?: Stats; req?: Req; art?: string;
}
const RAW = table as unknown as { bases: Record<string, Entry>; gone: string[] };
/**
 * ベルトのチャームスロット: クライアント 1.0 の BaseItemTypes は、新しい 4 種 (「Has 1 Charm Slot」) のほかのベルトに
 * チャームスロットの暗黙を持たない (書き出しの形。poe2db 1.0 の頁はどのベルトにも出す)。そのまま重ねると暗黙の行が消えるので、
 * E-15 の値「Has (1-3) Charm Slots」(オーナー 12-18「1〜3」= poe2db 1.0。パッチノート [1477] の 1〜2 とは違う決め、文だけ) を 1 行目に戻す
 */
const CHARM: Implicit = { en: "Has (1-3) Charm Slots", ja: "(1-3)個のチャームスロットを持つ" };
const isBelt = (en: string, e: Entry): boolean => e.cls === "Belts" || e.stats?.cls === "Belt" || /\bBelt$/.test(en);
const T = {
  ...RAW,
  bases: Object.fromEntries(Object.entries(RAW.bases).map(([en, e]) =>
    e.implicits && isBelt(en, e) && !e.implicits.some((l) => /Charm Slot/.test(l.en))
      ? [en, { ...e, implicits: [CHARM, ...e.implicits], implicitStats: [{ stats: [], tags: [] }, ...(e.implicitStats ?? [])] }]
      : [en, e])),
};
const on = (en: string): Entry | undefined => T.bases[en];

/** 置き場の行のベースの並びと baseInfo に 1.0 を当てる (patch.ts の applyExtras の baseInfo の後)。行の Map はその場で書き換える */
export function applyBases100(bases: Map<string, ItemBase>, info: Record<string, BaseInfo>): Record<string, BaseInfo> {
  const out = { ...info };
  const gone = new Set(T.gone);
  const moved = new Map<string, string>(); // 名前 → 1.0 の行 (新しい・行の替わるベース)
  for (const [en, e] of Object.entries(T.bases)) if (e.row) moved.set(en, e.row);
  for (const [id, cls] of bases) {
    const keep = (cls.bases ?? []).filter((n) => !gone.has(n) && (!moved.has(n) || moved.get(n) === id));
    const add = [...moved].filter(([n, row]) => row === id && !keep.includes(n)).map(([n]) => n);
    if (keep.length !== (cls.bases ?? []).length || add.length) bases.set(id, { ...cls, bases: [...keep, ...add].sort() });
  }
  for (const n of gone) delete out[n];
  for (const [en, e] of Object.entries(T.bases)) {
    const cur = e.was ? info[e.was] : info[en]; // 名前の入れ替わり (Arcane Raiment ↔ Enlightened Robe) は前の名前の行から
    if (!cur && !e.cls) continue;
    const next: BaseInfo = { ...(cur ?? { cls: e.cls!, ja: en, lvl: 0 }) };
    if (e.cls) next.cls = e.cls;
    if (e.ja != null) next.ja = e.ja;
    if (e.lvl != null) next.lvl = e.lvl;
    if (e.implicits) {
      next.implicits = e.implicits.map(jaImplicit(en));
      if (e.implicitVariants) next.implicitVariants = e.implicitVariants.map((v) => v.map(jaImplicit(en)));
      else delete next.implicitVariants;
    }
    if (e.grants) (next as { grants?: unknown }).grants = e.grants;
    if (e.limits === null) delete next.limits;
    else if (e.limits) next.limits = e.limits;
    out[en] = next;
  }
  return out;
}

/** 1.0 の暗黙の stat (patch.ts の implicitStatsOf が先に見る)。無ければ null */
export const implicitStatsBases100 = (en: string): ImplicitStat[] | null => on(en)?.implicitStats ?? null;
/** 1.0 の数値 (stage-bases の形)。無ければ null */
export const baseStats100 = (en: string): Stats | null => on(en)?.stats ?? null;
/** 1.0 の要求。無ければ null */
export const baseReq100 = (en: string): Req | null => on(en)?.req ?? null;
/** 1.0 の絵の鍵 (public/base-art/<鍵>.webp)。無ければ null */
const CUR_ART = (artJson as unknown as { currency: Record<string, string> }).currency;
/**
 * 石板 8 種の絵 (2026-12-25 ジン、E-18e)。クライアントの ItemVisualIdentity の Art/2DItems/Currency/PrecursorTablets/PrecursorTablet<名>.dds を
 * build-base-art-from-client.mjs が public/base-art に置く。照射・監督者・神殿は絵の名前が Generic・Boss・Incursion
 */
const TABLET_ART: Record<string, string> = Object.fromEntries(
  ([["Breach", "Breach"], ["Expedition", "Expedition"], ["Delirium", "Delirium"], ["Ritual", "Ritual"], ["Irradiated", "Generic"], ["Overseer", "Boss"], ["Abyss", "Abyss"], ["Temple", "Incursion"]] as const)
    .map(([n, a]) => [`${n} Tablet`, `Currency_PrecursorTablets_PrecursorTablet${a}`]),
);
export const baseArt100 = (en: string): string | null => on(en)?.art ?? CUR_ART[en] ?? TABLET_ART[en] ?? null; // カレンシーは 1.0 で増えた品 (client-100-art.json)
/** 1.0 の日本語名。無ければ null */
export const baseJa100 = (en: string): string | null => on(en)?.ja ?? null;
/** 1.0 で新しく置き場に入る名前 (新しいベース・名前の替わったベース)。取引所の一覧から外したベース (removed-bases.json) の札を当てない */
export const isFresh100 = (en: string): boolean => !!on(en)?.row;
/**
 * 1.0 で出た部位の新しい行 (片手剣・両手剣・ダガー・トラップ。db-100.json の rows) のベースの名前。client-100.ts が行を足す時に使う。
 * 斧・爪・フレイルは poe2db が部位を disabled にしているので行が無い (noRow)
 */
export const basesOfRow100 = (row: string): string[] => Object.entries(T.bases).filter(([, e]) => e.row === row).map(([en]) => en).sort();
