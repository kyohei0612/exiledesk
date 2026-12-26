/**
 * base-catalog.ts — ベースの一覧 (種類の段・素の数値・固有の効果) の共通の中身 (2026-09-29)
 *
 * クラフトステージのベース選び (StageBasePicker) で作った物を、クラフト計算機などでも使うために切り出した
 * (オーナー「ステージのベース選びの画像や MOD の仕組みは革新的だから他のところにも流用したい」)。
 *   - 種類は poe2db と同じ並びの段、キーは計算機のエンジンの行 (Gloves_str など。行ごとに MOD の置き場が違う)
 *   - ルーンフォージ等 (ヴェリシウムで作る物) と、エンジンの行が無いベース (ユニーク専用・[DNT]) は出さない
 *   - フラスコ・スキルジェムは extras: true の時だけ (計算機は MOD の置き場が無いので出さない)
 */
import { htcBaseInfo } from "../htc/patch";
import { classOfBase } from "../htc/bridge";
import { baseStatsOf, FLASK_BASES, GEM_BASES } from "../craft-stage/stage-bases";
import { jaTypeName } from "../../i18n/item-names-ja";
import removedBases from "./removed-bases.json";
import { isFresh100 } from "../htc/client-100-bases";
import type { PatchData } from "../../vendor/poe2htc/engine/types";
import { tr } from "../../i18n/lang";

/** 能力値の要求 (ゲームの言葉で。2026-10-09 初見レビュー「手袋(dex_int) が読めない」) */
const ATTR_JA: Record<string, string> = { str: "筋力", dex: "器用", int: "知性", str_dex: "筋力・器用", str_int: "筋力・知性", dex_int: "器用・知性", str_dex_int: "筋力・器用・知性" };
// 3 属性 (str_dex_int) は 7 つ目の札 (スイッチ triAttr、10-28 オーナー「直し方は１案１で」。前は札が無くタイルから選べなかった)
const A = (k: string, ja: string): Array<[string, string]> => ["str", "dex", "int", "str_dex", "str_int", "dex_int", ...["str_dex_int"]].map((x) => [`${k}_${x}`, `${ja} (${ATTR_JA[x]})`]);
const EL = (k: string, ja: string): Array<[string, string]> => [[k, ja], ...([["fire", "火"], ["cold", "冷気"], ["lightning", "雷"], ["chaos", "混沌"], ["physical", "物理"]] as const).map(([x, j]): [string, string] => [`${k}_${x}`, `${ja} (${j})`])];
/**
 * 盾の部位: 1.0 は盾がタワーシールド・タージ・クレストシールドの 3 部位に分かれた (クライアントの ItemClasses TowerShield・Targe・CrestShield、
 * 日本語もクライアント。poe2db 1.0 も Tower_Shields・Targes・Crest_Shields の頁)。3 つの部位の名前にする (置き場の行は前から同じ分け)
 */
