// scripts/_tree-ideal-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("probe") }, test: { include: ["scripts/_tree-ideal-probe.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 1_800_000 } });
