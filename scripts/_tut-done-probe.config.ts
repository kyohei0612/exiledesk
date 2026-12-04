// scripts/_tut-done-probe.test.ts を回すだけの設定 (チュートリアルの済みの判定の前後の比べ。tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ物
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("tut-done-probe") }, test: { include: ["scripts/_tut-done-probe.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 1_800_000 } });
