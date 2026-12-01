/**
 * mod-source.ts — 特殊な出どころの MOD の絵と色 (スイッチ modSource、U-12p 案。オーナー 12-01「各アイコン用意してくれ」「エッセンスの彩度あげて」「創生の樹 MOD ちょっと色合いないのさみしい」)。
 * 絵は public/ui-art/mod-src/ の 256px の版 (冒涜・創生の樹・エッセンス・異界はオーナーの絵 orig/*.png、12-01「それぞれこのアイコン使って」。小さい元は Lanczos で拡大 + 軽いアンシャープ、大きい元は縮めるだけ。元の絵と作り方は docs/org/design/notes/2026-12-01-mod-source-icons.md)。
 * 色はエッセンスと創生の樹の 2 つを CSS 変数 (--mod-ess / --mod-tree、styles/mod-source.css) の 1 か所に (オーナー 12-01「エッセンス色B創生の樹C」)。
 */
import type { ModGroup, PatchData } from "../../../services/craft-stage/engine";
import { flag } from "../../../web/release-flags";

export const modSourceOn = (): boolean => flag("modSource");

const url = (name: string): string => `/ui-art/mod-src/${name}.webp`;
/** 特殊 MOD のあるルーン (エンジンの RUNES の pool の 6 つ) の英語名 → 絵 */
const RUNE_ICON: Record<string, string> = {
  "Thrud's Might": "rune-thruds-might",
  "Uhtred's Sidereus": "rune-uhtreds-sidereus",
  "Kolr's Hunt": "rune-kolrs-hunt",
  "Katla's Gloom": "rune-katlas-gloom",
  "Vorana's Carnage": "rune-voranas-carnage",
  "Medved's Tending": "rune-medveds-tending",
};
/** 節の種類の絵 (一般は無し) */
const GROUP_ICON: Partial<Record<ModGroup, string>> = { desecrated: "desecrated", otherworldly: "otherworldly", essence: "essence", perfect_essence: "essence", special: "genesis" };

/** 節・札の絵。runeEn = ルーンの節のルーンの英語名、jewel = ジュエル (エッセンスの節はデリリウム)。スイッチが切れている・絵が無い時は null */
export function modSourceIcon(g: ModGroup, runeEn: string | null, jewel: boolean): string | null {
  if (!modSourceOn()) return null;
  if (runeEn) return RUNE_ICON[runeEn] ? url(RUNE_ICON[runeEn]) : null;
  if (jewel && (g === "essence" || g === "perfect_essence")) return url("delirium");
  const n = GROUP_ICON[g];
  return n ? url(n) : null;
}

/** 創生の樹の MOD か (エンジンの MOD のタグ genesis_tree_*。シミュの tree-genesis.ts の isGenesisMod・デイリーの D-14 と同じ見分け) */
export const isGenesisModId = (data: PatchData | null | undefined, modId: string): boolean => !!data?.mods.get(modId)?.tags.some((t) => t.startsWith("genesis_tree_"));
