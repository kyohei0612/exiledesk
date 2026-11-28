// scripts/tree-open-speed.probe.ts を回すだけの設定 (出しの見張り R-06b。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("speed") }, test: { include: ["scripts/tree-open-speed.probe.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 600_000 } });
