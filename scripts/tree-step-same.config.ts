// scripts/tree-step-same.probe.ts を回すだけの設定 (見張り「段に分けて開いた木と一気に開いた木の数えが同じ」。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("step-same") }, test: { include: ["scripts/tree-step-same.probe.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 600_000 } });
