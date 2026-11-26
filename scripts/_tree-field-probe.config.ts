// scripts/_tree-field-probe.test.ts を回すだけの設定 (tests/ の自動テストには入れない)
// 組み直し (tree-rebuild) が画面の部品を引くので、数え直しの台本 (_daily-recount-veil.mjs) と同じく location・history・localStorage の仮を先に置く
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["scripts/_tree-field-probe.test.ts"], setupFiles: ["scripts/_tree-field-probe.setup.ts"], environment: "node", testTimeout: 600_000 } });
