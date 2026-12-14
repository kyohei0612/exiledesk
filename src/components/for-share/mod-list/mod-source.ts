/**
 * mod-source.ts — 特殊な出どころの MOD の絵と色 (U-12p。0.1.852 で本番入りしたスイッチ modSource の分かれ道は 12-04 に片付けた、G-56。オーナー 12-01「各アイコン用意してくれ」「エッセンスの彩度あげて」「創生の樹 MOD ちょっと色合いないのさみしい」)。
 * 絵は public/ui-art/mod-src/ の 256px の版 (冒涜・創生の樹・エッセンス・異界はオーナーの絵 orig/*.png、12-01「それぞれこのアイコン使って」。小さい元は Lanczos で拡大 + 軽いアンシャープ、大きい元は縮めるだけ。元の絵と作り方は docs/org/design/notes/2026-12-01-mod-source-icons.md)。
 * 絵と色の対応の正は表 mod-source-table.ts (U-12p、紙の表はそこから作る)。色はエッセンスと創生の樹の 2 つを CSS 変数 (--mod-ess / --mod-tree、styles/mod-source.css) の 1 か所に (オーナー 12-01「エッセンス色B創生の樹C」)。
 */
import type { ModGroup, PatchData } from "../../../services/craft-stage/engine";
import { flag } from "../../../web/release-flags";
import { GROUP_SOURCE, RUNE_GLOW, RUNE_ICON, TAB_GLOW } from "./mod-source-table";

const url = (name: string): string => `/ui-art/mod-src/${name}.webp`;
/** 節・札の絵。runeEn = ルーンの節のルーンの英語名、jewel = ジュエル (エッセンスの節はデリリウム)。絵が無い時は null */
export function modSourceIcon(g: ModGroup, runeEn: string | null, jewel: boolean): string | null {
  if (runeEn) return RUNE_ICON[runeEn] ? url(RUNE_ICON[runeEn]) : null;
  const r = GROUP_SOURCE[g];
  if (g === "blood" && !flag("modTabStone")) return null; // 血の小瓶の絵はスイッチの下 (U-12p)
  const n = jewel && r.jewelIcon ? r.jewelIcon : r.icon;
  return n ? url(n) : null;
}

/** 創生の樹の MOD か (エンジンの MOD のタグ genesis_tree_*。シミュの tree-genesis.ts の isGenesisMod・デイリーの D-14 と同じ見分け) */
export const isGenesisModId = (data: PatchData | null | undefined, modId: string): boolean => !!data?.mods.get(modId)?.tags.some((t) => t.startsWith("genesis_tree_"));

/** 目次の札の石の板の印と光の色 (U-12p、スイッチ modTabStone)。切れている時は何も付けない (今の札のまま) */
export function tabGlow(g: ModGroup, runeEn: string | null): Record<string, unknown> {
  if (!flag("modTabStone")) return {};
  const c = (runeEn && RUNE_GLOW[runeEn]) || TAB_GLOW[g];
  return { "data-glow": g === "desecrated" || g === "otherworldly" ? "abyss" : g === "blood" ? "blood" : g === "normal" ? "plain" : "", style: { "--glow": c } };
}
