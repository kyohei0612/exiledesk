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
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { LIGHT as FAV_N } from "./check-gem-fav.mjs";
// 速さ (12-28): A-36 お気に入りの札 (下の終わり) は 1 件ごとにバンドルを読み直して重い (1 本で 23 秒)。同じ件 (0〜99・種固定) を子の node 6 本に分けて始めに走らせ、下の照らしと並べる
const dir = mkdtempSync(join(tmpdir(), "gemmath-")); process.on("exit", () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* 消せなくても結果は変えない */ } }); // 子の束 (gemfav-) もこの中に作らせる (TEMP)。自分の dir だけ終わり・落ちた時に消す (12-28、子は下で待ってから終わる)
const FAV = fileURLToPath(new URL("./check-gem-fav.mjs", import.meta.url)), FAV_PER = Math.ceil(FAV_N / 6), favT0 = Date.now();
const favKids = Array.from({ length: Math.ceil(FAV_N / FAV_PER) }, (_, k) => new Promise((res) => { // 1 本 = check-gem-fav の単独の子 (--batch from to repo → 1 行の JSON)
  const c = spawn(process.execPath, [FAV, "--batch", String(k * FAV_PER), String(Math.min(FAV_N, (k + 1) * FAV_PER)), process.cwd()], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, TEMP: dir, TMP: dir } }); let out = "", err = ""; c.stdout.on("data", (d) => (out += d)); c.stderr.on("data", (d) => (err += d)); c.on("close", (code) => res({ code, out, err })); }));
