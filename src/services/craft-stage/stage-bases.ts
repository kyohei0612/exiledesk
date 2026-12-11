/**
 * stage-bases.ts — クラフトステージのベースの数値と、計算機 (HTC) に無いベース (フラスコ・スキルジェム) (2026-09-28、POE2Tube 要望 ⑧)
 *
 * 数値は stage-bases.json (scripts/build-craft-stage-bases.mjs、クライアント原本の base_items.json から)。
 *   - 防具の防御力 / 武器の物理ダメージ・速度・クリティカル / フラスコの回復量 → アイテム枠に出し、品質で変わる数値を見せる
 *   - フラスコ・スキルジェムは計算機の MOD の置き場を持たないので、置き場が空の仮のベース (ItemBase) を作る
 *     (品質のカレンシー・宝飾職人のオーブなど、MOD を足さない物だけが打てる)
 */
import type { ItemBase } from "../../vendor/poe2htc/engine/types";
import type { StageItem } from "./types";
// ルーンの要求レベルは表を直接読む (stage-runes → apply-act → stage-bases の輪にしないため)。
// 表は 1.0 の重ね (stage-runes-data.ts、json だけを読むので輪にならない) から読み、runes100On() の間は 1.0 で増えた行の level も引く。
// 1.0 で増えるルーンの要求レベルはパッチノートに無い (poe2db の 1.0 の取り込みで stage-runes-100.json の added の row に入る。無ければ 0 = 今と同じ)
import { RUNES_RAW } from "./stage-runes-data";
const RUNES = RUNES_RAW as unknown as Record<string, { level?: number }>;
import stageBases from "./stage-bases.json";
import stageBases100 from "./stage-bases-100.json";
import { baseReq100, baseStats100 } from "../htc/client-100-bases";
import basesPob from "./stage-bases-pob.json";
import gemsRaw from "../../i18n/gems-client.json";
import vaal from "../../i18n/vaal-enchants.json";

interface BaseStats {
  cls: string;
  lvl?: number;
  armour?: number | [number, number];
  evasion?: number | [number, number];
  es?: number | [number, number];
  block?: number;
  phys?: [number, number];
  aps?: number;
  crit?: number;
  life?: number;
  mana?: number;
  duration?: number;
  charges?: [number, number];
}
const BASES = (stageBases as unknown as { bases: Record<string, BaseStats> }).bases;
const GEMS = (gemsRaw as Array<{ en: string; ja: string; kind: string }>).filter((g) => g.kind === "skill");

/**
 * 装備に必要なレベル・能力値 (要望 ⑱-3)。PoB の Data/Bases の req (scripts/build-stage-runes.mjs → stage-bases-pob.json)。
 * 要求レベルはドロップレベルと同じ値 (PoB で確認: 三日月のクォータースタッフ 20 / スパイククラブ 16)。要求の無いベースは null
 */
interface BaseReq { level?: number; str?: number; dex?: number; int?: number }
const REQS = (basesPob as unknown as { reqs: Record<string, BaseReq> }).reqs;
/**
 * 1.0.0 のベースの要求レベル (E-11c の 1.0 の行。パッチノート「次のベースの必要レベルが …」、日本語の名前 → 英語は items-ja.json で引いた。
 * 前の値はどれも PoB の表と合う)。張り詰めたクロスボウは PoB の表に要求レベルが無い (前は 4)
 */
const REQ_LEVEL_100: Record<string, number> = {
  "Tense Crossbow": 5,
  "Conqueror Plate": 67, "Corvus Mantle": 67, "Enlightened Robe": 67,
  ...Object.fromEntries(["Blacksteel Tower Shield", "Death Mask", "Dueling Wand", "Engraved Bracers", "Exquisite Vest", "Giant Maul", "Havoc Raiment", "Heavy Bow",
    "Helix Spear", "Heroic Armour", "Magus Tiara", "Ornate Gauntlets", "Revered Vestments", "Torment Club", "Utility Wraps", "Wyrm Quarterstaff"].map((b) => [b, 61])),
  "Sanctified Staff": 58, "Execratus Hammer": 57, "Paralysing Staff": 54, "Stratified Targe": 45, "Voltfang Talisman": 45,
};
const reqOf = (base: string): BaseReq | null => {
  const c100 = baseReq100(base); // クライアント 1.0.0.1 (スイッチ client100)
  if (c100) return c100;
  const r = REQS[base] ?? null;
  const lv = REQ_LEVEL_100[base];
  return lv == null ? r : { ...(r ?? {}), level: lv };
};
/**
 * アイテムの要求レベル = max(ベースの要求レベル、付いている各 MOD の floor(MOD レベル × 0.8)、差したルーン・ソウルコアの要求レベル)。
 * エッセンスでも普通の MOD でも同じ (PoB Classes/Item.lua の 0.8、公式フォーラム 3849633 の 8 → 36 = 46 × 0.8。POE2Tube の答え 2026-10-06、要望 ㉟-2)。
 * 未発現の冒涜 MOD は MOD レベル 1。ルーンは 0.8 を掛けない (SoulCores.RequiredLevel)
 */
