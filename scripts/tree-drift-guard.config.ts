// scripts/tree-drift-guard.probe.ts を回すだけの設定 (出しの見張り R-06d。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("drift-guard") }, test: { include: ["scripts/tree-drift-guard.probe.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 1_800_000 } });