const require_ = createRequire(import.meta.url);
function findEsbuild() {
  try { return require_.resolve("esbuild"); } catch {
    const store = "node_modules/.pnpm";
    const dir = readdirSync(store).find((d) => d.startsWith("esbuild@"));
    return require_.resolve("esbuild", { paths: [join(store, dir, "node_modules")] });
  }
}
const { build } = await import(pathToFileURL(findEsbuild()).href);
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
const { evaluateRoutes, expectedCounts, expectedSales, DEFAULT_PARAMS, bestByRun, budgetRisk, runsOf, runCost: floorCost, runProfit: floorProfit } = await bundle("src/views/gem-corrupt/model.ts", "model.mjs");
// 素材 (高貴): 完成品が高く、23% に結晶を賭ける価値がある相場にする
const m = { baseGem: 3, gcp: 10, perfectJeweller: 5, vaal: 6, crystal: 12, uncut20: 4 };
const s = { level21: 500, quality23: 400, finished: 3000 };
// 外れを売る仕組み (前提で外れの値打ちを入れた時) の照らしは外れ 0.5 で。既定 (0 = 捨てる、12-23) は下の A-32 の節
const P5 = { ...DEFAULT_PARAMS, leftoverFraction: 0.5 };
const routes = evaluateRoutes(m, s, P5);
const byId = Object.fromEntries(routes.map((r) => [r.id, r]));
{
  // 12-27: レベル +1 に結晶を打つ道 (craft = 自作して完成品を売る・buy21 = レベル 21 を買って結晶) は消した (オーナー「そのルート消してくれ」)。
  // 残る道 = 賭けない自作・レベル +1 は売り 23% は結晶の自作・23% を買って結晶・完成品を買う (基準)
  check("経路が 4 本 (賭けない自作・レベル +1 は売り 23% は結晶の自作・23% を買う・完成品を買う)", routes.length === 4 && JSON.stringify(routes.map((x) => x.id)) === JSON.stringify(["craftPlain", "craftMix", "buy23", "buyFinished"]), routes.map((x) => x.id).join(", "));
  check("消した道 (craft・buy21) は無い", !byId.craft && !byId.buy21, Object.keys(byId).join(", "));
  // 12-27 A-31: craftMix = レベル +1 はそのまま売り、品質 23% だけ必ず結晶 (オーナー「たてて」)
  const r = byId.craftMix;
  check("A-31 craftMix: レベル +1 は賭けず、品質 23% だけ賭ける", r.ok && r.gambleAfterQuality === true && r.stage.gambleQuality23 === true && !("gambleAfterLevel" in r) && !("gambleLevel21" in r.stage),
    `ok=${r.ok} Q=${r.gambleAfterQuality} stageQ=${r.stage?.gambleQuality23}`);
  // 見本の値段 (神) の 1 回の期待値をブラック 274 の手計算 (12-28、ヴァールで品質 23% = 25% × 40% = 10%・23% に結晶でレベル +1 = 25%) と照らす:
  // 23% に結晶 = 0.25 × (22 − 3.33) − 0.407 ≈ +4.26 / 23% だけ結晶 +0.627 / 両方売る +0.201 (23% の 3 神 < 原石 3.33 で売らない) / 23% を 3 神で買って結晶 +1.26
  // 23% だけ結晶 = 0.125 × (9 − 3.33) + 0.10 × (0.25 × (22 − 3.33) − 0.407) − (0.046 + 4 × 0.0099 + 0.408 + 0.014)。赤字にならないレベル 21 = 3.98 神
  const mD = { baseGem: 0.046, gcp: 0.0099, perfectJeweller: 0.408, vaal: 0.014, crystal: 0.407, uncut20: 3.33 };
  const sD = { level21: 9, quality23: 3, finished: 22 };
  const rD = Object.fromEntries(evaluateRoutes(mD, sD, DEFAULT_PARAMS).map((x) => [x.id, x]));
  const stepQ = 0.25 * (22 - 3.33) - 0.407;
  const handMix = 0.125 * (9 - 3.33) + 0.1 * stepQ - (0.046 + 4 * 0.0099 + 0.408 + 0.014);
  check("A-31 craftMix: 1 回の期待値が手計算と合う (見本の値段)", Math.abs(rD.craftMix.ev - handMix) < 1e-9 && Math.abs(rD.craftMix.ev - 0.6272) < 0.001, `ev=${rD.craftMix.ev.toFixed(4)} 手計算=${handMix.toFixed(4)} (23% に結晶 ${stepQ.toFixed(3)})`);
  const mixAt = (l21) => evaluateRoutes(mD, { ...sD, level21: l21 }, DEFAULT_PARAMS).find((x) => x.id === "craftMix").ev;
  check("A-31 craftMix: 赤字にならないレベル 21 ≈ 3.98 神 (見本の値段)", mixAt(3.97) < 0 && mixAt(3.99) > 0, `3.97 → ${mixAt(3.97).toFixed(4)} / 3.99 → ${mixAt(3.99).toFixed(4)}`);
  check("A-31 残る道の値 (見本の値段: 両方売る +0.201・23% を 3 神で買って結晶 +1.26・完成品を買う 0)",
    Math.abs(rD.craftPlain.ev - 0.201) < 0.001 && Math.abs(rD.buy23.ev - 1.2605) < 0.001 && rD.buyFinished.ev === 0,
    `plain=${rD.craftPlain.ev.toFixed(4)} buy23=${rD.buy23.ev.toFixed(4)} buyFinished=${rD.buyFinished.ev}`);
  const st = r.stage;
  // 既定の確率 (A-32 12-28): レベル+1 = 1/4 × 1/2 = 12.5% / 品質 23% = 1/4 × 40% (品質が動いた時に 23% になる割合) = 10%
  // (オーナー 12-28「60回ヴァールうって７－１０個くらい」。前の 1/92 は間違い) / 23% に結晶の当たり = 残る 50% × レベル ±1 の半々 = 25%
  check("段の確率 (既定)", Math.abs(st.pLevel21 - 0.125) < 1e-9 && Math.abs(st.pQuality23 - 0.1) < 1e-9 && Math.abs(st.hitFromQuality23 - 0.25) < 1e-9,
    `21=${st.pLevel21} 23%=${st.pQuality23.toFixed(5)} 結晶当たり=${st.hitFromQuality23}`);
  check("賭けない自作は 23% も賭けない", byId.craftPlain.gambleAfterQuality === false && byId.craftPlain.stage.gambleQuality23 === false, `plain Q=${byId.craftPlain.gambleAfterQuality}`);
  // 100 回: 21 = floor(12.5)=12 はそのまま売る・23% = 10 → 結晶 10 → 完成品 floor(2.5)=2・外れ floor(2.5)=2 (外れ 0.5 × 400 = 200 > 原石 4 で売る) → 原石 = 12 + 2 + 2 = 16
  const c = expectedCounts(r, 100);
  check("100 回の連鎖: 21 12 (売る) + 23% 10 → 結晶 10 → 完成品 2 / 原石 16", c.level21 === 12 && c.crystals === 10 && c.finished === 2 && c.quality23 === 0 && c.uncut20 === 16,
    JSON.stringify(c));
  // 1000 回: 21 = 125・23% = 100 → 結晶 100 → 完成品 25、外れ 25 (23% から 200 > 原石 4 なので原石で 20 にして売る) → 原石 = 125 + 25 + 25 = 175
  const c2 = expectedCounts(r, 1000);
  check("1000 回の連鎖: 23% 100 → 結晶 100 → 完成品 25 / 原石 175 (21 の 125・外れ 25 を含む)", c2.crystals === 100 && c2.finished === 25 && c2.level21 === 125 && c2.uncut20 === 175, JSON.stringify(c2));
  // 賭けない道: 21 12・23% 10 をそのまま売る → 原石 22、結晶 0
  const cp = expectedCounts(byId.craftPlain, 100);
  check("100 回 (賭けない道): 21 12・23% 10 → 原石 22・結晶 0", cp.level21 === 12 && cp.quality23 === 10 && cp.crystals === 0 && cp.uncut20 === 22, JSON.stringify(cp));
  // 収支の使った数の既定 (期待値そのまま) の原石 = 回数 × 期待値の原石の個数 (外れを売る分も同じ数え方)
  for (const x of routes.filter((y) => y.ok && y.stage)) {
    const e = expectedCounts(x, 100, { exact: true });
    check(`原石の数が期待値と同じ (${x.id})`, Math.abs(e.uncut20 - 100 * (x.expectedUncut ?? 0)) < 1e-6, `連鎖 ${e.uncut20.toFixed(3)} / 期待値 ${(100 * (x.expectedUncut ?? 0)).toFixed(3)}`);
  }
  check("切り下げ: 期待値 × N より小さいか等しい", c2.finished <= 1000 * r.pFinished && c2.crystals <= 1000 * (r.expectedCrystals ?? 0) + 1e-9,
    `完成品 ${c2.finished} ≤ ${(1000 * r.pFinished).toFixed(2)} / 結晶 ${c2.crystals} ≤ ${(1000 * (r.expectedCrystals ?? 0)).toFixed(2)}`);
}
{
  const r = byId.craftPlain;
  const c = expectedCounts(r, 200);
  // 200 回: 21 = 25・23% = 20 をそのまま売る → 原石 45
  check("賭けない自作: 結晶 0、23% はそのまま売る (20 個)、原石 = 21 + 23% = 45", r.ok && c.crystals === 0 && c.quality23 === 20 && c.level21 === 25 && c.finished === 0 && c.uncut20 === 45, JSON.stringify(c));
  check("賭けない自作は結晶を使わない (期待本数 0)", (r.expectedCrystals ?? 0) === 0, `expectedCrystals=${r.expectedCrystals}`);
}
// A-31 (12-22「予算と回数どっちもいけるように」「アプリも合わせてくれ」): 最も得 = 選んだ物差し (回数 / 予算) の収支の期待値が一番大きい道。
// アプリ (run-amount.ts) も Web (use-vaal-web.ts) も bestByRun を呼ぶ。n 回の数は budgetRisk の profit と同じ
{
  const ok = routes.filter((r) => r.ok);
  for (const amount of [{ attempts: 10 }, { attempts: 100 }, { budget: 2000 }, { budget: 20000 }]) {
    const nOf = (r) => runsOf(r, amount); // 予算は n 回の費用 ≤ 予算 の一番大きい回数 (下の節で照らす、12-23)
    const most = ok.filter((r) => nOf(r) != null).reduce((a, r) => (a == null || floorProfit(r, nOf(r)) > floorProfit(a, nOf(a)) ? r : a), null); // n 回の収支は売る物の数を切り捨て (A-31 12-23)
    const b = bestByRun(routes, amount);
    const risk = b ? budgetRisk(b, amount) : null;
    check(`最も得 = ${JSON.stringify(amount)} の収支の期待値が一番大きい道`, !!b && b.id === most?.id && !!risk && Math.abs(risk.profit - floorProfit(b, nOf(b))) < 1e-6,
      `best=${b?.id} 一番大きい=${most?.id} n=${b ? nOf(b) : "—"} 収支=${risk?.profit.toFixed(1)}`);
  }
}
// A-31 (12-23 オーナー「期待値にはマックス回せる回数での期待値」「30神だと一番期待値のいいやつが表示」): 予算の時の回数は
// 道ごとに n 回の費用 (runCost) ≤ 予算 の一番大きい整数 (n + 1 回は予算を超える)、1 回も回せない道は外し、最も得 = その回数の収支が一番大きい道
{
  const D = 300; // 1 神 = 300 高貴 (この照らしの相場)
  for (const [label, rs] of [["外れ 0.5", routes], ["既定", evaluateRoutes(m, s, DEFAULT_PARAMS)]]) {
    for (const div of [30, 50, 100]) {
      const amount = { budget: div * D };
      const bad = [];
      for (const r of rs.filter((x) => x.ok)) {
        const n = runsOf(r, amount);
        const one = floorCost(r, 1);
        if (n == null) {
          if (!(one > amount.budget)) bad.push(`${r.id}: 予算不足なのに 1 回の費用 ${one}`);
          continue;
        }
        const risk = budgetRisk(r, amount);
        if (!(floorCost(r, n) <= amount.budget + 1e-9) || !(floorCost(r, n + 1) > amount.budget) || risk?.attempts !== n || !(risk.cost <= amount.budget + 1e-9))
          bad.push(`${r.id}: n=${n} 費用=${floorCost(r, n).toFixed(1)} 次=${floorCost(r, n + 1).toFixed(1)} risk.n=${risk?.attempts}`);
      }
      const cand = rs.filter((x) => x.ok && Number.isFinite(x.ev) && runsOf(x, amount) != null);
      const most = cand.reduce((a, r) => (a == null || floorProfit(r, runsOf(r, amount)) > floorProfit(a, runsOf(a, amount)) ? r : a), null);
      const b = bestByRun(rs, amount);
      check(`A-31 予算 ${div} 神 (${label}): 道ごとの回数 = n 回の費用 ≤ 予算 の一番大きい回数、最も得 = その回数の収支が一番大きい道`, bad.length === 0 && !!b && b.id === most?.id,
        `${bad.join(" / ")} best=${b?.id} 一番大きい=${most?.id}`);
    }
  }
}
{
  const r = byId.buy23;
  const c = expectedCounts(r, 40);
  // 買った 23% を 40 個賭ける: 結晶 40、当たり 25% (12-27: 残ればレベル ±1 が半々) → 10、
  // 外れ 25% (レベル −1) → 10 (400 × 0.5 = 200 > 原石 4 なので原石で 20 にして売る)。原石 = 10 + 10 (12-22 に外れを足した)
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
  const cheap = Object.fromEntries(evaluateRoutes(m, { level21: 500, quality23: 400, finished: 3 }, P5).map((r) => [r.id, r]));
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
  const g = Object.fromEntries(evaluateRoutes({ ...m, uncut20: 300 }, s, P5).map((r) => [r.id, r]));
  const e = expectedSales(g.buy23);
  check("G 売らない外れの売値 = 200 (「—」にしない)、売る数は 0", e.other.qty === 0 && e.other.price === 200, JSON.stringify(e.other));
}
{
  // 23% にも原石を使う (オーナー指示「23% ジェムは 20 ジェム使う、今までのも含めて全部」): 自作の 23% 行に原石 1
  const r = byId.craftPlain;
  const q23 = r.outcomes.find((o) => o.sale === "quality23");
  check("自作の 23% 行は原石を 1 使う", !!q23 && q23.uncut === 1, `uncut=${q23?.uncut}`);
}
// A-32 既定は外れを捨てる (オーナー 12-23「ハズレは捨てる前提で計算してくれまず」): どの道も外れを売らず、外れに原石を使わない。収支の「その他」の売値は 0
{
  check("A-32 既定の外れの値打ち = 0 (捨てる)", DEFAULT_PARAMS.leftoverFraction === 0, `leftoverFraction=${DEFAULT_PARAMS.leftoverFraction}`);
  const d = Object.fromEntries(evaluateRoutes(m, s, DEFAULT_PARAMS).map((r) => [r.id, r]));
  for (const x of Object.values(d).filter((y) => y.ok)) {
    const sold = x.outcomes.filter((o) => (o.made ?? o.sale) === "other" && o.gross > 0);
    const e = expectedSales(x);
    check(`A-32 既定で外れを売らない (${x.id})`, sold.length === 0 && e.other.qty === 0 && (e.other.price === 0 || e.other.price === null), `売る外れ ${sold.length} / その他 ${JSON.stringify(e.other)}`);
  }
  const c = expectedCounts(d.buy23, 40);
  check("A-32 既定の 23% を買う道 40 回: 原石は完成品の 10 だけ (外れ 10 に使わない)", c.finished === 10 && c.uncut20 === 10 && c.other === 10, JSON.stringify(c));
  // 12-27: 消した「自作して完成品を売る」の照らしは craftMix に替えた。1000 回: 23% 100 → 完成品 25・外れ 25 (捨てる)、21 の 125 は売る (12-28 の 10%)
  const c2 = expectedCounts(d.craftMix, 1000);
  check("A-32 既定の craftMix 1000 回: 原石は完成品 25 と 21 の 125 だけ (外れ 25 に使わない)", c2.finished === 25 && c2.level21 === 125 && c2.uncut20 === 150, JSON.stringify(c2));
  // オーナーの例 (ヘラルドオブアイス・品質 23% を買って結晶・15 回、神で: 買値 2・結晶 13.9 カオス (1 神 = 55 カオス)・原石 3.33・完成品 17)
  const own = evaluateRoutes({ ...m, crystal: 13.9 / 55, uncut20: 3.33 }, { level21: 5, quality23: 2, finished: 17 }, DEFAULT_PARAMS).find((r) => r.id === "buy23");
  const hand = 15 * (0.25 * (17 - 3.33) - 2 - 13.9 / 55); // 当たり 25% (12-27 に 12.5% にして戻した)
  check("A-32 オーナーの例 15 回 = 手計算 (外れは捨てる)", Math.abs(own.ev * 15 - hand) < 1e-9, `答え ${(own.ev * 15).toFixed(3)} 神 / 手 ${hand.toFixed(3)} 神`);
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
  check("仕入れ値を渡さなければ今まで通り売値で買う (ジェムコラプトの賭けの画面)", legacy.buy23.upfront === s.quality23 + m.crystal && legacy.buyFinished.upfront === s.finished, `buy23=${legacy.buy23.upfront} buyFinished=${legacy.buyFinished.upfront}`);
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
    `export { loadAppBudget, saveAppBudget } from ${src("views/gem-corrupt/run-amount.ts")};`,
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
    const ui = floorProfit(b, 20);
    const q = v.quickBest(gem);
    check(`A-36 quickBest = Web の最も得 (20 回の収支の期待値、${JSON.stringify(c.sale)})`, !!q && q.route === b.id && q.attempts === 20 && Math.abs(q.expected - ui) < 1e-9, `best=${b.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.expected.toFixed(3)} 名前=${v.routeLabel(b.id)}`);
    const most = Math.max(...g.routes.value.filter((r) => r.ok).map((r) => floorProfit(r, 20)));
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
    const ui = floorProfit(wb, 10);
    check("A-33 quickBest も覚えた上書きを使う", !!q && q.route === wb.id && Math.abs(q.expected - ui) < 1e-9, `best=${wb.id} ${ui.toFixed(3)} / quickBest=${q?.route} ${q?.expected.toFixed(3)}`);
    v.saveSetup(gem.en, { attempts: 5, mode: "count" });
    const g2 = v.useGemCorrupt({ sale: v.useGemSaleManual });
    g2.select(gem);
    check("A-33 選び直すと上書きが戻る (画面の saveSetup でも消えない)", g2.materials.value.uncut20 === 14, JSON.stringify(g2.materialOverrides.value));
    g2.setMaterialOverride("uncut20", null);
    check("A-33 null で相場に戻す", g2.materials.value.uncut20 === 12 && v.loadSetup(gem.en)?.materials === undefined, JSON.stringify(v.loadSetup(gem.en)));
  }
  // A-36 予算は打った数と単位のまま覚え、読む時に今のレートで高貴に (12-23 オーナー「予算は入力と単位さってできるようにかな」)
  {
    v.writeManualSale(gem.en, { level21: 80, quality23: 60, finished: 300 });
    v.saveSetup(gem.en, { attempts: 10, mode: "budget", budget: 999, budgetTyped: { v: 1.5, c: "divine" } });
    const st = v.loadSetup(gem.en);
    const q = v.quickBest(gem);
    check("A-36 予算の打った数と単位を覚え、今のレートで高貴に (1.5 神 = 450 高貴、前の高貴の値 999 より先)", st?.budgetTyped?.v === 1.5 && st?.budgetTyped?.c === "divine" && v.setupBudget(st) === 450 && q?.budget === 450,
      `${JSON.stringify(st?.budgetTyped)} → ${v.setupBudget(st)} / quickBest ${q?.budget}`);
    v.saveSetup(gem.en, { attempts: 10, mode: "budget", budget: 600, budgetTyped: { v: 0, c: "chaos" } });
    check("A-36 予算の 0 は覚えず前の高貴の値", v.loadSetup(gem.en)?.budgetTyped === undefined && v.setupBudget(v.loadSetup(gem.en)) === 600, JSON.stringify(v.loadSetup(gem.en)));
    v.saveSetup(gem.en, { attempts: 10, mode: "count" });
    // 12-23 オーナー「前のやつ覚えておくよーにな」: アプリの予算も打った数と単位を覚える (全ジェムで 1 つ)。空・0 は覚えず前の値のまま
    const app0 = v.loadAppBudget();
    const appSaved = v.saveAppBudget({ v: 35, c: "divine" });
    const appZero = v.saveAppBudget({ v: 0, c: "chaos" });
    const app1 = v.loadAppBudget();
    check("A-31 アプリの予算は打った数と単位を覚える (一度も打っていなければ無し、0 は覚えない)", app0 === null && appSaved && !appZero && app1?.v === 35 && app1?.c === "divine", JSON.stringify({ app0, app1 }));
    // 12-23 オーナー「デフォは予算だろうな」: 覚えの無いジェムで素材の単価を打つと、予算 100 神で比べる設定で作る
    const fresh = v.GEMS.find((x) => x.en !== gem.en && !x.spirit && !x.buyOnly && !v.loadSetup(x.en));
    v.saveMaterialOverrides(fresh.en, { uncut20: 9 });
    const fs0 = v.loadSetup(fresh.en);
    check("A-36 覚えの無いジェムの既定は予算 100 神で比べる (素材の単価を打った時に作る設定)", fs0?.mode === "budget" && fs0?.budgetTyped?.v === 100 && fs0?.budgetTyped?.c === "divine" && v.setupBudget(fs0) === 30000,
      JSON.stringify(fs0));
    // 12-23 デザイン部長: 前に別のジェムで打った予算 (いちばん新しい budgetTyped) があれば、覚えの無いジェムの既定はそれ (lastBudgetTyped)
    await new Promise((r) => setTimeout(r, 5)); // 上の 100 神の設定と同じミリ秒の時刻 (at) になると、どちらが新しいか決まらず揺れた (12-23 出し 1.0.42)
    v.saveSetup(gem.en, { attempts: 10, mode: "budget", budgetTyped: { v: 35, c: "divine" } });
    const fresh2 = v.GEMS.find((x) => x.en !== gem.en && x.en !== fresh.en && !x.spirit && !x.buyOnly && !v.loadSetup(x.en));
    v.saveMaterialOverrides(fresh2.en, { uncut20: 9 });
    const fs2 = v.loadSetup(fresh2.en);
    check("A-36 覚えの無いジェムの予算の既定は、いちばん新しく打った予算 (35 神)", v.lastBudgetTyped()?.v === 35 && fs2?.mode === "budget" && fs2?.budgetTyped?.v === 35 && fs2?.budgetTyped?.c === "divine", JSON.stringify(fs2));
    v.saveSetup(gem.en, { attempts: 10, mode: "count" });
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

// ---------------------------------------------------------------------------
// A-31 答えの n 回の収支は売る物の数を切り捨てた整数で数える (オーナー 12-23「3.8個できたら17神くらいプラスよねって話ね」
// 「なら切り捨てで小数点。そしたら最低限の期待値出るやん」)。費用 (本体・素材・結晶) は n 回分の期待値のまま、原石は売る数だけ
// ---------------------------------------------------------------------------
{
  const { runProfit, runCost, floorSales, finishedFloor, runsForOneFinished, outcomeCounts, runMaterialCounts } = await bundle("src/views/gem-corrupt/model.ts", "model31.mjs");
  const mm = { ...m, crystal: 13.9 / 55, uncut20: 3.33 };
  const own = evaluateRoutes(mm, { level21: 5, quality23: 2, finished: 17 }, DEFAULT_PARAMS).find((r) => r.id === "buy23");
  const hand = 3 * (17 - 3.33) - 15 * (2 + 13.9 / 55); // 15 × 25% = 3.75 → 3 個
  check("A-31 オーナーの例 15 回: 完成品 3 個 (切り捨て)・n 回の収支 = 手計算", finishedFloor(own, 15) === 3 && floorSales(own, 15).finished.qty === 3 && Math.abs(runProfit(own, 15) - hand) < 1e-9,
    `収支 ${runProfit(own, 15).toFixed(4)} / 手 ${hand.toFixed(4)} 神 (切り捨てない期待値 ${(15 * own.ev).toFixed(4)})`);
  const ownRisk = budgetRisk(own, 15 * own.expectedCost);
  const ownCost = 15 * (2 + 13.9 / 55) + 3 * 3.33; // 原石は完成品 3 個 (切り捨て) の分だけ
  check("A-31 n 回の費用も原石は切り捨てた数 (15 回 = 43.78 神、3.75 個で数えない)", !!ownRisk && Math.abs(ownRisk.cost - ownCost) < 1e-9 && Math.abs(ownRisk.profit - hand) < 1e-9,
    `費用 ${ownRisk?.cost.toFixed(4)} / 手 ${ownCost.toFixed(4)} 神 (前の n × 1 回の費用 ${(15 * own.expectedCost).toFixed(4)})`);
  check("A-31 1 回は完成品 0 個で費用だけ (1 個になるのは 4 回から)", finishedFloor(own, 1) === 0 && Math.abs(runProfit(own, 1) + (2 + 13.9 / 55)) < 1e-9 && runsForOneFinished(own) === 4 && finishedFloor(own, 3) === 0 && finishedFloor(own, 4) === 1,
    `1 回 ${runProfit(own, 1).toFixed(4)} / 1 個になる回数 ${runsForOneFinished(own)}`);
  for (const x of routes.filter((y) => y.ok)) {
    // 結果ごとの整数の回数 (12-23「個数に小数点入らないって話やなデフォルトで」): 和は n・売る行は 回数 × 率 の切り捨て・内訳の行の和 = 答え・費用
    for (const n of [1, 7, 15, 100]) {
      const k = outcomeCounts(x, n);
      const sumK = k.reduce((a, b) => a + b, 0);
      const slotOk = ["level21", "quality23", "finished"].every((sl) => {
        const p = x.outcomes.reduce((t, o) => t + (o.sale === sl ? o.p : 0), 0);
        return floorSales(x, n)[sl].qty === Math.floor(n * p + 1e-9);
      });
      const prof = x.outcomes.reduce((t, o, i) => t + k[i] * o.profit, 0);
      const cost = x.outcomes.reduce((t, o, i) => t + k[i] * (o.gross - o.profit), 0);
      const mc = runMaterialCounts(x, n);
      check(`A-31 整数の回数 (${x.id}、${n} 回): 和 = n・売る数 = 切り捨て・内訳の和 = 答え・費用・結晶と原石が整数`,
        k.every((c) => Number.isInteger(c) && c >= 0) && sumK === n && slotOk && Math.abs(prof - runProfit(x, n)) < 1e-9 && Math.abs(cost - runCost(x, n)) < 1e-9 && Number.isInteger(mc.crystals) && Number.isInteger(mc.uncut20),
        `回数 ${k.join("/")} 和 ${sumK} 結晶 ${mc.crystals} 原石 ${mc.uncut20}`);
    }
    check(`A-31 切り捨ては期待値より大きくならない (${x.id}、15 回)`, runProfit(x, 15) <= 15 * x.ev + 1e-9, `${runProfit(x, 15).toFixed(3)} ≤ ${(15 * x.ev).toFixed(3)}`);
    const risk = budgetRisk(x, 15 * x.expectedCost);
    check(`A-31 budgetRisk の profit = runProfit (${x.id})`, !!risk && Math.abs(risk.profit - runProfit(x, 15)) < 1e-9, `${risk?.profit} / ${runProfit(x, 15)}`);
  }
  const b = bestByRun(routes, { attempts: 15 });
  const most = routes.filter((y) => y.ok).reduce((a, r) => (a == null || runProfit(r, 15) > runProfit(a, 15) ? r : a), null);
  check("A-31 最も得は切り捨てた n 回の収支が一番大きい道", b?.id === most?.id, `best=${b?.id} 一番大きい=${most?.id}`);
}

// ---------------------------------------------------------------------------
// A-35 Web の収支 = 答え (12-23): 何も触らない時も、収支で売値・買値を直した時も (直すと ② のジェムの値段に入る)。
// 売れた数・原石の既定は答えと同じ切り捨てた数 (A-31)
// ---------------------------------------------------------------------------
try {
  const { writeFileSync } = await import("node:fs");
  const mem = new Map();
  globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const src = (f) => JSON.stringify(join(process.cwd(), "src", f).replace(/\\/g, "/"));
  const entry = join(dir, "a35.ts");
  writeFileSync(entry, [
    `export { marketStore } from ${src("state/market-store.ts")};`,
    `export { useVaalWeb } from ${src("web/vaal/use-vaal-web.ts")};`,
    `export { GEMS } from ${src("views/gem-corrupt/gem-list.ts")};`,
  ].join("\n"));
  const w = await bundle(entry, "a35.mjs");
  const D = 300, C = D / 55; // 1 神 = 300 高貴 = 55 カオス
  w.marketStore.league.value = { Value: "Check35", DivinePrice: D, ChaosDivinePrice: 55 };
  const it = (ApiId, CurrentPrice) => ({ ApiId, Text: ApiId, CurrentPrice, ItemId: 1 });
  w.marketStore.items.value = [it("uncut-skill-gem-16", 2.5), it("uncut-skill-gem-20", 3.33 * D), it("gcp", 1.2), it("perfect-jewellers-orb", 40), it("vaal", 2), it("crystallised-corruption", 13.9 * C)];
  const gem = w.GEMS.find((x) => !x.spirit && !x.buyOnly && x.kind === "skill");
  const v = w.useVaalWeb();
  v.openGem(gem);
  v.g.typedSale.value = { level21: { v: 5, c: "divine" }, quality23: { v: 2, c: "divine" }, finished: { v: 17, c: "divine" } };
  v.compareMode.value = "attempts"; // Web の既定は予算 100 神 (12-23) なので、15 回の照らしは回数で計算に替える
  v.attempts.value = 15;
  v.chooseRoute("buy23");
  const tick = () => new Promise((r) => setTimeout(r, 0));
  await tick();
  const ans = () => v.chosen.value.run.profit; // 答えの大きな数字
  const hand = (F, B) => 3 * (F - 3.33) - 15 * (B + 13.9 / 55); // 神。完成品 3 個 (15 × 25% の切り捨て)・外れは捨てる
  const same = (msg) => check(`A-35 ${msg}: 収支 = 答え`, Math.abs(v.exact.totals.value.profit - ans()) < 1e-6, `収支 ${(v.exact.totals.value.profit / D).toFixed(4)} 神 / 答え ${(ans() / D).toFixed(4)} 神`);
  check("A-35 品質 23% を買う道 15 回 (完成品 17 神) の答え = 手計算", v.ledger.ledgerRouteId.value === "buy23" && v.chosen.value.r.id === "buy23" && Math.abs(ans() / D - hand(17, 2)) < 1e-6, `答え ${(ans() / D).toFixed(4)} / 手 ${hand(17, 2).toFixed(4)} 神`);
  same("何も触らない");
  check("A-35 他の結果の n 回の費用 = 収支の費用合計 (原石は切り捨てた数)", Math.abs(v.chosen.value.run.cost - v.exact.totals.value.cost) < 1e-6,
    `費用 ${(v.chosen.value.run.cost / D).toFixed(4)} 神 / 収支の費用合計 ${(v.exact.totals.value.cost / D).toFixed(4)} 神`);
  const fin = v.exact.sales.value.find((s) => s.slot === "finished");
  const unc = v.exact.rows.value.find((r) => r.key === "uncut20");
  check("A-35 収支の既定の数 = 切り捨て (完成品 3・原石 3)", fin?.qty === 3 && Math.abs((unc?.qty ?? 0) - 3) < 1e-9, `完成品 ${fin?.qty} 原石 ${unc?.qty}`);
  v.setSale("eachFinished", 17.654 * D, { v: 17.654, c: "divine" });
  await tick();
  const t = v.g.typedSale.value.finished;
  check("A-35 収支の完成品の売値を直すと ② の値段に打った数と単位で入る", !!t && t.v === 17.654 && t.c === "divine" && v.ledger.ledger.value.eachFinished == null, JSON.stringify(t));
  check("A-35 直した後の答え = 手計算 (17.654 神)", Math.abs(ans() / D - hand(17.654, 2)) < 1e-6, `答え ${(ans() / D).toFixed(4)} / 手 ${hand(17.654, 2).toFixed(4)} 神`);
  same("完成品の売値を直した");
  v.setMaterial("buyQuality23", 2.5 * D, { v: 2.5, c: "divine" });
  await tick();
  check("A-35 収支の買うジェムの単価を直すと ② の品質 23% に入る", Math.abs(v.g.calcSale.value.quality23 - 2.5 * D) < 1e-9 && v.ledger.ledger.value.unit.buyQuality23 == null, `${v.g.calcSale.value.quality23}`);
  same("買値を直した");
  v.setSale("eachOther", 0.5 * D);
  await tick();
  check("A-35 「その他」は収支の中の上書き (② に置き場が無い)", v.ledger.ledger.value.eachOther === 0.5 * D && v.g.calcSale.value.finished === 17.654 * D, `eachOther=${v.ledger.ledger.value.eachOther}`);
} catch (e) {
  check("A-35 Web の収支の上書き (読み込み)", false, String(e).slice(0, 300));
}

// A-31b (12-25 オーナー「両方作る」): 品質 23% を買って結晶の境目 = buy23 の道の 1 回の期待の収支 + 23% の値段。当たりの率は前提から (字で書かない)
{
  const { buy23Line } = await bundle("src/views/gem-corrupt/buy23-line.ts", "buy23.mjs");
  const m3 = { baseGem: 1, gcp: 2, perfectJeweller: 10, vaal: 1, uncut20: 0.5, crystal: 0.5 };
  // 当たり = 残る 50% × レベル ±1 の半々 = 25% (12-27 に 12.5% にして戻した)
  const a = buy23Line(m3, { level21: 9, quality23: 5, finished: 35 }, DEFAULT_PARAMS);
  check("A-31b 境目 = 0.25 × (完成品 − 原石) − 結晶 (既定の前提)・62% は安い", Math.abs(a.line - (0.25 * 34.5 - 0.5)) < 1e-9 && a.kind === "cheap", `境目 ${a.line}・${a.kind}`);
  const b = buy23Line(m3, { level21: 9, quality23: 5, finished: 26 }, DEFAULT_PARAMS);
  check("A-31b 85% はほぼ境目・100% より上は高い", b.kind === "near" && buy23Line(m3, { level21: 9, quality23: 24, finished: 35 }, DEFAULT_PARAMS).kind === "high", `${b.kind}`);
  const c = buy23Line(m3, { level21: 9, quality23: 5, finished: 35 }, { ...DEFAULT_PARAMS, crystalDestroy: 0.3 });
  check("A-31b 前提で動く (破壊 30% → 当たり 0.7 × 1/2 = 35%)", Math.abs(c.line - (0.35 * 34.5 - 0.5)) < 1e-9, `境目 ${c.line}`);
  const none = [buy23Line(m3, { level21: 9, quality23: null, finished: 35 }, DEFAULT_PARAMS), buy23Line(m3, { level21: 9, quality23: 5, finished: null }, DEFAULT_PARAMS, 5, { finished: true }), buy23Line({ ...m3, crystal: null }, { level21: 9, quality23: 5, finished: 35 }, DEFAULT_PARAMS)];
  check("A-31b 23% / 完成品が空・出品なし・結晶の相場なしは出さない", none.every((x) => x === null), JSON.stringify(none));
}

// A-37 (12-25 オーナー「アプリ版もUIウェブ版に統一して」): アプリの天秤は Web と同じ部品・同じ計算の入口。違いは売値の出どころ (取引所から自動) だけ
{
  const { readFileSync, existsSync } = await import("node:fs");
  const src = (p) => readFileSync(p, "utf8");
  const scales = src("src/views/VaalScales.vue"), page = src("src/web/vaal/VaalAppPage.vue"), web = src("src/web/vaal/use-vaal-web.ts"), sale = src("src/views/gem-corrupt/use-gem-sale-app.ts");
  check("A-37 アプリの天秤は VaalAppPage (Web の部品) だけを出す・前の画面は無い", /import VaalAppPage from "\.\.\/web\/vaal\/VaalAppPage\.vue"/.test(scales) && !/GemCorrupt\.vue/.test(scales) && !existsSync("src/views/GemCorrupt.vue"), "VaalScales.vue");
  check("A-37 アプリも Web と同じ useVaalWeb → useGemCorrupt の入口 (ペアのレート exchange を渡さない)", /useVaalWeb\(\{ sale: useGemSaleApp,/.test(page) && !/exchange/.test(page) && /useGemCorrupt\(\{ sale: opts\.sale \?\? useGemSaleManual, record: opts\.record \}\)/.test(web), "VaalAppPage.vue・use-vaal-web.ts");
  check("A-37 アプリの売値の手直しは覚えない (Web の置き場 manualSale へ書かない)", !/writeManualSale|MANUAL_SALE_KEY/.test(sale), "use-gem-sale-app.ts");
}

// A-35 上が変わったら収支の数を既定へ (12-23) は隣の台本 (500 行の決まり、G-26d)。同じ bundle と check で回す
await (await import("./check-gem-math-reset.mjs")).run({ bundle, check, dir });
// A-36 お気に入りの札 = 押して開いた計算のタブ (12-23) も隣の台本。軽い件数・種固定 (全部は node scripts/check-gem-fav.mjs all)。上で走らせた子を待つ。名前と字は check-gem-fav の run と同じ
{ const rs = await Promise.all(favKids), bad = rs.find((r) => r.code !== 0 || !r.out.trim()); if (bad) check("A-36 お気に入りの札 = 計算のタブ (読み込み)", false, (bad.err || bad.out || `exit ${bad.code}`).slice(0, 300));
  else { const xs = rs.map((r) => JSON.parse(r.out.trim().split("\n").pop())), ok = xs.reduce((a, x) => a + x.ok, 0), fng = xs.flatMap((x) => x.ng), sec = ((Date.now() - favT0) / 1000).toFixed(1), say =fng.slice(0, 3).map((x) => `#${x.i} ${x.c.kind}/${x.c.setup}/${x.c.route}/${x.c.sockets}: ${x.d.join(" / ")}`).join("\n    ") + (fng.length > 3 ? `\n    ほか ${fng.length - 3} 件 (全 ${FAV_N} 件)` : "");
    check(`A-36 お気に入りの札 = 押して開いた計算のタブ (道・名前・収支・回数・予算・字・売るソケット 5 / 2、開いても覚えが替わらない。${FAV_N} 件・種固定・${sec} 秒)`, fng.length === 0 && ok === FAV_N, fng.length === 0 && ok === FAV_N ? `${ok}/${FAV_N} 件同じ (全部は node scripts/check-gem-fav.mjs all)` : fng.length === 0 ? `回った数 ${ok}/${FAV_N} (子が件を回さずに返した)` : `ずれ ${fng.length} 件 (同じ ${ok}/${FAV_N})\n    ${say}`); } }

console.log(ng === 0 ? "\n全部 OK" : `\nNG ${ng} 件`);
process.exit(ng === 0 ? 0 : 1);
