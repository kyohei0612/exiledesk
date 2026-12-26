/**
 * item-classes.ts — 部位の種別 (2026-10-13 オーナー「タグ精査絶対やらないと、新しい武器が出たらまた骨の設定しないといけないのは作りが違う」)。
 *
 * 元はクライアントの表 (scripts/build-item-classes-from-client.mjs → item-classes.json)。部位の名前を手で並べない:
 * 「武器」「マーシャル武器」「防具」「宝飾品」などは、カレンシーの説明文の言葉と同じまとまりで引く。
 * 新しい武器 (爪・短剣・フレイルなど) がデータに入れば、ここは書き足さずに「武器」になる
 */
import data from "./item-classes.json";

type ItemKind = "weapon" | "armour" | "jewellery" | "quiver" | "jewel" | "tablet" | "waystone" | "flask" | "charm" | "gem";
interface ClassRow { kind: ItemKind; hands?: number; crafting: string[]; essence: string[]; soulCore: string[]; chanceable: boolean; fracture: boolean; corrupt: boolean; rarity: boolean }
/**
 * 石板 (クライアントの部位 TowerAugmentation、E-18e)。表 item-classes.json の台本の対象外 (置き場の道が TowerAugment) なので、ここで足す。
 * 旗はクライアント (data-cache/client-export-classes 10-13 の ItemClasses): CanBeCorrupted false・CanBeFractured false・CanUpgradeRarity false。
 * エッセンス・ソウルコア・クラフトの区分 (CraftingItemClassCategories) にも入っていない。コラプトは古代のインフューザーだけ (E-18f)
 */
const TABLET_ROW: ClassRow = { kind: "tablet", crafting: [], essence: [], soulCore: [], chanceable: false, fracture: false, corrupt: false, rarity: false };
/**
 * ウェイストーン (クライアントの部位 Map、E-18g)。表 item-classes.json の台本の対象外なので、ここで足す。
 * 旗はクライアント (data-cache/client-export-classes 10-13 の ItemClasses): CanBeCorrupted true・CanBeFractured true・CanUpgradeRarity false。
 * クラフトの区分は CraftingItemClassCategories の Map。エッセンス・ソウルコアの区分には入っていない (エッセンス・ルーンは打てない)
 */
const WAYSTONE_ROW: ClassRow = { kind: "waystone", crafting: ["Map"], essence: [], soulCore: [], chanceable: false, fracture: true, corrupt: true, rarity: false };
const CLASSES: Record<string, ClassRow> = { ...(data as unknown as { classes: Record<string, ClassRow> }).classes, TowerAugmentation: TABLET_ROW, Map: WAYSTONE_ROW };
/**
 * 1.0 で出た部位 (置き場の行は db-100.json の rows、E-10)。表 item-classes.json には入れず、ここで足す (スイッチ client100 は 12-18 に片付けた)。
 * 石板 (Tablets_breach など 8 行、tablet-bases.json)・ウェイストーン (Waystones_low など帯ごとの 4 行、waystone-bases.json) も同じくここで結ぶ
 */
const ENGINE_100: Record<string, string> = { OneHand_Swords: "One Hand Sword", TwoHand_Swords: "Two Hand Sword", Daggers: "Dagger", Traps: "TrapTool", Tablets: "TowerAugmentation", Waystones: "Map" };
const ENGINE: Record<string, string> = { ...(data as unknown as { engine: Record<string, string> }).engine, ...ENGINE_100 };

/** エンジンの部位の一覧 (クライアントの部位に結び付いた物) と、まとまりに入る部位 */
export const ENGINE_CATEGORIES: readonly string[] = Object.keys(ENGINE);
export const categoriesIn = (g: ItemGroup): string[] => ENGINE_CATEGORIES.filter((c) => inGroup(c, g));

/** エンジンの部位 (Talismans・Body_Armours_str など) → クライアントの部位 Id (Talisman・Body Armour)。属性の後ろ付きも外して引く */
export function clientClassOf(category: string): string | null {
  // 後ろの付け足し (_str・_radius_int・_cannon など) を 1 段ずつ外して探す (Jewels_radius_int → Jewels)
  for (let c = category; c; c = c.includes("_") ? c.slice(0, c.lastIndexOf("_")) : "") if (ENGINE[c]) return ENGINE[c]!;
  return null;
}
const rowOf = (category: string): ClassRow | null => { const c = clientClassOf(category); return c ? CLASSES[c] ?? null : null; };

/** 種別 (置き場の道から: 武器・防具・宝飾品・矢筒・ジュエル・フラスコ・チャーム・ジェム)。知らない部位は null */
export const kindOf = (category: string): ItemKind | null => rowOf(category)?.kind ?? null;
/** 片手 / 両手 (武器だけ) */
export const handsOf = (category: string): number | null => rowOf(category)?.hands ?? null;

/** 説明文の言葉 → 部位のまとまり (クライアントの CraftingItemClassCategories と種別) */
export type ItemGroup =
  | "weapon" | "martial" | "caster" | "wandStaff" | "armour" | "jewellery" | "ringAmulet" | "quiver" | "jewel" | "tablet" | "waystone" | "flask" | "charm" | "gem"
  | "bodyArmour" | "belt" | "shieldLike" | "shield" | "equipment";
