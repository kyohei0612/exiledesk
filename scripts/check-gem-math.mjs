/**
 * check-gem-math.mjs — ジェムコラプトの「個数の連鎖」と「丸め」の検算 (2026-09-20)
 *
 * オーナー指示:
 *   ・費用は切り上げ / 収入は切り下げ (1 未満は 1 つ下の通貨に落としてから)
 *   ・N 回やった時の個数は段ごとに切り下げ:
 *       できた 23% → その数だけ結晶 → 当たり (25%) が完成品 → 原石は 完成品 + 21 + 23% の個数
 *   ・自作で「賭けない」経路 (21 と 23% をそのまま売る) も比べる
 *
 *   node scripts/check-gem-math.mjs
 */
import { mkdtempSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const require_ = createRequire(import.meta.url);
function findEsbuild() {
  try { return require_.resolve("esbuild"); } catch {
    const store = "node_modules/.pnpm";
    const dir = readdirSync(store).find((d) => d.startsWith("esbuild@"));
    return require_.resolve("esbuild", { paths: [join(store, dir, "node_modules")] });
  }
}
const { build } = await import(pathToFileURL(findEsbuild()).href);
const dir = mkdtempSync(join(tmpdir(), "gemmath-"));
const bundle = async (entry, name) => {
  const out = join(dir, name);
  await build({ entryPoints: [entry], outfile: out, bundle: true, format: "esm", platform: "neutral", logLevel: "error", define: { "import.meta.env.DEV": "false", "import.meta.env": "{}" } }); // 読む先が VITE_WEB_API などを見る (無い時は undefined)
  return import(pathToFileURL(out).href);
};

let ng = 0;
const check = (name, ok, detail) => { console.log(`${ok ? "[OK]  " : "[NG]  "} ${name}\n    ${detail}`); if (!ok) ng++; };

// ---------------------------------------------------------------------------
// 個数の連鎖 (model.ts は純粋関数なのでそのまま読める)
// ---------------------------------------------------------------------------
const { evaluateRoutes, expectedCounts, DEFAULT_PARAMS } = await bundle("src/views/gem-corrupt/model.ts", "model.mjs");
// 素材 (高貴): 完成品が高く、23% に結晶を賭ける価値がある相場にする
const m = { baseGem: 3, gcp: 10, perfectJeweller: 5, vaal: 6, crystal: 12, uncut20: 4 };
const s = { level21: 500, quality23: 400, finished: 3000 };
const routes = evaluateRoutes(m, s, DEFAULT_PARAMS);
const byId = Object.fromEntries(routes.map((r) => [r.id, r]));
{
  const r = byId.craft;
  check("経路が 5 本 (賭けない自作を含む)", routes.length === 5 && !!byId.craftPlain, routes.map((x) => x.id).join(", "));
  check("自作: 相場が揃えば 23% に結晶を賭ける", r.ok && r.gambleAfterQuality === true, `ok=${r.ok} gambleQ=${r.gambleAfterQuality} gambleL=${r.gambleAfterLevel}`);
  const st = r.stage;
  // 既定の確率: レベル+1 = 1/4 × 1/2 = 12.5% / 品質 23% = 1/4 × 1/7 ≈ 3.57% / 結晶の当たり = 50% × 1/2 = 25%
  check("段の確率 (既定)", Math.abs(st.pLevel21 - 0.125) < 1e-9 && Math.abs(st.pQuality23 - 1 / 28) < 1e-9 && Math.abs(st.hitFromQuality23 - 0.25) < 1e-9,
    `21=${st.pLevel21} 23%=${st.pQuality23.toFixed(4)} 結晶当たり=${st.hitFromQuality23}`);
  // 100 回: 21 は floor(12.5)=12、23% は floor(3.57)=3 → 結晶 3 → 完成品 floor(0.75)=0 → 原石 = 0 + 12 + 0
  const c = expectedCounts(r, 100);
  check("100 回の連鎖: 21=12 / 23%→結晶 3 → 完成品 0 / 原石 12", c.level21 === 12 && c.crystals === 3 && c.finished === 0 && c.quality23 === 0 && c.uncut20 === 12,
    JSON.stringify(c));
  // 200 回: 23% = floor(7.14)=7 → 結晶 7 → 完成品 floor(1.75)=1 → 原石 = 1 + 25 + 0 = 26
  const c2 = expectedCounts(r, 200);
  check("200 回の連鎖: 23% 7 個 → 結晶 7 → 完成品 1 / 原石 26", c2.crystals === 7 && c2.finished === 1 && c2.level21 === 25 && c2.uncut20 === 26, JSON.stringify(c2));
  check("切り下げ: 期待値 × N より小さいか等しい", c2.finished <= 200 * r.pFinished && c2.crystals <= 200 * (r.expectedCrystals ?? 0) + 1e-9,
    `完成品 ${c2.finished} ≤ ${(200 * r.pFinished).toFixed(2)} / 結晶 ${c2.crystals} ≤ ${(200 * (r.expectedCrystals ?? 0)).toFixed(2)}`);
}
{
  const r = byId.craftPlain;
  const c = expectedCounts(r, 200);
  check("賭けない自作: 結晶 0、23% はそのまま売る (7 個)、原石 = 21 + 23% = 32", r.ok && c.crystals === 0 && c.quality23 === 7 && c.level21 === 25 && c.finished === 0 && c.uncut20 === 32, JSON.stringify(c));
  check("賭けない自作は結晶を使わない (期待本数 0)", (r.expectedCrystals ?? 0) === 0, `expectedCrystals=${r.expectedCrystals}`);
}
{
  const r = byId.buy21;
  const c = expectedCounts(r, 40);
  // 買った 21 を 40 個賭ける: 結晶 40、当たり = 50% × 1/6 ≈ 8.3% → floor(3.33) = 3、原石 0 (既に 21)
  check("21 を買って結晶: 結晶 40 / 完成品 3 / 原石 0", c.crystals === 40 && c.finished === 3 && c.uncut20 === 0, JSON.stringify(c));
}
{
  const r = byId.buy23;
  const c = expectedCounts(r, 40);
  // 買った 23% を 40 個賭ける: 結晶 40、当たり 25% → 10、原石は当たりの 10 だけ
  check("23% を買って結晶: 結晶 40 / 完成品 10 / 原石 10", c.crystals === 40 && c.finished === 10 && c.uncut20 === 10, JSON.stringify(c));
  // 内訳の 1 回の損益 (o.profit) を手で: 確定費用 = 23% 400 + 結晶 12 = 412。当たり = 3000 − 412 − 原石 4 = 2584、破壊 = −412
  const hit = r.outcomes.find((o) => o.sale === "finished");
  const lost = r.outcomes.find((o) => o.sale === null);
  check("23% を買って結晶: 内訳の損益 当たり +2584 / 破壊 −412 (o.net は売値 − 原石 = 2996 のまま)",
    !!hit && !!lost && Math.abs(hit.profit - 2584) < 1e-9 && Math.abs(lost.profit + 412) < 1e-9 && Math.abs(hit.net - 2996) < 1e-9,
    `hit=${hit?.profit} lost=${lost?.profit} net=${hit?.net}`);
  const ev = r.outcomes.reduce((a, o) => a + o.p * o.profit, 0);
  check("内訳の損益の期待値 = 1 回の期待収支 (ev)", Math.abs(ev - r.ev) < 1e-9, `Σp·profit=${ev.toFixed(4)} ev=${r.ev.toFixed(4)}`);
}
{
  // 23% にも原石を使う (オーナー指示「23% ジェムは 20 ジェム使う、今までのも含めて全部」): 自作の 23% 行に原石 1
  const r = byId.craftPlain;
  const q23 = r.outcomes.find((o) => o.sale === "quality23");
  check("自作の 23% 行は原石を 1 使う", !!q23 && q23.uncut === 1, `uncut=${q23?.uncut}`);
}

// ---------------------------------------------------------------------------
// 丸め (display-currency.ts は相場ストアを読むので、無い時は高貴だけで確かめる)
// ---------------------------------------------------------------------------
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ??= globalThis;
try {
  const dc = await bundle("src/state/display-currency.ts", "dc.mjs");
  const up = (x) => dc.roundMoney(x, "up");
  const dn = (x) => dc.roundMoney(x, "down");
  // 相場が無いので全通貨 1 高貴扱い = 高貴で見る
  check("費用 3.7 → 4 / 3.1 → 4 (切り上げ)", up(3.7).value === 4 && up(3.1).value === 4 && up(3.7).exalted === 4, `${up(3.7).value} / ${up(3.1).value}`);
  check("収入 12.5 → 12 / 12.9 → 12 (切り下げ)", dn(12.5).value === 12 && dn(12.9).value === 12, `${dn(12.5).value} / ${dn(12.9).value}`);
  check("整数はそのまま", up(4).value === 4 && dn(12).value === 12, `${up(4).value} / ${dn(12).value}`);
  // 換算の往復誤差 (60 神 → 高貴で 2 桁に丸め → 神に戻すと 59.99999) で 1 神落ちない
  check("誤差 59.99999 → 60 (切り下げでも落ちない) / 10.00001 → 10 (切り上げでも上がらない)", dn(59.99999).value === 60 && up(10.00001).value === 10 && dn(59.9).value === 59 && up(10.1).value === 11,
    `${dn(59.99999).value} / ${up(10.00001).value} / ${dn(59.9).value} / ${up(10.1).value}`);
  check("一番下の通貨で 1 未満は丸めない (0.02 → 0.02)", up(0.02).rounded === false && Math.abs(up(0.02).value - 0.02) < 1e-9, JSON.stringify(up(0.02)));
  // 既定の表示通貨は「適正」= 神から段を下げる (2026-09-26)。相場が無いと 1 神 = 1 高貴なので神で出る
  check("money() の書式: 費用 3.7 → '4 神' / 収入 12.5 → '12 神' (既定の適正)", dc.displayCurrency.money(3.7, { round: "up" }) === "4 神" && dc.displayCurrency.money(12.5, { round: "down" }) === "12 神",
    `${dc.displayCurrency.money(3.7, { round: "up" })} / ${dc.displayCurrency.money(12.5, { round: "down" })}`);
} catch (e) {
  check("丸めの検算 (読み込み)", false, String(e).slice(0, 200));
}

// ---------------------------------------------------------------------------
// 買う経路の仕入れ値は売値と別 (2026-09-26 監査)。自動ジェム監視は売値 = 実売の中央値 (売れていなければ 0)、
// 仕入れ値 = 今の最安値。売れていない条件を 0 で買える偽の黒字を出さない
// ---------------------------------------------------------------------------
{
  const sale = { level21: 900, quality23: 0, finished: 3000 };
  const noBuy = Object.fromEntries(evaluateRoutes(m, sale, DEFAULT_PARAMS, { level21: 900, quality23: null, finished: 3000 }).map((r) => [r.id, r]));
  check("仕入れ値が無い条件を買う経路は計算しない", noBuy.buy23.ok === false && noBuy.buy23.missing.includes("買値: 品質 23%"), `buy23 ok=${noBuy.buy23.ok} missing=${noBuy.buy23.missing.join("/")}`);
  const withBuy = Object.fromEntries(evaluateRoutes(m, sale, DEFAULT_PARAMS, { level21: 900, quality23: 700, finished: 3000 }).map((r) => [r.id, r]));
  check("仕入れ値は今の最安値 (売値 0 ではない)", withBuy.buy23.ok && withBuy.buy23.upfront === 700 + m.crystal && withBuy.buy23.ev < 100, `upfront=${withBuy.buy23.upfront} ev=${withBuy.buy23.ev.toFixed(1)}`);
  const legacy = Object.fromEntries(evaluateRoutes(m, s, DEFAULT_PARAMS).map((r) => [r.id, r]));
  check("仕入れ値を渡さなければ今まで通り売値で買う (ジェムコラプトの賭けの画面)", legacy.buy21.upfront === s.level21 + m.crystal && legacy.buy23.upfront === s.quality23 + m.crystal, `buy21=${legacy.buy21.upfront} buy23=${legacy.buy23.upfront}`);
}

// ---------------------------------------------------------------------------
// A-36 Web の覚える所: お気に入りの札の quickBest は、同じ売値・前提で useGemCorrupt の最も得と同じ道・同じ 100 あたりの損益
// ---------------------------------------------------------------------------
try {
  const { writeFileSync } = await import("node:fs");
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const src = (f) => JSON.stringify(join(process.cwd(), "src", f).replace(/\\/g, "/"));
  const entry = join(dir, "a36.ts");
  writeFileSync(entry, [
    `export * from ${src("views/gem-corrupt/vaal-memory.ts")};`,
    `export { marketStore } from ${src("state/market-store.ts")};`,
    `export { useGemCorrupt, GEMS } from ${src("views/gem-corrupt/useGemCorrupt.ts")};`,
    `export { useGemSaleManual } from ${src("views/gem-corrupt/use-gem-sale-manual.ts")};`,
    `export { roi } from ${src("views/gem-corrupt/model.ts")};`,
    `export { displayCurrency } from ${src("state/display-currency.ts")};`,
  ].join("\n"));
  const v = await bundle(entry, "a36.mjs");
  v.marketStore.league.value = { Value: "Check", DivinePrice: 300, ChaosDivinePrice: 30 };
  const it = (ApiId, CurrentPrice) => ({ ApiId, Text: ApiId, CurrentPrice, ItemId: 1 });
  v.marketStore.items.value = [it("uncut-skill-gem-16", 2.5), it("uncut-skill-gem-20", 12), it("gcp", 1.2), it("perfect-jewellers-orb", 40), it("vaal", 2), it("crystallised-corruption", 8)];
  const gem = v.GEMS.find((g) => !g.spirit && !g.buyOnly && g.kind === "skill");
  check("A-36 売値が無ければ quickBest は null", v.quickBest(gem) === null, gem.en);
  for (const c of [
    { sale: { level21: 80, quality23: 60, finished: 300 }, params: { ...DEFAULT_PARAMS } },
    { sale: { level21: 30, quality23: 25, finished: 500 }, params: { ...DEFAULT_PARAMS, crystalDestroy: 0.3 } },
    { sale: { level21: 10, quality23: 10, finished: 40 }, params: { ...DEFAULT_PARAMS, vaalNone: 2 } },
  ]) {
    v.writeManualSale(gem.en, c.sale);
    v.saveSetup(gem.en, { attempts: 20, mode: "count", params: c.params });
    const g = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g.sale.value = c.sale;
    g.params.value = c.params;
    const b = g.best.value;
    const ui = v.roi(b) * (v.displayCurrency.fromDisplay(100) ?? 100);
    const q = v.quickBest(gem);
    check(`A-36 quickBest = useGemCorrupt の最も得 (${JSON.stringify(c.sale)})`, !!q && q.route === b.id && Math.abs(q.per100 - ui) < 1e-9, `best=${b.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.per100.toFixed(3)} 名前=${v.routeLabel(b.id)}`);
  }
  // A-33 Web の ② で打った素材の単価は ③ の道にも入り、ジェムごとに覚えて quickBest も使う
  {
    v.writeManualSale(gem.en, { level21: 80, quality23: 60, finished: 300 });
    v.saveSetup(gem.en, { attempts: 10, mode: "count" });
    const g = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g.select(gem);
    const before = g.routes.value.find((r) => r.id === "buy23").ev;
    g.setMaterialOverride("uncut20", 14);
    const after = g.routes.value.find((r) => r.id === "buy23");
    check("A-33 素材の単価の上書きが ③ の道に入る (原石 12 → 14)", g.materials.value.uncut20 === 14 && g.marketMaterials.value.uncut20 === 12 && after.ev < before && g.materialOverrides.value.uncut20 === 14,
      `ev ${before.toFixed(2)} → ${after.ev.toFixed(2)}`);
    const q = v.quickBest(gem);
    const ui = v.roi(g.best.value) * (v.displayCurrency.fromDisplay(100) ?? 100);
    check("A-33 quickBest も覚えた上書きを使う", !!q && q.route === g.best.value.id && Math.abs(q.per100 - ui) < 1e-9, `best=${g.best.value.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.per100.toFixed(3)}`);
    v.saveSetup(gem.en, { attempts: 5, mode: "count" });
    const g2 = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g2.select(gem);
    check("A-33 選び直すと上書きが戻る (画面の saveSetup でも消えない)", g2.materials.value.uncut20 === 14, JSON.stringify(g2.materialOverrides.value));
    g2.setMaterialOverride("uncut20", null);
    check("A-33 null で相場に戻す", g2.materials.value.uncut20 === 12 && v.loadSetup(gem.en)?.materials === undefined, JSON.stringify(v.loadSetup(gem.en)));
  }
  const age = v.saleAge(gem.en);
  check("A-36 打った売値は時刻付きで新しい (3 日の線の内)", age.at != null && age.stale === false, JSON.stringify(age));
} catch (e) {
  check("A-36 quickBest の検算 (読み込み)", false, String(e).slice(0, 200));
}

console.log(ng === 0 ? "\n全部 OK" : `\nNG ${ng} 件`);
process.exit(ng === 0 ? 0 : 1);
