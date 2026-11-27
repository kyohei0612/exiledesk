/**
 * tree-genesis.ts — 創生の樹の MOD を手で始まりに付ける (S-08j2、スイッチ genesisStart)。
 * 見分けはエンジンの MOD のタグ (genesis_tree_caster / genesis_tree_minion、デイリーの isGenesis と同じ。ハンドラップの特殊 MOD は持たない)。
 * 付けられる部位 = 創生の樹から出る物: 指輪・アミュレット・帯と Grasping Mail (外の正解 poe2db: Wombgifts で木から育つのは Ring・Amulet・Belt、
 * Grasping Mail は「Can roll Ring Modifiers」で genesis_tree_* のタグ)。割れた湖 (Fragmented Mirror) の 8 ベースは外す (オーナーの読み)。
 * エンジンの置き場 (special) は全部の部位にあるが、木から出ない部位には付けない
 */
import type { PatchData } from "../../craft-stage/engine";
import { flag, type Flag } from "../../../web/release-flags";

export const genesisOn = (): boolean => flag("genesisStart" as Flag);

/** 創生の樹の MOD か (タグで見る) */
export const isGenesisMod = (data: PatchData, modId: string): boolean => !!data.mods.get(modId)?.tags.some((t) => t.startsWith("genesis_tree_"));

const GENESIS_CATS = new Set(["Rings", "Amulets", "Belts"]);
const FRAGMENTED = new Set(["Dusk Ring", "Gloam Ring", "Penumbra Ring", "Tenebrous Ring", "Dusk Amulet", "Gloam Amulet", "Penumbra Amulet", "Tenebrous Amulet"]);

/** 1 つの品に付く創生の樹の MOD の数の上限 (S-08j2 ③、オーナー 11-28「創生の樹は５MODマックス」) */
export const GENESIS_MAX = 5;

type StartMod = { modId: string; tier: number };
/** スタートの ＋MOD の一覧の出し入れ (同じ MOD は 1 つ。一覧の持ち方だけで、当たりの比べではない) */
const byId = (mods: readonly StartMod[]): Map<string, StartMod> => new Map(mods.map((x) => [x.modId, x]));
export const putStartMod = (mods: readonly StartMod[], modId: string, tier: number): StartMod[] => { const m = byId(mods); m.delete(modId); m.set(modId, { modId, tier }); return [...m.values()]; };
export const dropStartMod = (mods: readonly StartMod[], modId: string): StartMod[] => { const m = byId(mods); m.delete(modId); return [...m.values()]; };

/** そのベースが創生の樹から出るか (category はエンジンの部位の id = Rings など) */
export const genesisBase = (base: string, category: string): boolean => !FRAGMENTED.has(base) && (GENESIS_CATS.has(category) || base === "Grasping Mail");
