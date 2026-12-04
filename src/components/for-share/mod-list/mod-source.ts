/**
 * mod-source.ts — 特殊な出どころの MOD の絵と色 (スイッチ modSource、U-12p 案。オーナー 12-01「各アイコン用意してくれ」「エッセンスの彩度あげて」「創生の樹 MOD ちょっと色合いないのさみしい」)。
 * 絵は public/ui-art/mod-src/ の 256px の版 (冒涜・創生の樹・エッセンス・異界はオーナーの絵 orig/*.png、12-01「それぞれこのアイコン使って」。小さい元は Lanczos で拡大 + 軽いアンシャープ、大きい元は縮めるだけ。元の絵と作り方は docs/org/design/notes/2026-12-01-mod-source-icons.md)。
 * 絵と色の対応の正は表 mod-source-table.ts (U-12p、紙の表はそこから作る)。色はエッセンスと創生の樹の 2 つを CSS 変数 (--mod-ess / --mod-tree、styles/mod-source.css) の 1 か所に (オーナー 12-01「エッセンス色B創生の樹C」)。
 */
import type { ModGroup, PatchData } from "../../../services/craft-stage/engine";
import { flag } from "../../../web/release-flags";
import { GROUP_SOURCE, RUNE_ICON } from "./mod-source-table";

export const modSourceOn = (): boolean => flag("modSource");

const url = (name: string): string => `/ui-art/mod-src/${name}.webp`;
/** 節・札の絵。runeEn = ルーンの節のルーンの英語名、jewel = ジュエル (エッセンスの節はデリリウム)。スイッチが切れている・絵が無い時は null */
export function modSourceIcon(g: ModGroup, runeEn: string | null, jewel: boolean): string | null {
  if (!modSourceOn()) return null;
  if (runeEn) return RUNE_ICON[runeEn] ? url(RUNE_ICON[runeEn]) : null;
  const r = GROUP_SOURCE[g];
  const n = jewel && r.jewelIcon ? r.jewelIcon : r.icon;
  return n ? url(n) : null;
}

/** 創生の樹の MOD か (エンジンの MOD のタグ genesis_tree_*。シミュの tree-genesis.ts の isGenesisMod・デイリーの D-14 と同じ見分け) */
export const isGenesisModId = (data: PatchData | null | undefined, modId: string): boolean => !!data?.mods.get(modId)?.tags.some((t) => t.startsWith("genesis_tree_"));