/** E-11c 品の要求レベルに数える、明示 MOD の段のレベルの倍率 (切り捨て) */
export const REQ_LEVEL_RATIO = 0.8;
export function reqOfItem(item: StageItem): BaseReq | null { // E-11c 品の要求レベル
  const r = reqOf(item.base);
  const mods = [...item.prefixes, ...item.suffixes].map((m) => Math.floor((m.unrevealed ? 1 : m.modLevel) * REQ_LEVEL_RATIO));
  const runes = (item.augments ?? []).map((a) => RUNES[a.en]?.level ?? 0);
  const need = Math.max(0, ...mods, ...runes);
  if (!need || (r?.level ?? 0) >= need) return r;
  return { ...(r ?? {}), level: need } as BaseReq;
}

/**
 * 1.0.0 のマーシャル武器のアタック / 秒・クリティカルヒット率 (E-15 の 1.0 の行。stage-bases-100.json、パッチノートの数の書いてある行。
 * 前の値はどれも stage-bases.json と合う)。基礎ダメージ・リロードは入れない
 */
const STATS_100 = (stageBases100 as unknown as { bases: Record<string, Pick<BaseStats, "aps" | "crit">> }).bases;
/** ベースの数値 (無ければ null) */
export const baseStatsOf = (base: string): BaseStats | null => {
  const c100 = baseStats100(base); // クライアント 1.0.0.1 (スイッチ client100)
  if (c100) return c100;
  const b = BASES[base], s = STATS_100[base];
  return b ? (s ? { ...b, ...s } : b) : null;
};

/** 仮のベースの種類 (計算機の category の代わり) */
type ExtraCategory = "LifeFlask" | "ManaFlask" | "SkillGem";
const EMPTY = { prefixes: [] as string[], suffixes: [] as string[] };

/** フラスコの一覧 (ライフ → マナ、ドロップレベル順) */
export const FLASK_BASES: Array<{ en: string; cls: ExtraCategory; lvl: number }> = Object.entries(BASES)
  .filter(([, v]) => v.cls === "LifeFlask" || v.cls === "ManaFlask")
  .map(([en, v]) => ({ en, cls: v.cls as ExtraCategory, lvl: v.lvl ?? 1 }))
  .sort((a, b) => a.cls.localeCompare(b.cls) || a.lvl - b.lvl);
/** スキルジェムの一覧 (日本語名つき) */
export const GEM_BASES: Array<{ en: string; ja: string }> = GEMS.map((g) => ({ en: g.en, ja: g.ja })).sort((a, b) => a.ja.localeCompare(b.ja, "ja"));

/** 計算機に無いベースの仮の ItemBase (フラスコ・スキルジェム)。どれでもなければ null */
export function extraBaseFor(base: string): { cls: ItemBase; ja?: string } | null {
  const b = BASES[base];
  if (b && (b.cls === "LifeFlask" || b.cls === "ManaFlask")) return { cls: synth(base, b.cls) };
  const g = GEMS.find((x) => x.en === base);
  if (g) return { cls: synth(base, "SkillGem"), ja: g.ja };
  return null;
}
function synth(base: string, category: ExtraCategory): ItemBase {
  return {
    id: category,
    name: base,
    bases: [base],
    category,
    pools: { normal: EMPTY, desecrated: EMPTY, essence: EMPTY },
    limits: { prefixes: 0, suffixes: 0, crafted: 0 },
  } as unknown as ItemBase;
}
export const isFlask = (category: string): boolean => category === "LifeFlask" || category === "ManaFlask";
export const isGem = (category: string): boolean => category === "SkillGem";

/** そのベースのユニーク (可能性のオーブでなる物)。src/i18n/vaal-enchants.json の uniques (trade2 のユニーク名 → ベース) */
const UNIQUES = (vaal as unknown as { uniques: Record<string, { ja: string; base: string }> }).uniques;
/** 同じ種類 (trade2 のクラス) のユニーク (ヴァール培養のオーブ: 「同じアイテムクラスのランダムなユニーク」)。そのユニーク自身は除く */
export function uniquesOfSameClass(en: string): Array<{ en: string; ja: string }> {
  const cls = (UNIQUES[en] as { cls?: string } | undefined)?.cls;
  if (!cls) return [];
  return Object.entries(UNIQUES).filter(([n, u]) => n !== en && (u as { cls?: string }).cls === cls).map(([n, u]) => ({ en: n, ja: u.ja }));
}
/** そのユニークのベース (英語名)。無ければ null */
export const uniqueBaseOf = (en: string): string | null => UNIQUES[en]?.base ?? null;