export function inGroup(category: string, g: ItemGroup): boolean { // E-12 部位のまとまり
  const r = rowOf(category);
  if (!r) return false;
  const c = clientClassOf(category)!;
  switch (g) {
    case "weapon": return r.kind === "weapon";
    // 「マーシャル武器」(砥石・鍛冶のインフューザー・アーティフィサー)
    case "martial": return r.crafting.includes("MartialWeapon");
    // 「ワンド・スタッフ・セプター」(エッチャー・秘術のインフューザー。説明文が部位の名前で書いてある)
    case "caster": return c === "Wand" || c === "Staff" || c === "Sceptre";
    // 「ワンド、スタッフ」(アーティフィサー「Martial Weapon, wand, staff or Armour」。セプターは書いていない)
    case "wandStaff": return c === "Wand" || c === "Staff";
    case "armour": return r.kind === "armour";
    // 「アミュレット・指輪・ベルト」(鎖骨・カマサの生贄・勢力のお告げの Jewellery)
    case "jewellery": return r.kind === "jewellery";
    // 「指輪かアミュレット」(カタリスト・カタリストのインフューザー)
    case "ringAmulet": return c === "Ring" || c === "Amulet";
    case "quiver": return r.kind === "quiver";
    case "jewel": return r.kind === "jewel";
    // 「石板」(古代のインフューザー「Modifies a Tablet unpredictably」、E-18f)
    case "tablet": return r.kind === "tablet";
    // 「ウェイストーン」(保存された背骨「Desecrates a Rare Waystone」・カオスのお告げ 4 つ、E-18i・E-63)
    case "waystone": return r.kind === "waystone";
    case "flask": return r.kind === "flask";
    case "charm": return r.kind === "charm";
    case "gem": return r.kind === "gem";
    case "bodyArmour": return c === "Body Armour";
    // 「ベルト」(1.0 のフォージマーク・ブラッドマークの「Rare Armour or Belt」、apply-mark.ts)
    case "belt": return c === "Belt";
    case "shieldLike": return r.crafting.includes("Shield");
    case "shield": return c === "Shield";
    // 装備 (武器・防具・宝飾品・矢筒)
    case "equipment": return r.kind === "weapon" || r.kind === "armour" || r.kind === "jewellery" || r.kind === "quiver";
  }
}

/** どれかのまとまりに入るか (説明文の「武器か矢筒」など) */
export const inAny = (category: string, gs: readonly ItemGroup[]): boolean => gs.some((g) => inGroup(category, g));

/** フラクチャー / コラプト / レアにできるか (クライアントの ItemClasses) */
export const canFracture = (category: string): boolean => rowOf(category)?.fracture ?? false;
/** 可能性のオーブが使えるか (Chanceableitemclasses) */
export const chanceable = (category: string): boolean => rowOf(category)?.chanceable ?? false;
/**
 * 1.0 で出た部位のルーンの区分 (クライアント 1.0 の SoulCoreStatCategories に Dagger・Sword・One Hand Sword・Two Hand Sword・Trap がある。
 * 部位との結び付きは書き出しに無いので名前で結ぶ。新しい古代ルーン 3 種 = poe2db 1.0 の Daggers / Sword / Traps)
 */
const SOUL_CORE_100: Record<string, string[]> = { Dagger: ["Dagger"], "One Hand Sword": ["Sword", "One Hand Sword"], "Two Hand Sword": ["Sword", "Two Hand Sword"], TrapTool: ["Trap"] };
const soulCoreGroupsOf = (category: string): readonly string[] => {
  const own = rowOf(category)?.soulCore ?? [];
  const more = SOUL_CORE_100[clientClassOf(category) ?? ""];
  return more ? [...own, ...more.filter((x) => !own.includes(x))] : own;
};

/**
 * ルーン・ソウルコアの効き目の部位 (SoulCoreStatCategories の Id: "Martial Weapon"・"Wand or Staff"・"Body Armour" など)。
 * クライアントの表で部位が空の区分 ("All"・"Martial Weapon"・"Armour") はまとまりで引く
 */
export function soulCoreFits(cat: string, category: string): boolean {
  if (cat === "All") return inAny(category, ["weapon", "armour"]);
  if (cat === "Martial Weapon") return inGroup(category, "martial");
  if (cat === "Armour") return inGroup(category, "armour");
  if (cat === "Martial Or Caster Weapon") return inGroup(category, "martial") || soulCoreGroupsOf(category).includes(cat);
  if (cat === "Martial Weapon Wand or Staff") return inGroup(category, "martial") || soulCoreGroupsOf(category).includes(cat);
  return soulCoreGroupsOf(category).includes(cat);
}
/** 区分の広さ (狭い区分の効き目を先に使う)。部位の数 */
export function soulCoreSize(cat: string): number {
  if (cat === "All") return 1000;
  const n = Object.values(CLASSES).filter((r) => r.soulCore.includes(cat)).length;
  if (cat === "Martial Weapon" || cat === "Armour") return 100;
  if (cat === "Martial Or Caster Weapon" || cat === "Martial Weapon Wand or Staff") return 100 + n;
  return n || 1e9;
}
