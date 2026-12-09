/**
 * gone-in-100.ts — 1.0.0 で無くなったエッセンス・合金の行を部位の置き場 (pools.essence) から外す (E-51 の 1.0 の行)。
 *
 * 迅速の合金のベルトの「フラスコは毎秒 0.75〜1 チャージを得る」
 * ("Swift Alloy no longer grants Flasks gain 0.75-1 charges per second when used on Belts")。
 * 前は打つ時 (apply-essence.ts の essenceMods) だけ外していて、MOD の一覧 (modListFor)・シミュの完成の MOD・指名で付ける道 (placeMods) に残っていた。
 * 置き場から外すので、どの道も同じに無くなる。MOD の表 (data.mods) には残す (前の品の貼り付けの読み・× で外す物は id で引く)。
 * オーナー 12-09「パッチに合わせようか」。別の MOD に替わるかは poe2db 待ち。patch.ts の applyExtras の最後で当てる
 */
import type { PatchData } from "../../vendor/poe2htc/engine/types";

export const GONE_IN_100: ReadonlySet<string> = new Set(["Belts/PerfectEssence_FlaskChargeGeneration"]);

export function dropGoneIn100(data: PatchData): PatchData {
  const bases = new Map(data.bases);
  for (const [id, b] of data.bases) {
    const pool = b.pools?.essence;
    if (!pool || ![...pool.prefixes, ...pool.suffixes].some((x) => GONE_IN_100.has(x))) continue;
    const keep = (ids: readonly string[]) => ids.filter((x) => !GONE_IN_100.has(x));
    bases.set(id, { ...b, pools: { ...b.pools, essence: { ...pool, prefixes: keep(pool.prefixes), suffixes: keep(pool.suffixes) } } });
  }
  return { ...data, bases };
}
