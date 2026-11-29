/**
 * sim-forge.ts — シミュの木の上の帯「鍛冶場の火」(S-94n、スイッチ simForge、根の印 data-sim-forge = 木の画面の section[data-tree-page])。
 * 見た目はデイリー (D-40c) と同じ共有の CSS (styles/forge-*.css、U-86)。違うのは色の変数 4 つだけで、
 * シミュは日で変わらないので、今のシミュの茶の地・金の落ち着いた雰囲気に合う固定の 1 組を根に置く
 * (オーナー 11-28「シミュは変わらないから雰囲気に合わせた色合いで作成してくれ」)。デイリーの中の木はデイリーの根と皮の色のまま
 */
import { computed } from "vue";
import { flag, type Flag } from "../../../web/release-flags";
import { dailyPage } from "../../../state/web-page";
// 見た目はデイリーと共有 (U-86)。シミュの画面はデイリーの部品を読まないので、ここでも読む (同じファイルは 1 度だけ)
import "../../../styles/forge-tabs.css";
import "../../../styles/forge-tools.css";
import "../../../styles/forge-more.css";
import "./sim-forge.css";
import "./sim-runbar.css"; // (S-94k3 ④、スイッチ runBarB) 帯の頭の段の並べ直し。html の印 data-flag-runbarb の間だけ

export const simForgeOn = flag("simForge" as Flag);
/** シミュの木の画面で鍛冶場の火を出すか (デイリーの挑戦の中の木には付けない) */
export const simForgeHere = computed(() => simForgeOn && !dailyPage.value);
/** 鉄 = 地の色相・真鍮と金と字 = 見出しの色相・火と溶けた金 = 光の色相・鮮やかさ (残り火を 1) */
export const SIM_FORGE_VARS: Record<string, string> = { "--forge-h": "34", "--forge-a": "42", "--forge-f": "34", "--forge-s": "0.75" };
