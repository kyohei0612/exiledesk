// scripts/_tree-pre10-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)
import { defineConfig } from "vitest/config";

export default defineConfig({ define: { __TREE_BUILD__: JSON.stringify("pre10-probe") }, test: { include: ["scripts/_tree-pre10-probe.test.ts"], environment: "node" } });
