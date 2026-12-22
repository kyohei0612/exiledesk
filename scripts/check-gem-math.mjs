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
const { evaluateRoutes, expectedCounts, expectedSales, DEFAULT_PARAMS, bestByRun, budgetRisk } = await bundle("src/views/gem-corrupt/model.ts", "model.mjs");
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
  // 12-22: 「自作して完成品を売る」は 21 も 23% も必ず結晶で賭ける。外れ (21 から 250・23% から 200) は原石 4 より高いので原石で 20 にして売る
  check("自作して完成品を売る: 21 も 23% も必ず賭ける", r.gambleAfterLevel === true && r.gambleAfterQuality === true && byId.craftPlain.gambleAfterLevel === false && byId.craftPlain.gambleAfterQuality === false,
    `craft L=${r.gambleAfterLevel} Q=${r.gambleAfterQuality} / plain L=${byId.craftPlain.gambleAfterLevel} Q=${byId.craftPlain.gambleAfterQuality}`);
  // 100 回: 21 = floor(12.5)=12・23% = floor(3.57)=3 → 結晶 15 → 完成品 floor(12/12)=1 + floor(0.75)=0 = 1、外れ 21 から floor(5)=5・23% から floor(0.75)=0 → 原石 = 1 + 5 + 0 = 6
  const c = expectedCounts(r, 100);
  check("100 回の連鎖: 21 12 + 23% 3 → 結晶 15 → 完成品 1 / 原石 6 (外れ 5 を含む)", c.level21 === 0 && c.crystals === 15 && c.finished === 1 && c.quality23 === 0 && c.uncut20 === 6,
    JSON.stringify(c));
  // 200 回: 21 = 25・23% = 7 → 結晶 32 → 完成品 floor(2.08)=2 + floor(1.75)=1 = 3、外れ floor(10.4)=10 + floor(1.75)=1 → 原石 = 3 + 11 = 14
  const c2 = expectedCounts(r, 200);
  check("200 回の連鎖: 結晶 32 → 完成品 3 / 原石 14 (外れ 11 を含む)", c2.crystals === 32 && c2.finished === 3 && c2.level21 === 0 && c2.uncut20 === 14, JSON.stringify(c2));
  // 賭けない道: 21 12・23% 3 をそのまま売る → 原石 15、結晶 0
  const cp = expectedCounts(byId.craftPlain, 100);
  check("100 回 (賭けない道): 21 12・23% 3 → 原石 15・結晶 0", cp.level21 === 12 && cp.quality23 === 3 && cp.crystals === 0 && cp.uncut20 === 15, JSON.stringify(cp));
  // 収支の使った数の既定 (期待値そのまま) の原石 = 回数 × 期待値の原石の個数 (外れを売る分も同じ数え方)
  for (const x of routes.filter((y) => y.ok && y.stage)) {
    const e = expectedCounts(x, 100, { exact: true });
    check(`原石の数が期待値と同じ (${x.id})`, Math.abs(e.uncut20 - 100 * (x.expectedUncut ?? 0)) < 1e-6, `連鎖 ${e.uncut20.toFixed(3)} / 期待値 ${(100 * (x.expectedUncut ?? 0)).toFixed(3)}`);
  }
  check("切り下げ: 期待値 × N より小さいか等しい", c2.finished <= 200 * r.pFinished && c2.crystals <= 200 * (r.expectedCrystals ?? 0) + 1e-9,
    `完成品 ${c2.finished} ≤ ${(200 * r.pFinished).toFixed(2)} / 結晶 ${c2.crystals} ≤ ${(200 * (r.expectedCrystals ?? 0)).toFixed(2)}`);
}
{
  const r = byId.craftPlain;
  const c = expectedCounts(r, 200);
  check("賭けない自作: 結晶 0、23% はそのまま売る (7 個)、原石 = 21 + 23% = 32", r.ok && c.crystals === 0 && c.quality23 === 7 && c.level21 === 25 && c.finished === 0 && c.uncut20 === 32, JSON.stringify(c));
  check("賭けない自作は結晶を使わない (期待本数 0)", (r.expectedCrystals ?? 0) === 0, `expectedCrystals=${r.expectedCrystals}`);
}
// A-31 (12-22「予算と回数どっちもいけるように」「アプリも合わせてくれ」): 最も得 = 選んだ物差し (回数 / 予算) の収支の期待値が一番大きい道。
// アプリ (run-amount.ts) も Web (use-vaal-web.ts) も bestByRun を呼ぶ。n 回の数は budgetRisk の profit と同じ
{
  const ok = routes.filter((r) => r.ok);
  for (const amount of [{ attempts: 10 }, { attempts: 100 }, { budget: 2000 }, { budget: 20000 }]) {
    const nOf = (r) => ("attempts" in amount ? amount.attempts : r.expectedCost > amount.budget ? null : Math.floor(amount.budget / r.expectedCost + 1e-9));
    const most = ok.filter((r) => nOf(r) != null).reduce((a, r) => (a == null || nOf(r) * r.ev > nOf(a) * a.ev ? r : a), null);
    const b = bestByRun(routes, amount);
    const risk = b ? budgetRisk(b, "attempts" in amount ? amount.attempts * b.expectedCost : amount.budget) : null;
    check(`最も得 = ${JSON.stringify(amount)} の収支の期待値が一番大きい道`, !!b && b.id === most?.id && !!risk && Math.abs(risk.profit - nOf(b) * b.ev) < 1e-6,
      `best=${b?.id} 一番大きい=${most?.id} n=${b ? nOf(b) : "—"} 収支=${risk?.profit.toFixed(1)}`);
  }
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
  // 買った 23% を 40 個賭ける: 結晶 40、当たり 25% → 10、外れ 25% → 10 (400 × 0.5 = 200 > 原石 4 なので原石で 20 にして売る)。原石 = 10 + 10 (12-22 に外れを足した)
  check("23% を買って結晶: 結晶 40 / 完成品 10 / 原石 20 (外れ 10 を含む)", c.crystals === 40 && c.finished === 10 && c.uncut20 === 20, JSON.stringify(c));
  // 内訳の 1 回の損益 (o.profit) を手で: 確定費用 = 23% 400 + 結晶 12 = 412。当たり = 3000 − 412 − 原石 4 = 2584、破壊 = −412
  const hit = r.outcomes.find((o) => o.sale === "finished");
  const lost = r.outcomes.find((o) => o.sale === null);
  check("23% を買って結晶: 内訳の損益 当たり +2584 / 破壊 −412 (o.net は売値 − 原石 = 2996 のまま)",
    !!hit && !!lost && Math.abs(hit.profit - 2584) < 1e-9 && Math.abs(lost.profit + 412) < 1e-9 && Math.abs(hit.net - 2996) < 1e-9,
    `hit=${hit?.profit} lost=${lost?.profit} net=${hit?.net}`);
  const ev = r.outcomes.reduce((a, o) => a + o.p * o.profit, 0);
  check("内訳の損益の期待値 = 1 回の期待収支 (ev)", Math.abs(ev - r.ev) < 1e-9, `Σp·profit=${ev.toFixed(4)} ev=${r.ev.toFixed(4)}`);
}
// 12-22 総当たり H: 完成品が原石より安い (3 < 原石 4) 時も、出来た完成品は完成の率と見込みに数える (内訳の「完成品 約 n 回」とそろえる)。
// 原石は売る物だけ: 23% を買って 40 回 = 当たり 25% → 完成品 10 (売らない、原石 0)・外れ 25% → 10 (200 > 4 で売る、原石 10)・破壊 50%
{
  const cheap = Object.fromEntries(evaluateRoutes(m, { level21: 500, quality23: 400, finished: 3 }, DEFAULT_PARAMS).map((r) => [r.id, r]));
  const r = cheap.buy23;
  const c = expectedCounts(r, 40);
  check("H 完成品が原石より安い: 完成の率 25% (売らない完成品も数える)", r.ok && Math.abs(r.pFinished - 0.25) < 1e-9, `pFinished=${r.pFinished}`);
  check("H 40 回: 完成品 10 / 原石 10 (外れの分だけ) = 期待値の原石 × 40", c.finished === 10 && c.uncut20 === 10 && Math.abs(40 * r.expectedUncut - 10) < 1e-9, `${JSON.stringify(c)} expectedUncut=${r.expectedUncut}`);
  // 期待収支は変わらない (完成品は売らないので 0): 外れ 0.25 × (200 − 4) − 412 = −363
  check("H 期待収支は売る物だけ: 0.25 × (200 − 4) − 412 = −363", Math.abs(r.ev + 363) < 1e-9, `ev=${r.ev}`);
  for (const x of Object.values(cheap).filter((y) => y.ok && y.stage)) {
    const e = expectedCounts(x, 100, { exact: true });
    check(`H 原石の数が期待値と同じ (完成品が安い時、${x.id})`, Math.abs(e.uncut20 - 100 * (x.expectedUncut ?? 0)) < 1e-6, `連鎖 ${e.uncut20.toFixed(3)} / 期待値 ${(100 * (x.expectedUncut ?? 0)).toFixed(3)}`);
  }
}
// 12-22 総当たり G: 外れが原石代より安く売らない時も、収支の「その他」の既定の売値は外れの値打ち (23% 400 × 0.5 = 200、原石 300)
{
  const g = Object.fromEntries(evaluateRoutes({ ...m, uncut20: 300 }, s, DEFAULT_PARAMS).map((r) => [r.id, r]));
  const e = expectedSales(g.buy23);
  check("G 売らない外れの売値 = 200 (「—」にしない)、売る数は 0", e.other.qty === 0 && e.other.price === 200, JSON.stringify(e.other));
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
// A-36 Web の覚える所: お気に入りの札の quickBest は、同じ売値・前提・回数で Web の最も得 (bestByRun = n 回の収支の期待値が一番大きい道) と同じ道・同じ n 回の収支 (12-22)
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
    `export { roi, bestByRun } from ${src("views/gem-corrupt/model.ts")};`,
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
    const b = v.bestByRun(g.routes.value, { attempts: 20 });
    const ui = b.ev * 20;
    const q = v.quickBest(gem);
    check(`A-36 quickBest = Web の最も得 (20 回の収支の期待値、${JSON.stringify(c.sale)})`, !!q && q.route === b.id && q.attempts === 20 && Math.abs(q.expected - ui) < 1e-9, `best=${b.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.expected.toFixed(3)} 名前=${v.routeLabel(b.id)}`);
    const most = Math.max(...g.routes.value.filter((r) => r.ok).map((r) => r.ev * 20));
    check(`A-36 Web の最も得は 20 回の収支の期待値が一番大きい道 (${JSON.stringify(c.sale)})`, Math.abs(ui - most) < 1e-9, `best=${ui.toFixed(3)} 一番大きい=${most.toFixed(3)}`);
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
    const wb = v.bestByRun(g.routes.value, { attempts: 10 });
    const ui = wb.ev * 10;
    check("A-33 quickBest も覚えた上書きを使う", !!q && q.route === wb.id && Math.abs(q.expected - ui) < 1e-9, `best=${wb.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.expected.toFixed(3)}`);
    v.saveSetup(gem.en, { attempts: 5, mode: "count" });
    const g2 = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g2.select(gem);
    check("A-33 選び直すと上書きが戻る (画面の saveSetup でも消えない)", g2.materials.value.uncut20 === 14, JSON.stringify(g2.materialOverrides.value));
    g2.setMaterialOverride("uncut20", null);
    check("A-33 null で相場に戻す", g2.materials.value.uncut20 === 12 && v.loadSetup(gem.en)?.materials === undefined, JSON.stringify(v.loadSetup(gem.en)));
  }
  // 12-22 2 回目の総当たり: ジェムの値段の 0 は空と同じ未入力 (計算も)、打った数と単位はそのまま覚える
  {
    v.writeManualSale(gem.en, { level21: null, quality23: null, finished: null });
    const g = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g.select(gem);
    g.typedSale.value = { level21: { v: 0.3, c: "divine" }, quality23: null, finished: { v: 1, c: "divine" } };
    const empty = g.routes.value.map((r) => `${r.id}:${r.ok}`).join(",");
    const bEmpty = v.bestByRun(g.routes.value, { attempts: 10 })?.id;
    g.typedSale.value = { ...g.typedSale.value, quality23: { v: 0, c: "divine" } };
    const zero = g.routes.value.map((r) => `${r.id}:${r.ok}`).join(",");
    const bZero = v.bestByRun(g.routes.value, { attempts: 10 })?.id;
    check("ジェムの値段の 0 = 空と同じ未入力 (道の計算できる / できない・最も得が同じ)", g.calcSale.value.quality23 === null && empty === zero && bEmpty === bZero, `空 ${empty} best=${bEmpty} / 0 ${zero} best=${bZero}`);
    g.typedSale.value = { ...g.typedSale.value, quality23: { v: 0.37, c: "divine" } };
    await new Promise((r) => setTimeout(r, 0)); // 残すのは watch (次の刻み) なので待つ
    const g2 = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g2.select(gem);
    const t = g2.typedSale.value.quality23;
    check("打った 0.37 神は読み直しても 0.37 神 (高貴に直して丸めない)", !!t && t.v === 0.37 && t.c === "divine" && Math.abs(g2.sale.value.quality23 - 0.37 * 300) < 1e-9, JSON.stringify(t));
    const q = v.quickBest(gem);
    check("quickBest も打った数 × 今のレートで読む", !!q && Math.abs(v.savedSaleOf(gem.en).quality23 - 111) < 1e-9, JSON.stringify(v.savedSaleOf(gem.en)));
  }
  const age = v.saleAge(gem.en);
  check("A-36 打った売値は時刻付きで新しい (3 日の線の内)", age.at != null && age.stale === false, JSON.stringify(age));
} catch (e) {
  check("A-36 quickBest の検算 (読み込み)", false, String(e).slice(0, 200));
}

console.log(ng === 0 ? "\n全部 OK" : `\nNG ${ng} 件`);
process.exit(ng === 0 ? 0 : 1);
