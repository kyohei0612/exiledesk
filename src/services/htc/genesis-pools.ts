/**
 * genesis-pools.ts — 創生の樹の MOD (タグ genesis_tree_*) を、創生の樹から出ない部位の置き場 (special) から外す (E-18a、ジン部長 12-11)。
 *
 * クライアントの表は創生の樹の MOD を武器・防具も含む全部の部位の special の置き場に持つが、ゲームで木から育つのは
 * 指輪・アミュレット・ベルトだけ (poe2db https://poe2db.tw/us/Wombgifts: Signet / Ornate / Banded Wombgift が
 * "Can grow into a Ring / an Amulet / a Belt on the Genesis Tree"。ほかは Currency・Breachstone)。
 * オーナー 12-11「創生の樹は装飾品、アミュ、ベルト、指輪のみでしか登場しないから装備や武器はうまれないから非表示だね」。
 * 置き場から外すので MOD の一覧 (modListFor の「創生の樹など」の節)・シミュの完成の MOD・指名で付ける道のどれにも出ない。
 * MOD の表 (data.mods) には残す (貼り付けの読み・× で外す物は id で引く)。ハンドラップなど創生の樹でない special の MOD は外さない。
 * Grasping Mail (「Can roll Ring Modifiers」) は自分の部位 (Body_Armours_ring_*) で special の置き場を持たないので触らない。
 */
import type { ItemBase, PatchData, Pool } from "../../vendor/poe2htc/engine/types";

/** 創生の樹から出る部位 (エンジンの category) */
export const GENESIS_CATEGORIES: ReadonlySet<string> = new Set(["Rings", "Amulets", "Belts"]);

/** 創生の樹の MOD か (エンジンの MOD のタグ genesis_tree_caster / genesis_tree_minion で見る) */
export const isGenesisTreeMod = (data: Pick<PatchData, "mods">, modId: string): boolean =>
  !!data.mods.get(modId)?.tags.some((t) => t.startsWith("genesis_tree_"));

/** その部位 (category) に創生の樹の MOD が出るか */
export const genesisCategory = (category: string): boolean => GENESIS_CATEGORIES.has(category);

/** 割れた湖 (Fragmented Mirror) のベース 8 個。創生の樹からは出ない (オーナーの読み、シミュの tree-genesis.ts から移した、E-18a) */
const FRAGMENTED: ReadonlySet<string> = new Set(["Dusk Ring", "Gloam Ring", "Penumbra Ring", "Tenebrous Ring", "Dusk Amulet", "Gloam Amulet", "Penumbra Amulet", "Tenebrous Amulet"]);

/**
 * そのベースに創生の樹の MOD が付くか (category はエンジンの部位の id = Rings など)。
 * 指輪・アミュレット・ベルト (割れた湖の 8 ベースを除く) と、暗黙で指輪の MOD が付く Grasping Mail (E-13「Can roll Ring Modifiers」)
 */
export const genesisBaseOk = (base: string, category: string): boolean =>
  !FRAGMENTED.has(base) && (genesisCategory(category) || base === "Grasping Mail");

export function genesisPools(data: PatchData): PatchData {
  const bases = new Map(data.bases);
  for (const [classId, b] of data.bases) {
    const pool: Pool | undefined = b.pools.special;
    if (!pool?.prefixes || genesisCategory(b.category)) continue;
    const keep = (list: readonly string[]) => list.filter((id) => !isGenesisTreeMod(data, id));
    const special = { ...pool, prefixes: keep(pool.prefixes), suffixes: keep(pool.suffixes) };
    if (special.prefixes.length === pool.prefixes.length && special.suffixes.length === pool.suffixes.length) continue;
    const pools: ItemBase["pools"] = { ...b.pools, special };
    bases.set(classId, { ...b, pools });
  }
  return { ...data, bases };
}
