// scripts/_tree-opendot-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)。仮の画面は _tree-field-probe.setup.ts と同じ
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";

export default defineConfig({ plugins: [vue()], test: { include: ["scripts/_tree-opendot-probe.test.ts"], setupFiles: ["scripts/_tree-nosave-probe.setup.ts"], environment: "node", testTimeout: 600_000 } });
