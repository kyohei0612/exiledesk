/**
 * tree-genesis.ts — 創生の樹の MOD を手で始まりに付ける (S-08j2、スイッチ genesisStart)。
 * 創生の樹の MOD か・付けられるベースか (指輪・アミュレット・帯と Grasping Mail、割れた湖の 8 ベースは外す) はエンジンの
 * isGenesisTreeMod・genesisBaseOk (E-18a) を呼ぶだけ。シミュが持つのはスイッチと 1 つの品の上限 (GENESIS_MAX) と一覧の出し入れ
 */
import { genesisBaseOk, isGenesisTreeMod, type PatchData } from "../../craft-stage/engine";
import { flag, type Flag } from "../../../web/release-flags";

export const genesisOn = (): boolean => flag("genesisStart" as Flag);

/** 創生の樹の MOD か (エンジンの isGenesisTreeMod = タグで見る、E-18a) */
export const isGenesisMod = (data: PatchData, modId: string): boolean => isGenesisTreeMod(data, modId);

/** 1 つの品に付く創生の樹の MOD の数の上限 (S-08j2 ③、オーナー 11-28「創生の樹は５MODマックス」) */
export const GENESIS_MAX = 5;

type StartMod = { modId: string; tier: number };
/** スタートの ＋MOD の一覧の出し入れ (同じ MOD は 1 つ。一覧の持ち方だけで、当たりの比べではない) */
const byId = (mods: readonly StartMod[]): Map<string, StartMod> => new Map(mods.map((x) => [x.modId, x]));
export const putStartMod = (mods: readonly StartMod[], modId: string, tier: number): StartMod[] => { const m = byId(mods); m.delete(modId); m.set(modId, { modId, tier }); return [...m.values()]; };
export const dropStartMod = (mods: readonly StartMod[], modId: string): StartMod[] => { const m = byId(mods); m.delete(modId); return [...m.values()]; };

/** そのベースが創生の樹から出るか (category はエンジンの部位の id = Rings など)。部位と割れた湖・Grasping Mail の例外はエンジンの genesisBaseOk (E-18a) が決める */
export const genesisBase = (base: string, category: string): boolean => genesisBaseOk(base, category);