const SHIELDS: Array<[string, string]> = [["Shields_str", "タワーシールド"], ["Shields_str_dex", "タージ"], ["Shields_str_int", "クレストシールド"]];
const SHIELDS_EN_100: Record<string, string> = { Shields_str: "Tower Shields", Shields_str_dex: "Targes", Shields_str_int: "Crest Shields" };
/** 種類の段 */
export const CATALOG_ROWS: Array<{ ja: string; cls: Array<[string, string]> }> = [
  // 段の中の並びは取引所 (trade2 の「アイテムの種類」) と同じ: 近接 → 遠隔 → 魔法、兜 → 鎧 → 手袋 → 靴、アミュレット → ベルト → 指輪 (2026-10-10 オーナー「順番もあわせるか、基準あんの」)
  // 段の並び: 片手 → 両手 → 防具 → オフハンド → 宝飾品 (2026-10-10 オーナー「両手武器の後は防具、オフハンド、最後宝飾品。防具とオフハンドは同じ列、宝飾品は最後の行」)
  { ja: "片手武器", cls: [["Daggers", "短剣"], ["OneHand_Swords", "片手剣"], ["OneHand_Maces", "片手メイス"], ["Spears", "スピア"], ...EL("Wands", "ワンド"), ["Sceptres", "セプター"]] },
  { ja: "両手武器", cls: [["TwoHand_Swords", "両手剣"], ["TwoHand_Maces", "両手メイス"], ["Quarterstaves", "クォータースタッフ"], ["Talismans", "タリスマン"], ["Bows", "弓"], ["Crossbows", "クロスボウ"], ["Traps", "トラップ"], ...EL("Staves", "スタッフ")] },
  { ja: "兜", cls: A("Helmets", "兜") },
  { ja: "鎧", cls: A("Body_Armours", "鎧") },
  { ja: "手袋", cls: A("Gloves", "手袋") },
  { ja: "靴", cls: A("Boots", "靴") },
  { ja: "オフハンド", cls: [["Quivers", "矢筒"], ...SHIELDS, ["Foci", "フォーカス"], ["Bucklers", "バックラー"]] },
  // ジュエル (2026-10-11): 色ごとに付く MOD が違うので部位は 8 つ。ベース選びでは「ジュエル」1 つを押すと全部並ぶ (BaseCatalog の JOINED)。
  // 段は宝飾品と一緒 (2026-10-11 オーナー「宝飾品・その他でいこうか、そこにジュエル」)
  { ja: "宝飾品・その他", cls: [["Amulets", "アミュレット"], ["Belts", "ベルト"], ["Rings", "指輪"],
    ["Jewels_str", "ジュエル (ルビー)"], ["Jewels_dex", "ジュエル (エメラルド)"], ["Jewels_int", "ジュエル (サファイア)"], ["Jewels_diamond", "ジュエル (ダイヤモンド)"],
    ["Jewels_radius_str", "ジュエル (タイムロストルビー)"], ["Jewels_radius_dex", "ジュエル (タイムロストエメラルド)"], ["Jewels_radius_int", "ジュエル (タイムロストサファイア)"], ["Jewels_radius_diamond", "ジュエル (タイムロストダイヤモンド)"]] },
  { ja: "フラスコ", cls: [["LifeFlask", "ライフフラスコ"], ["ManaFlask", "マナフラスコ"]] },
  { ja: "ジェム", cls: [["SkillGem", "スキルジェム"]] },
];
/**
 * 石板の段 (2026-12-25 ジン、E-18e。8 種 = tablet-bases.json の部位、名前はクライアント 1.0)。エンジンには入ったが、画面のベース選びに
 * 出すのはエミュだけ (12-25 エミュ部長「シミュの一覧には出したくない」) なので CATALOG_ROWS には入れず、段の一覧は catalogRows(true)、
 * ベースは baseCatalog(d, extras, { tablets: true }) の時だけ返す (既定は外す)
 */
export const TABLET_CATALOG_ROW: { ja: string; cls: Array<[string, string]> } = {
  ja: "石板", cls: [["Tablets_breach", "ブリーチの石板"], ["Tablets_expedition", "エクスペディションの石板"], ["Tablets_delirium", "デリリウムの石板"], ["Tablets_ritual", "リチュアルの石板"],
    ["Tablets_irradiated", "照射の石板"], ["Tablets_overseer", "監督者の石板"], ["Tablets_abyss", "アビスの石板"], ["Tablets_temple", "神殿の石板"]],
};
/**
 * ウェイストーンの段 (2026-12-26 ジン、E-18g。帯ごとの 4 部位 = waystone-bases.json、ベースは段 1〜16)。石板と同じく画面のベース選びには
 * まだ出さない (エミュ部長の画面ができるまで)。段の一覧は catalogRows(_, true)、ベースは baseCatalog(d, extras, { waystones: true }) の時だけ
 */
export const WAYSTONE_CATALOG_ROW: { ja: string; cls: Array<[string, string]> } = {
  ja: "ウェイストーン", cls: [["Waystones_low", "ウェイストーン (ティア1〜5)"], ["Waystones_medium", "ウェイストーン (ティア6〜10)"], ["Waystones_high", "ウェイストーン (ティア11〜15)"], ["Waystones_highest", "ウェイストーン (ティア16)"]],
};
/** 段の一覧。tablets: true (エミュ) の時だけ石板の段を、waystones: true の時だけウェイストーンの段を後ろに足す */
export const catalogRows = (tablets = false, waystones = false): Array<{ ja: string; cls: Array<[string, string]> }> =>
  [...CATALOG_ROWS, ...(tablets ? [TABLET_CATALOG_ROW] : []), ...(waystones ? [WAYSTONE_CATALOG_ROW] : [])];
