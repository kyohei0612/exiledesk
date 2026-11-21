// scripts/_recipe-reopen-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { setupFiles: ["scripts/_recipe-reopen-setup.ts"], include: ["scripts/_recipe-reopen-probe.test.ts"], environment: "node", testTimeout: 600_000 } });
