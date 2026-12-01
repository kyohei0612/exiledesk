/**
 * mod-source.ts — 特殊な出どころの MOD の絵と色 (スイッチ modSource、U-12p 案。オーナー 12-01「各アイコン用意してくれ」「エッセンスの彩度あげて」「創生の樹 MOD ちょっと色合いないのさみしい」)。
 * 絵は public/ui-art/mod-src/ に置いた高解像度の版 (元の絵から Lanczos で 256px に拡大 + 軽いアンシャープ。元の絵と作り方は docs/org/design/notes/2026-12-01-mod-source-icons.md)。
 * 色はエッセンスと創生の樹の 2 つを CSS 変数 (--mod-ess / --mod-tree、styles/mod-source.css) の 1 か所に。案は開発版で ?essColor=a|b|c|now・?treeColor=a|b|c|now で切り替える仮の口 (オーナーが選んだら 1 つにして外す)。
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
/** 節の種類の絵 (一般は無し。創生の樹などは repo に絵が無いので今は無し = 質問中) */
const GROUP_ICON: Partial<Record<ModGroup, string>> = { desecrated: "desecrated", otherworldly: "otherworldly", essence: "essence", perfect_essence: "essence" };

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

/** 色の案の仮の切り替え (?essColor=a|b|c|now・?treeColor=a|b|c|now、既定 a)。<html data-ess-color / data-tree-color> に書く。main.ts が 1 回 */
export function markModColors(): void {
  if (!modSourceOn()) return;
  const q = new URLSearchParams(location.search);
  const pick = (k: string): string => { const v = q.get(k); return v && /^(a|b|c|now)$/.test(v) ? v : "a"; };
  document.documentElement.dataset.essColor = pick("essColor");
  document.documentElement.dataset.treeColor = pick("treeColor");
}
