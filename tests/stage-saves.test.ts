// M-15c アイテムの保存 (12-26、要望 939d54db): 置き場は手元の localStorage `exiledesk.stage.saves.v1`、15 個まで (シミュのレシピと同じ数)、
// 保存すると一覧に入り、15 個ある時は保存しない、× で消える。開く (playBack) は作りかけの覚え M-03 と同じ道 (use-stage-keep.ts)
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const store = new Map<string, string>();

beforeAll(() => {
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
});

describe("アイテムの保存 (M-15c)", () => {
  it("15 個まで・シミュのレシピと同じ数・置き場の鍵", async () => {
    const { SAVE_CAP } = await import("../src/state/emulator/stage-saves");
    const { RECIPE_CAP } = await import("../src/state/simulator/tree-room");
    expect(SAVE_CAP).toBe(15);
    expect(SAVE_CAP).toBe(RECIPE_CAP);
    expect(read("src/state/emulator/stage-saves.ts")).toContain('const KEY = "exiledesk.stage.saves.v1"');
  });
  it("保存すると一覧に入り、15 個ある時は保存せず、消すと減る", async () => {
    const m = await import("../src/state/emulator/stage-saves");
    const item = { rarity: "rare", prefixes: [], suffixes: [] } as unknown as Parameters<typeof m.addStageSave>[2];
    const spec = { base: "Mnemonic Ring", itemLevel: 79, plan: null };
    const ids: string[] = [];
    for (let i = 0; i < m.SAVE_CAP; i++) { const id = m.addStageSave(`品 ${i}`, spec, item, 0); expect(id).not.toBeNull(); ids.push(id!); }
    expect(new Set(ids).size).toBe(m.SAVE_CAP);
    expect(m.stageSaves.value.length).toBe(m.SAVE_CAP);
    expect(m.addStageSave("16 個目", spec, item, 0)).toBeNull();
    m.removeStageSave(ids[0]!);
    expect(m.stageSaves.value.length).toBe(m.SAVE_CAP - 1);
    expect(JSON.parse(store.get("exiledesk.stage.saves.v1")!)).toHaveLength(m.SAVE_CAP - 1);
  });
  it("開くのは作りかけの覚えと同じ playBack", () => {
    expect(read("src/views/craft-stage/StageSaves.vue")).toMatch(/playBack\(r\.spec\)/);
    expect(read("src/views/craft-stage/use-stage-keep.ts")).toMatch(/export function playBack/);
  });
});
