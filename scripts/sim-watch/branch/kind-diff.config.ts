// scripts/sim-watch/branch/kind-diff.test.ts (結果の箱の数えの前と後、sim-rules-hand A9) を回すだけの設定。tests/ の自動テストには入れない
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["scripts/sim-watch/branch/kind-diff.test.ts"], environment: "node", setupFiles: ["scripts/sim-watch/branch/setup.ts"], testTimeout: 1_800_000 } });
