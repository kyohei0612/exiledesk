// scripts/_abyss-full-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)。仮の画面は _tree-field-probe と同じ
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["scripts/_abyss-full-probe.test.ts", "scripts/_abyss-full-sweep.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 1_200_000 } });
