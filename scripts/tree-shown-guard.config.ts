// scripts/tree-shown-guard.probe.ts を回すだけの設定 (見張り「知らせが指す箱は画面で行ける」run B11。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("shown-guard") }, test: { include: ["scripts/tree-shown-guard.probe.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 600_000 } });
