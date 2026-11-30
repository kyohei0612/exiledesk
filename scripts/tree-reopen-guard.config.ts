// scripts/tree-reopen-guard.probe.ts を回すだけの設定 (出しの見張り R-06c。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物。
// 組み方の版は空で無い仮の物 (写し = 保存の built・デイリーの builtZ を作って開く道を通すため)
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("reopen-guard") }, test: { include: ["scripts/tree-reopen-guard.probe.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 1_800_000 } });
