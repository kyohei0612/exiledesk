/**
 * sim-forge.ts — シミュの木の上の帯「鍛冶場の火」(S-94n、0.1.845 で本番入り、根の印 data-sim-forge = 木の画面の section[data-tree-page])。
 * 見た目はデイリー (D-40c) と同じ共有の CSS (styles/forge-*.css、U-86)。違うのは色の変数 4 つだけで、
 * シミュは日で変わらないので、今のシミュの茶の地・金の落ち着いた雰囲気に合う固定の 1 組を根に置く
 * (オーナー 11-28「シミュは変わらないから雰囲気に合わせた色合いで作成してくれ」)。デイリーの中の木はデイリーの根と皮の色のまま
 */
import { computed } from "vue";
import { dailyPage } from "../../../state/web-page";
// 見た目はデイリーと共有 (U-86)。シミュの画面はデイリーの部品を読まないので、ここでも読む (同じファイルは 1 度だけ)
import "../../../styles/forge-tabs.css";
import "../../../styles/forge-tools.css";
import "../../../styles/forge-more.css";
import "./sim-forge.css";
import "./sim-runbar.css"; // (S-94k3 ④) 帯の頭の段の並べ直し (0.1.846 で本番入り。スイッチ runBarB の分かれ道は 12-04 に片付けた、G-56)
import "../../../styles/tree-forge-b.css"; // (U-86b 案 B 炉の計器盤、スイッチ treeLookB) 上の帯と木の外の枠。根の印 data-tree-look-b の下だけ

/** シミュの木の画面で鍛冶場の火を出すか (デイリーの挑戦の中の木には付けない) */
export const simForgeHere = computed(() => !dailyPage.value);
/** 鉄 = 地の色相・真鍮と金と字 = 見出しの色相・火と溶けた金 = 光の色相・鮮やかさ (残り火を 1) */
export const SIM_FORGE_VARS: Record<string, string> = { "--forge-h": "34", "--forge-a": "42", "--forge-f": "34", "--forge-s": "0.75" };
