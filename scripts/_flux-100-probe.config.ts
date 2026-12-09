// scripts/_flux-100-probe.test.ts を回すだけの設定 (1.0 のフラックスの木の分け方の確かめ、シミュ部長 12-09)。tests/ の自動テストには入れない
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["scripts/_flux-100-probe.test.ts"], environment: "node", testTimeout: 120_000 } });
