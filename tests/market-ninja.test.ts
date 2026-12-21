// 相場の表 (server/live/src/market/ninja.ts) を外に繋がずに確かめる (12-21 ジン部長)。
// 見張りの行: E-07 (取れない種類は前の表を残す・全部落ちたら投げる)・E-08 (今のリーグだけ)・E-09 (神建て × レート・10 本未満は入れない)
import { describe, expect, it } from "vitest";
import { fetchNinjaEconomy, marketOf, NINJA_TYPES, rowsOf, type NinjaEconomy } from "../server/live/src/market/ninja";

const overview = (lines: { id: string; v: number; vol: number }[]) => ({
  core: { primary: "divine", rates: { exalted: 300, chaos: 25 }, items: [{ id: "divine", name: "Divine Orb", image: "d.png" }] },
  lines: lines.map((l) => ({ id: l.id, primaryValue: l.v, volumePrimaryValue: l.vol, maxVolumeCurrency: "exalted", maxVolumeRate: 3, sparkline: { totalChange: 5, data: [1, 2, 5] } })),
  items: lines.map((l) => ({ id: l.id, name: `Name ${l.id}`, image: `${l.id}.png` })),
});

const fakeFetch = (fail: Set<string>, leagues = [{ name: "Standard", indexed: true }, { name: "HC Now", indexed: true, hardcore: true }, { name: "Now", indexed: true }]) =>
  (async (u: string) => {
    const url = new URL(u);
    if (url.pathname.endsWith("index-state")) return new Response(JSON.stringify({ economyLeagues: leagues }));
    const t = url.searchParams.get("type")!;
    if (fail.has(t)) return new Response("x", { status: 503 });
    return new Response(JSON.stringify(overview([{ id: `${t}-a`, v: 0.5, vol: 10 }, { id: `${t}-thin`, v: 1, vol: 9 }])));
  }) as unknown as typeof fetch;

describe("E-09 値段の形と出さない品", () => {
  it("取引 10 本未満は入れない・高貴建て = 神建て × レート", () => {
    const rows = rowsOf(overview([{ id: "a", v: 0.5, vol: 5 }, { id: "b", v: 0.5, vol: 4.9 }]), "Currency");
    expect(rows.map((r) => r.id)).toEqual(["a"]);
    const e: NinjaEconomy = { league: "Now", at: 0, exalted: 300, chaos: 25, rows, failed: [], icons: { divine: "", chaos: "", exalted: "" } };
    const m = marketOf(e);
    expect(m.items[0]).toMatchObject({ ApiId: "a", Text: "Name a", CurrentPrice: 150, ItemId: 0 });
    expect(m.leagues[0]).toMatchObject({ Value: "Now", IsCurrent: true, DivinePrice: 300, ChaosDivinePrice: 25 });
    expect(rows[0]!.spark).toEqual([1, 1.01, 1.02, 1.05]);
  });
});

describe("E-08 今のリーグだけ", () => {
  it("Standard・HC を飛ばして今のリーグを取る", async () => {
    const e = await fetchNinjaEconomy(fakeFetch(new Set()), null, new Date(0));
    expect(e.league).toBe("Now");
    expect(e.rows).toHaveLength(NINJA_TYPES.length);
  });
  it("今のリーグが無ければ投げる", async () => {
    await expect(fetchNinjaEconomy(fakeFetch(new Set(), [{ name: "Standard", indexed: true }]), null, new Date(0))).rejects.toThrow();
  });
});

describe("E-07 取れない時", () => {
  it("一部の種類が取れない時は前の表の行を残し failed に入れる", async () => {
    const prev = await fetchNinjaEconomy(fakeFetch(new Set()), null, new Date(0));
    const e = await fetchNinjaEconomy(fakeFetch(new Set(["Essences"])), prev, new Date(1));
    expect(e.rows.filter((r) => r.type === "Essences")).toHaveLength(1);
    expect(e.failed.join()).toContain("Essences");
  });
  it("全部取れない時は投げる (KV の前の値が残る)", async () => {
    await expect(fetchNinjaEconomy(fakeFetch(new Set(NINJA_TYPES)), null, new Date(0))).rejects.toThrow();
  });
});
