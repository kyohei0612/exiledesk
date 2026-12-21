// A-05 更新履歴は出さない: アプリ (App.vue) では起動の時の更新内容のポップアップ (initChangelog) と更新履歴の窓 (ChangelogDialog) を出さず、
// 左下の版は押せない札でアプリの版 (getVersion) を出す。2026-12-21 オーナー「案 3」
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("アプリの更新履歴は出さない (A-05)", () => {
  it("App.vue は initChangelog も ChangelogDialog も使わない", () => {
    const app = read("src/App.vue");
    expect(app).not.toMatch(/initChangelog|ChangelogDialog/);
  });
  it("左下の版はアプリの版で、押しても窓を開かない", () => {
    const side = read("src/components/LeftSidebar.vue");
    expect(side).toMatch(/getVersion/);
    expect(side).not.toMatch(/changelogOpen/);
  });
});
