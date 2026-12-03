// scripts/_tree-rowtags-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("probe") }, test: { include: ["scripts/_tree-rowtags-probe.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 3_600_000 } });
