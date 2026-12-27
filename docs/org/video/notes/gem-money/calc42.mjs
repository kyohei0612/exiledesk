// 50 神の種で 1 晩 20 回 (自作して、レベル +1 は売り、品質 23% は結晶・5 ソケット) を続けた時の種の動き
// 1 回の損益は天秤の道の結果ごとの損益 (OutcomeLine.profit = budgetRisk と同じ引き方)。売れるまでの日数・売れ残りは入れない
// node <この台本>
import { mkdtempSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = "C:/Users/kyohei/ExileDesk";
const require_ = createRequire(root + "/package.json");
let esb;
try { esb = require_.resolve("esbuild"); } catch {
  const store = root + "/node_modules/.pnpm";
  const d = readdirSync(store).find((x) => x.startsWith("esbuild@"));
  esb = require_.resolve("esbuild", { paths: [join(store, d, "node_modules")] });
}
const { build } = await import(pathToFileURL(esb).href);
const dir = mkdtempSync(join(tmpdir(), "seed-"));
const out = join(dir, "m.mjs");
await build({ entryPoints: [root + "/src/views/gem-corrupt/model.ts"], outfile: out, bundle: true, format: "esm", platform: "neutral", logLevel: "error", define: { "import.meta.env.DEV": "false", "import.meta.env": "{}" } });
const M0 = await import(pathToFileURL(out).href);
const M = M0; const P = M0.DEFAULT_PARAMS;
const m = { baseGem: 0.046, gcp: 0.0099, perfectJeweller: 0.408, vaal: 0.014, crystal: 0.407, uncut20: 3.33 };
const s0 = { level21: 9, quality23: 3, finished: 22 };
const routes = (s) => M.evaluateRoutes(m, s, P, undefined, 5);
console.log("道 (1 回の期待):", routes(s0).filter((x) => x.ok).map((x) => `${x.id} ${x.ev.toFixed(3)}`).join(" / "));
const r0 = routes(s0).find((x) => x.id === "craftMix");
for (const B of [42, 50]) {
  const n = M.runsOf(r0, { budget: B });
  const b = M.budgetRisk(r0, { budget: B });
  const r = M.atRun(r0, n);
  const mc = M.runMaterialCounts(r0, n);
  const up = M.runUpfront(r0, n);
  console.log(`\n予算 ${B}: ${n} 回・費用 ${b.cost.toFixed(2)}・収支(切り捨て) ${b.profit.toFixed(2)}・赤字 ${(b.pLoss*100).toFixed(1)}%・中央 ${b.median.toFixed(2)}・先に買う ${up.toFixed(2)}・残す ${(B-up).toFixed(2)}`);
  console.log("内訳", M.outcomeCounts(r, n).map((k, i) => r.outcomes[i].label + " " + k).join(" / "));
  console.log("期待の個数", r.outcomes.map((o) => o.label + " " + (o.p * n).toFixed(2)).join(" / "));
  console.log(`素材: 本体 ${n}=${(n*0.046).toFixed(2)} / プリズム ${4*n}=${(4*n*0.0099).toFixed(2)} / 宝飾 ${n}=${(n*0.408).toFixed(2)} / ヴァール ${n}=${(n*0.014).toFixed(2)} / 結晶 ${mc.crystals}=${(mc.crystals*0.407).toFixed(2)} / 原石20 ${mc.uncut20}=${(mc.uncut20*3.33).toFixed(2)}`);
}
const nb = M.budgetRisk(r0, { attempts: 20 });
console.log(`\n20 回: 費用 ${nb.cost.toFixed(2)}・赤字 ${(nb.pLoss*100).toFixed(1)}%・1 回の期待 ${r0.ev.toFixed(3)}`);
const zero = (f) => { let lo = 0, hi = 50; for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; f(mid) > 0 ? (hi = mid) : (lo = mid); } return hi; };
console.log("craftMix がプラスになるレベル 21:", zero((x) => routes({ ...s0, level21: x }).find((y) => y.id === "craftMix").ev).toFixed(2));
// 1 個あたり (仕上げの原石を引いた後)
const h = M.crystalHitLevel(P), q = P.quality23Share;
console.log(`+1 売る ${(9-3.33).toFixed(2)} / +1 に結晶 (当たり ${(0.5*q*100).toFixed(0)}%) ${(0.5*q*(22-3.33)-0.407).toFixed(2)} / 23% 売る ${(3-3.33).toFixed(2)} / 23% に結晶 (${h}) ${(h*(22-3.33)-0.407).toFixed(2)}`);
console.log("+1 に結晶の方が得になる完成品の売値:", ((9-3.33+0.407)/(0.5*q)+3.33).toFixed(2));
// 種の試し
const SEED = 50, PN = 20, TR = 20000;
for (const l21 of [9, 8, 7, 6]) {
  const rr = routes({ ...s0, level21: l21 }).find((x) => x.id === "craftMix");
  const r = M.atRun(rr, PN); const lines = r.outcomes.filter((o) => o.p > 0);
  const tot = lines.reduce((a, o) => a + o.p, 0); const cum = []; let acc = 0; for (const o of lines) cum.push((acc += o.p / tot));
  let seed = 0x2f6b7a31;
  const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = () => { const u = rand(); let i = 0; while (i < cum.length - 1 && u > cum[i]) i++; return lines[i].profit; };
  let b10 = 0, b30 = 0, u40 = 0, ln = 0, nn = 0;
  for (let t = 0; t < TR; t++) { let bank = SEED, hit = false;
    for (let d = 1; d <= 30; d++) { let n = 0; for (let k = 0; k < PN; k++) { n += pick(); if (bank + n < 40) hit = true; }
      bank += n; nn++; if (n < -1e-6) ln++; if (d === 10 && bank < SEED) b10++; }
    if (bank < SEED) b30++; if (hit) u40++; }
  console.log(`L21=${l21}: 期待 ${rr.ev.toFixed(3)}・10 晩後 50 割れ ${(b10/TR*100).toFixed(1)}%・30 晩後 ${(b30/TR*100).toFixed(1)}%・途中 40 割れ ${(u40/TR*100).toFixed(1)}%・赤字の夜 ${(ln/nn*100).toFixed(1)}%`);
}
