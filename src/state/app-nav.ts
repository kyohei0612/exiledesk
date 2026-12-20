/**
 * 画面遷移の共有状態 (2026-09-14)
 *
 * App.vue のローカル変数だった activeNav をここに移し、画面から別の画面へ飛べるようにする。
 * 例: 自動ジェム監視の一覧のジェム → ヴァールの天秤のジェムコラプトのタブ (そのジェムを選んで計算開始)。
 * CenterContent は keep-alive なので、飛び先の画面は「受け取り待ちの値」を watch して拾う。
 *
 * 2026-12-21 (G-07): アプリはカレンシーランキング・取引履歴・ヴァールの天秤・設定だけ。
 * クラフト計算機 (上位プレイヤーの MOD を含む)・アドニアの賭け・クラフトステージへの道は消した。
 */
import { ref } from "vue";

/** 表示中の画面 (LeftSidebar の id) */
export const activeNav = ref<string>("econ-currency");

// ---- ヴァールの天秤 (views/VaalScales.vue) のタブ ----
// 規格外の賭け (rare-craft) は 2026-10-09、アドニアの賭け (overquality) は 2026-12-21 に削除
export type VaalScalesTab = "gem-corrupt" | "gem-watch";
export const VAAL_SCALES_TABS: readonly { id: VaalScalesTab; icon: string; label: string }[] = [
  { id: "gem-corrupt", icon: "🜏", label: "ジェムコラプトの賭け" },
  { id: "gem-watch", icon: "◎", label: "自動ジェム監視" },
];
/** ヴァールの天秤で開いているタブ。画面を離れても覚えている (keep-alive と同じ扱い) */
export const vaalScalesTab = ref<VaalScalesTab>("gem-corrupt");

/** ヴァールの天秤の指定のタブへ移動する */
export function openVaalScales(tab: VaalScalesTab): void {
  vaalScalesTab.value = tab;
  activeNav.value = "vaal-scales";
}

/** ジェムコラプトの賭けで開いてほしいジェム (英語名)。画面側が受け取ったら null に戻す */
export const pendingGemCorrupt = ref<string | null>(null);

/** ジェムコラプトの賭けへ移動し、そのジェムで計算を始めさせる */
export function openGemCorrupt(nameEn: string): void {
  pendingGemCorrupt.value = nameEn;
  openVaalScales("gem-corrupt");
}