/** 石板の部位の行 (Tablets_breach など) */
export const isTabletCls = (cls: string): boolean => cls.startsWith("Tablets_");
const TABLET_CLS_EN: Record<string, string> = Object.fromEntries(TABLET_CATALOG_ROW.cls.map(([k]) => [k, `${k.slice(8, 9).toUpperCase()}${k.slice(9)} Tablet`]));
/** ウェイストーンの部位の行 (Waystones_low など) */
export const isWaystoneCls = (cls: string): boolean => cls.startsWith("Waystones_");
const WAYSTONE_CLS_EN: Record<string, string> = { Waystones_low: "Waystones (Tier 1-5)", Waystones_medium: "Waystones (Tier 6-10)", Waystones_high: "Waystones (Tier 11-15)", Waystones_highest: "Waystones (Tier 16)" };
const CATALOG_CLS_JA = new Map([...CATALOG_ROWS, TABLET_CATALOG_ROW, WAYSTONE_CATALOG_ROW].flatMap((r) => r.cls));
/**
 * 英語の画面 (2026-10-10 動きの揃え): 段と種類はクライアントの英語のまま (手で訳さない)。
 * 種類 = ItemClasses の Name (日本語の表と同じ行)、段 = ClientStrings (EssenceCategory* / CosmeticsPanel…OffhandWeapon / TutorialPanelFlasks / SkillCraftingWindow)、
 * 能力値 = ClientStrings の Strength / Dexterity / Intelligence、元素 = CharacterPanelResistance* (物理は同じ並びの英語)
 */
export const CATALOG_ROW_EN: Record<string, string> = {
  片手武器: "One Handed Weapon", 両手武器: "Two Handed Weapon", 兜: "Helmets", 鎧: "Body Armours", 手袋: "Gloves", 靴: "Boots",
  オフハンド: "Off Hand", 宝飾品: "Jewellery", "宝飾品・その他": "Jewellery · Jewels", ジュエル: "Jewels", フラスコ: "Flasks", ジェム: "Skill Gems", 防具: "Armour", 石板: "Tablets", ウェイストーン: "Waystones",
};
const CLS_EN: Record<string, string> = {
  Daggers: "Daggers", OneHand_Swords: "One Hand Swords", OneHand_Maces: "One Hand Maces", Spears: "Spears", Wands: "Wands", Sceptres: "Sceptres",
  TwoHand_Swords: "Two Hand Swords", Traps: "Traps",
  TwoHand_Maces: "Two Hand Maces", Quarterstaves: "Quarterstaves", Talismans: "Talismans", Bows: "Bows", Crossbows: "Crossbows", Staves: "Staves",
  Helmets: "Helmets", Body_Armours: "Body Armours", Gloves: "Gloves", Boots: "Boots",
  Quivers: "Quivers", Shields: "Shields", Foci: "Foci", Bucklers: "Bucklers",
  Amulets: "Amulets", Belts: "Belts", Rings: "Rings", Jewels: "Jewels", LifeFlask: "Life Flasks", ManaFlask: "Mana Flasks", SkillGem: "Skill Gems",
};
/** 種類の札の中の英語 (str_dex → Strength/Dexterity、fire → Fire) */
export const VARIANT_EN: Record<string, string> = {
  str: "Strength", dex: "Dexterity", int: "Intelligence", str_dex: "Strength/Dexterity", str_int: "Strength/Intelligence", dex_int: "Dexterity/Intelligence", str_dex_int: "Strength/Dexterity/Intelligence",
  fire: "Fire", cold: "Cold", lightning: "Lightning", chaos: "Chaos", physical: "Physical",
};
/** 種類の英語 (Gloves_str_dex → Gloves (Strength/Dexterity))。属性を外すなら withAttr = false */
export function classEn(cls: string, withAttr = true): string {
  if (SHIELDS_EN_100[cls]) return SHIELDS_EN_100[cls]!;
  if (cls === "Tablets") return "Tablets"; // 石板の部位のまとめ (カードの種類の行 = category)
  if (TABLET_CLS_EN[cls]) return TABLET_CLS_EN[cls]!; // 石板はクライアントのベース名 (Breach Tablet)
  if (cls === "Waystones") return "Waystones"; // ウェイストーンの部位のまとめ (クライアントの ItemClasses の Name)
  if (WAYSTONE_CLS_EN[cls]) return WAYSTONE_CLS_EN[cls]!;
  const key = Object.keys(CLS_EN).filter((k) => cls === k || cls.startsWith(`${k}_`)).sort((a, b) => b.length - a.length)[0];
  if (!key) return cls.replace(/_/g, " ");
  // ring_ = グラスピングメイルの行 (指輪の MOD も付く鎧、Body_Armours_ring_str_dex_int)。部位の名前は鎧のまま
  const v = cls.slice(key.length + 1).replace(/^ring_/, "");
  return withAttr && v ? `${CLS_EN[key]} (${VARIANT_EN[v] ?? v})` : CLS_EN[key]!;
}
/** 種類の名前 (画面の言語で) */
export const classLabel = (cls: string, withAttr = true): string => tr(classJa(cls, withAttr), classEn(cls, withAttr));
/**
 * 種類の日本語 (ゲームのアイテムクラス名。クライアントの ItemClasses と同じ = スピア・フォーカス・鎧)。
 * 行 (Gloves_str) は属性付きで、属性の無いキー (Gloves・Shields) は属性を外した名前。アプリの種類名はここから取る
 */
