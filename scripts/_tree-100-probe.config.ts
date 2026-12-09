// scripts/_tree-100-probe.test.ts を回すだけの設定 (1.0 の決まりで木を洗う、シミュ部長 12-09)。tests/ の自動テストには入れない。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("tree-100") }, test: { include: ["scripts/_tree-100-probe.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 3_600_000 } });