export function classJa(cls: string, withAttr = true): string {
  if (cls === "Shields") return "盾"; // 属性の無いキー (3 部位をまとめた名前)
  if (cls === "Tablets") return "石板"; // 石板 8 種のまとめ (カードの種類の行 = category。前は最初の行のブリーチの石板を返していた)
  if (cls === "Waystones") return "ウェイストーン"; // ウェイストーンの帯 4 つのまとめ (カードの種類の行 = category)
  const hit = CATALOG_CLS_JA.get(cls) ?? [...CATALOG_CLS_JA].find(([k]) => k.startsWith(`${cls}_`))?.[1];
  if (!hit) {
    // 一覧に無い行 (3 属性の Body_Armours_str_dex_int、グラスピングメイルの Body_Armours_ring_str_dex_int): 部位の名前 + 属性
    const key = Object.keys(CLS_EN).filter((k) => cls.startsWith(`${k}_`)).sort((a, b) => b.length - a.length)[0];
    if (!key) return cls.replace(/_/g, " ");
    const v = ATTR_JA[cls.slice(key.length + 1).replace(/^ring_/, "")];
    return withAttr && v ? `${classJa(key, false)} (${v})` : classJa(key, false);
  }
  return withAttr && CATALOG_CLS_JA.has(cls) ? hit : hit.replace(/\s*\(.*\)$/, "");
}
/** ヴェリシウムで作る (最初から選ぶ物ではない) ベース */
const RUNE_MADE = /^(Runeforged|Runemastered|Runefather's) /;
/** 今のゲームに無いベース (取引所の一覧に無い物、removed-bases.json)。極寒のワンドなど (2026-10-10) */
const REMOVED = new Set<string>(removedBases.bases);
export const isRemovedBase = (en: string): boolean => REMOVED.has(en) && !isFresh100(en); // 1.0 で新しく入る名前 (Falchion など) は外さない
/**
 * ユニーク専用のベース (白・マジック・レアの品がゲームに無い。E-18d、ベースの選びから外す、スイッチ rareStartBase)。
 * 出どころ = poe2db のベース 1 つずつのページ (中の名前がユニーク用・使うユニークが 1 つだけ・Starlit Ore などからの作り)。オーナー 11-20「ユニークはA」(ブラック 142 経由)
 */
export const UNIQUE_ONLY: ReadonlySet<string> = new Set([ // E-18d
  "Veridical Chain", "Warding Quarterstaff", "Twisted Wand", "Runic Fork", "Aberrant Sledge", "Venerable Defender", "Heartwood Shortbow", "Perching Staff",
  "Tethering Bands", "Primal Markings", "Ancient Mail", "Ancient Leggings", "Ancient Visor", "Ornate Ringmail", "Tenebrous Crown", "Glacial Fortress",
]);
const isUniqueOnlyBase = (en: string): boolean => UNIQUE_ONLY.has(en);

const num = (v: number | [number, number] | undefined): string => (v === undefined ? "" : Array.isArray(v) ? `${v[0]}-${v[1]}` : String(v));
/** 素の数値を 1 行に (範囲はそのまま) */
function baseStatLine(en: string): string {
  const b = baseStatsOf(en);
  if (!b) return "";
  const out: string[] = [];
  if (b.armour) out.push(`${tr("アーマー", "Armour")} ${num(b.armour)}`);
  if (b.evasion) out.push(`${tr("回避力", "Evasion Rating")} ${num(b.evasion)}`);
  if (b.es) out.push(`${tr("エナジーシールド", "Energy Shield")} ${num(b.es)}`);
  if (b.block) out.push(`${tr("ブロック", "Block chance")} ${b.block}%`);
  if (b.phys) out.push(`${tr("物理", "Physical Damage")} ${b.phys[0]}-${b.phys[1]}`);
  if (b.aps) out.push(tr(`${b.aps.toFixed(2)} 回/秒`, `${b.aps.toFixed(2)} Attacks per Second`));
  if (b.crit && b.phys) out.push(`${tr("クリ", "Crit")} ${b.crit.toFixed(2)}%`);
  if (b.life) out.push(`${tr("ライフ", "Life")} ${b.life}`);
  if (b.mana) out.push(`${tr("マナ", "Mana")} ${b.mana}`);
  return out.join(" · ");
}

/** cls は並べる札 (エンジンの行とは限らない。行は classOfBase から引く) */
export interface CatalogRow { en: string; ja: string; cls: string; lvl: number; implicit: string; stats: string }

/**
 * 札の上の置き場: グラスピングメイルの行 (Body_Armours_ring_str_dex_int、指輪の MOD も付く) は 3 属性の鎧と同じ札に並べる
 * (スイッチ triAttr、10-28 オーナー案 1)。MOD の置き場は classOfBase の行のまま
 */
const shelfCls = (row: string): string => {
  const r = row.replace(/_ring_str_dex_int$/, "_str_dex_int");
  if (CATALOG_CLS_JA.has(r)) return r;
  // どの札にも無い行 (トラーサスキャノンの Crossbows_cannon など、後ろの付け足しの付いた行) は、付け足しを 1 段ずつ外して札のある親に並べる。
  // 前は札が無く、検索でしか出なかった (11-10 要望「トラーサスキャノンが無い」、E-98)
  let k = r;
  // 能力値の付け足し (_str_dex_int など) は札を分ける物なので畳まない (3 属性の札はスイッチ triAttr の決め)
  while (k.includes("_")) { k = k.slice(0, k.lastIndexOf("_")); if (CATALOG_CLS_JA.has(k)) return ATTR_JA[r.slice(k.length + 1)] ? r : k; }
  return r;
};

/** 全ベース (extras: フラスコ・スキルジェムも、opts.tablets: 石板 8 種も = エミュだけ、E-18e。opts.waystones: ウェイストーン段 1〜16 も、E-18g) */
export function baseCatalog(d: PatchData, extras: boolean, opts: { tablets?: boolean; waystones?: boolean } = {}): CatalogRow[] { // E-98
  const out: CatalogRow[] = Object.entries(htcBaseInfo()).flatMap(([en, i]): CatalogRow[] => {
    const row = RUNE_MADE.test(en) || isRemovedBase(en) || isUniqueOnlyBase(en) ? null : classOfBase(d, en);
    if (row && isTabletCls(row.id) && !opts.tablets) return [];
    if (row && isWaystoneCls(row.id) && !opts.waystones) return [];
    return row ? [{ en, ja: i.ja, cls: shelfCls(row.id), lvl: i.lvl, implicit: (i.implicits ?? []).map((x) => tr(x.ja, x.en || x.ja)).join(" / "), stats: baseStatLine(en) }] : [];
  });
  if (extras) {
    for (const f of FLASK_BASES) out.push({ en: f.en, ja: jaTypeName(f.en), cls: f.cls, lvl: f.lvl, implicit: "", stats: baseStatLine(f.en) });
    for (const g of GEM_BASES) out.push({ en: g.en, ja: g.ja, cls: "SkillGem", lvl: 0, implicit: "", stats: "" });
  }
  return out;
}
