/**
 * check-gem-fav.mjs — お気に入りの札 (quickBest) = 札を押して開いた計算のタブ (useVaalWeb.openGem → chosen) の照らし (A-36、12-23)
 *
 * check-gem-math.mjs の続き (500 行の決まり G-26d で分けた)。check-gem-math からは run を呼び、軽い件数 (種固定) だけ回す。
 * 1 件 = localStorage を作る → バンドルを ?c=i で読み直す (ページの読み直しと同じ、モジュールの状態は新しい)
 *   → quickBest(gem) と openGem(gem) 後の chosen の 道・名前・収支・回数・予算・札の字 を比べる。
 *   400 ms の保存は偽の時計で流し、開いただけで覚え (setup) が書き換わらない事も見る。
 *
 * 単独で全部回す:  node scripts/check-gem-fav.mjs all [repo]   (3000 件、250 件ずつ子の node で回す。数を書けばその件数)
 *   repo を書くとその木の src を読む (直す前のコードを scratchpad に書き出して赤になるのを見る時)。依存はこの repo の node_modules。
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

export const LIGHT = 100; // check-gem-math で回す件数 (足した分が 30 秒ほど)
const ALL = 3000;
const HOME = resolve(dirname(fileURLToPath(import.meta.url)), ".."); // 依存 (node_modules) を読む repo

// ---- 乱数 (種固定、件ごとに種を作り直す) ----
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];

const D = 300, CH = 55; // 1 神 = 300 高貴、1 神 = 55 カオス
const it = (ApiId, CurrentPrice, Text = ApiId) => ({ ApiId, Text, CurrentPrice, ItemId: 1 });
const ITEMS = [
  it("uncut-skill-gem-16", 2.5), it("uncut-skill-gem-20", 3.33 * D), it("uncut-spirit-gem-17", 30), it("uncut-spirit-gem-20", 1.2 * D),
  it("gcp", 1.2), it("perfect-jewellers-orb", 40), it("vaal", 2), it("crystallised-corruption", 13.9 * D / CH), it("thaumaturgic-flux-20", 0.8 * D, "Thaumaturgic Flux (Level 20)"),
];
const DIMS = {
  kind: ["skill", "spirit", "meta", "buyOnly", "buyOnlyNoBase"],
  setup: ["none", "count20", "count37", "count299", "budgetDiv30", "budgetChaos5000", "budgetOld9000ex", "budgetNoBudget", "budgetTiny", "countWithBudget"],
  // craft・buy21 は 12-27 に消した道 = 古い覚え。開くと道は読まれず「最も得に合わせる」へ戻る (下の「消した道」の照らし)
  route: ["none", "craft", "craftPlain", "craftMix", "buy21", "buy23", "buyFinished"],
  params: ["default", "diff"],
  mats: ["none", "vaal50", "baseGem"],
  last: ["none", "other7div", "other400chaos"],
  disp: ["fair", "chaos", "exalted", "divine"],
  sale: ["craftGood", "buyGood", "allLose", "chaosTyped", "oldEx", "zeroOne"],
  book: ["none", "stale30", "stale7", "routeOnly"],
  srcSwap: ["none", "uncutForBuy"],
  sockets: [5, 5, 2], // 売るソケット (A-31s)。最後に置く = 前の軸の当たりは変わらない
};
const SALES = {
  craftGood: { typed: { level21: { v: 5, c: "divine" }, quality23: { v: 2, c: "divine" }, finished: { v: 17, c: "divine" } } },
  buyGood: { typed: { level21: { v: 1, c: "divine" }, quality23: { v: 0.8, c: "divine" }, finished: { v: 40, c: "divine" } } },
  allLose: { typed: { level21: { v: 0.2, c: "divine" }, quality23: { v: 0.1, c: "divine" }, finished: { v: 0.5, c: "divine" } } },
  chaosTyped: { typed: { level21: { v: 120, c: "chaos" }, quality23: { v: 40, c: "chaos" }, finished: { v: 700, c: "chaos" } } },
  oldEx: { plain: { level21: 1500, quality23: 600, finished: 5200 } },
  zeroOne: { typed: { level21: { v: 5, c: "divine" }, quality23: { v: 0.37, c: "divine" }, finished: { v: 17, c: "divine" } } },
};
const SETUPS = {
  none: null,
  count20: { attempts: 20, mode: "count" },
  count37: { attempts: 37, mode: "count" },
  count299: { attempts: 299, mode: "count" },
  budgetDiv30: { attempts: 10, mode: "budget", budget: 30 * D, budgetTyped: { v: 30, c: "divine" } },
  budgetChaos5000: { attempts: 15, mode: "budget", budget: 5000 * D / CH, budgetTyped: { v: 5000, c: "chaos" } },
  budgetOld9000ex: { attempts: 10, mode: "budget", budget: 9000 },
  budgetNoBudget: { attempts: 10, mode: "budget" },
  budgetTiny: { attempts: 10, mode: "budget", budget: 3, budgetTyped: { v: 3, c: "exalted" } },
  countWithBudget: { attempts: 25, mode: "count", budget: 30 * D, budgetTyped: { v: 30, c: "divine" } },
};

function caseOf(i) {
  seed = (i * 2654435761 + 977) & 0x7fffffff;
  for (let k = 0; k < 3; k++) rnd();
  return Object.fromEntries(Object.entries(DIMS).map(([k, xs]) => [k, pick(xs)]));
}

function makeStore(c, K) {
  const mem = new Map();
  const gem = c.kind.startsWith("buyOnly") ? K.buyOnly : K[c.kind];
  const now = Date.now();
  const s = SALES[c.sale];
  const toEx = (t) => t.v * (t.c === "divine" ? D : D / CH);
  const ms = s.typed
    ? { level21: toEx(s.typed.level21), quality23: toEx(s.typed.quality23), finished: toEx(s.typed.finished), typed: s.typed, at: now - 1000, league: "Check" }
    : { ...s.plain, at: now - 1000, league: "Check" };
  for (const k of ["level21", "quality23", "finished"]) ms[k] = Math.round(ms[k] * 100) / 100;
  // 売値の行はソケットごと (5 = 英名、2 = 英名#2)。選んでいない方には大きく違う値を置き、混ざったら札か計算がずれるようにする
  const decoy = { level21: 77 * D, quality23: 66 * D, finished: 99 * D, at: now - 500, league: "Check" };
  const two = c.sockets === 2;
  mem.set("exiledesk.gem.manualSale", JSON.stringify({ [gem.en]: two ? decoy : ms, [`${gem.en}#2`]: two ? ms : decoy }));
  if (two) mem.set("exiledesk.gem.sockets", JSON.stringify({ [gem.en]: 2 }));
  const base = { at: now - 5000 };
  const st = SETUPS[c.setup];
  let row = st ? { ...st, ...base } : null;
  const plain = (mode) => row ?? (mode === "count" ? { attempts: 10, mode: "count", ...base } : { attempts: 10, mode: "budget", budgetTyped: { v: 100, c: "divine" }, ...base });
  if (c.route !== "none") row = { ...plain("count"), route: c.route };
  if (c.params === "diff") row = { ...plain("count"), params: { crystalDestroy: 0.4, leftoverFraction: 0.1 } };
  if (c.mats === "vaal50") row = { ...plain("budget"), materials: { vaal: 50 } };
  if (c.mats === "baseGem") row = { ...plain("budget"), materials: { baseGem: 200 } };
  const setups = {};
  if (row) setups[gem.en] = row;
  if (c.last === "other7div") setups[K.other.en] = { attempts: 10, mode: "budget", budgetTyped: { v: 7, c: "divine" }, at: now };
  if (c.last === "other400chaos") setups[K.other.en] = { attempts: 10, mode: "budget", budgetTyped: { v: 400, c: "chaos" }, at: now };
  mem.set("exiledesk.gem.setup", JSON.stringify(setups));
  // 帳簿 (アプリと共通の置き場、回数と道が残る。開いた時に設定より勝ってはいけない)
  // stale30 = 帳簿に消した道 (buy21、12-27) が残っている古い覚え。帳簿の道は読まれず最も得へ戻る
  if (c.book === "stale30") mem.set("exiledesk.gem.ledger", JSON.stringify({ [gem.en]: { attempts: 30, route: "buy21" } }));
  if (c.book === "stale7") mem.set("exiledesk.gem.ledger", JSON.stringify({ [gem.en]: { attempts: 7 } }));
  if (c.book === "routeOnly") mem.set("exiledesk.gem.ledger", JSON.stringify({ [gem.en]: { route: "craftPlain" } }));
  mem.set("exiledesk.gem.ledger.v", "2");
  if (c.kind === "buyOnly") mem.set("exiledesk.gem.baseBuy", JSON.stringify({ [gem.en]: { exalted: 0.6 * D, at: now } }));
  if (c.srcSwap === "uncutForBuy" && c.kind.startsWith("buyOnly")) mem.set("exiledesk.gem.baseSource", JSON.stringify({ [gem.en]: "uncut" }));
  mem.set("exiledesk.displayCurrency.v2", c.disp);
  return { mem, gem };
}

/** repo の src を読む束を作る (bundle は check-gem-math の物、または単独の時の物) */
async function makeBundle(bundle, dir, repo) {
  const src = (f) => JSON.stringify(join(repo, "src", f).replace(/\\/g, "/"));
  const entry = join(dir, "fav.ts");
  writeFileSync(entry, [
    `export { marketStore } from ${src("state/market-store.ts")};`,
    `export { useVaalWeb } from ${src("web/vaal/use-vaal-web.ts")};`,
    `export { GEMS } from ${src("views/gem-corrupt/gem-list.ts")};`,
    `export { quickBest, routeLabel } from ${src("views/gem-corrupt/vaal-memory.ts")};`,
    `export { money } from ${src("views/gem-corrupt/ui.ts")};`,
    `export { fair, inUnit, unitFor } from ${src("web/vaal/one-unit.ts")};`,
  ].join("\n"));
  return bundle(entry, "fav.mjs");
}

/** from..to の件を回して、ずれの一覧と OK の数を返す */
async function runRange(url, repo, from, to) {
  const gemsJson = JSON.parse(readFileSync(join(repo, "src/i18n/gems-client.json"), "utf8"));
  const all = Array.isArray(gemsJson) ? gemsJson : gemsJson.gems;
  const K = {
    skill: all.find((g) => !g.spirit && !g.buyOnly && g.kind === "skill"),
    spirit: all.find((g) => g.spirit && !g.buyOnly),
    meta: all.find((g) => g.kind === "meta" && !g.buyOnly),
    buyOnly: all.find((g) => g.buyOnly && g.kind === "skill"),
  };
  K.other = all.find((g) => g !== K.skill && !g.buyOnly && !g.spirit && g.kind === "skill" && g.en !== K.meta.en);
  // 偽の時計 (400 ms の保存を手で流す)。済んだら元へ戻す
  const realST = globalThis.setTimeout, realCT = globalThis.clearTimeout;
  let timers = [];
  const tick = () => new Promise((r) => realST(r, 0));
  globalThis.setTimeout = (fn, ms, ...a) => { if ((ms ?? 0) > 0) { const t = { fn, a, dead: false }; timers.push(t); return t; } return realST(fn, 0, ...a); };
  globalThis.clearTimeout = (t) => { if (t && typeof t === "object" && "dead" in t) t.dead = true; else realCT(t); };
  const flush = async () => { for (let k = 0; k < 4; k++) { const ts = timers; timers = []; for (const t of ts) if (!t.dead) t.fn(...t.a); await tick(); } };
  const ng = [];
  let ok = 0;
  try {
    for (let i = from; i < to; i++) {
      const c = caseOf(i);
      const { mem, gem: gj } = makeStore(c, K);
      const before = mem.get("exiledesk.gem.setup");
      globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
      timers = [];
      const w = await import(url + "?c=" + i);
      w.marketStore.league.value = { Value: "Check", DivinePrice: D, ChaosDivinePrice: CH };
      w.marketStore.items.value = ITEMS;
      const gem = w.GEMS.find((x) => x.en === gj.en);
      const q = w.quickBest(gem);
      const v = w.useVaalWeb();
      v.openGem(gem);
      await tick(); await tick();
      const ch = v.chosen.value;
      const calc = !ch || !ch.r.ok ? null : { route: ch.r.id, label: ch.r.label, run: ch.run, short: ch.short, budget: v.compareMode.value === "budget" ? v.budgetExalted.value : null };
      const calcText = !calc ? "—" : calc.route === "buyFinished" ? (calc.short ? "short" : "0base") : !calc.run ? (calc.short ? "short" : "—") : w.fair(calc.run.profit, true); // RouteCards の big と同じ (その額だけで単位、12-27)
      // 札の字 = VaalFavs と同じ (予算不足・0 基準・その額だけで単位 = fair、12-27)
      const favText = !q ? "—" : q.short ? "short" : q.route === "buyFinished" ? "0base" : w.fair(q.expected, true);
      await flush();
      const after = mem.get("exiledesk.gem.setup");
      const d = [];
      if (v.g.sockets.value !== c.sockets || (q && q.sockets !== c.sockets)) d.push(`ソケット: 覚え=${c.sockets} 札=${q?.sockets} 計算=${v.g.sockets.value}`);
      // 両方が同じ間違った行を読んでも気づくように、計算の売値が選んだソケットの行かも見る
      const want = JSON.parse(mem.get("exiledesk.gem.manualSale"))[c.sockets === 2 ? `${gj.en}#2` : gj.en].finished;
      if (Math.abs((v.g.sale.value.finished ?? -1) - want) > 0.02) d.push(`売値: 計算=${v.g.sale.value.finished} 覚え=${want}`);
      if (q?.short || calc?.short) {
        if (!(q?.short && calc?.short && q.route === calc.route)) d.push(`有無: 札=${q ? (q.short ? "予算不足 " : "") + q.route : "null"} 計算=${calc ? (calc.short ? "予算不足 " : "") + calc.route : "null"}`);
      } else if (!q !== !calc || (calc && !calc.run && calc.route !== "buyFinished")) {
        if (!(q == null && calc == null)) d.push(`有無: 札=${q ? q.route : "null"} 計算=${calc ? calc.route : "null"}`);
      } else if (q && calc) {
        if (q.route !== calc.route) d.push(`道: 札=${q.route} 計算=${calc.route}`);
        if (calc.run && Math.abs(q.expected - calc.run.profit) > 1e-6) d.push(`収支: 札=${(q.expected / D).toFixed(4)} 計算=${(calc.run.profit / D).toFixed(4)} 神`);
        if (calc.run && q.attempts !== calc.run.attempts) d.push(`回数: 札=${q.attempts} 計算=${calc.run.attempts}`);
        if ((q.budget == null) !== (calc.budget == null) || (q.budget != null && Math.abs(q.budget - calc.budget) > 1e-6)) d.push(`予算: 札=${q.budget} 計算=${calc.budget}`);
        if (w.routeLabel(q.route) !== calc.label) d.push(`名前: 札=${w.routeLabel(q.route)} 計算=${calc.label}`);
        if (d.length === 0 && favText !== calcText) d.push(`字: 札=${favText} 計算=${calcText}`);
      }
      // 消した道 (craft・buy21、12-27) を覚えていた時: 道は読まれず「最も得に合わせる」= 最も得の道が選ばれ、消した道は出ない
      const retired = (x) => x === "craft" || x === "buy21";
      if (retired(c.route) || (c.book === "stale30" && c.route === "none")) { // 覚えに今ある道があればそれが勝つ (帳簿より設定)
        const bestId = v.views.value.find((x) => x.best)?.r.id;
        const ids = v.views.value.map((x) => x.r.id);
        if (ids.some(retired)) d.push(`消した道が出る: ${ids.join(",")}`);
        if (calc && bestId && calc.route !== bestId) d.push(`消した道: 最も得へ戻らない 計算=${calc.route} 最も得=${bestId}`);
        if (q && retired(q.route)) d.push(`消した道: 札=${q.route}`);
      }
      if (before !== after) {
        // 消した道の覚えは開くと読まれない (route だけ落ちるのはよい)
        const strip = (x) => x && JSON.stringify({ ...x, at: 0, ...(retired(x.route) ? { route: undefined } : {}) });
        const b = strip(JSON.parse(before ?? "{}")[gj.en] ?? null), a = strip(JSON.parse(after ?? "{}")[gj.en] ?? null);
        if (b !== a) d.push(`開くと覚えが替わる: ${b} → ${a}`);
      }
      if (d.length === 0) ok++;
      else ng.push({ i, c, d });
    }
  } finally {
    globalThis.setTimeout = realST;
    globalThis.clearTimeout = realCT;
  }
  return { ok, ng };
}

const say = (ng, n) => ng.slice(0, 3).map((x) => `#${x.i} ${x.c.kind}/${x.c.setup}/${x.c.route}/${x.c.sockets}: ${x.d.join(" / ")}`).join("\n    ") + (ng.length > 3 ? `\n    ほか ${ng.length - 3} 件 (全 ${n} 件)` : "");

/** check-gem-math から呼ぶ (軽い件数、種固定) */
export async function run({ bundle, check, dir, cases = LIGHT }) {
  const t0 = Date.now();
  try {
    const repo = process.cwd();
    await makeBundle(bundle, dir, repo);
    const { ok, ng } = await runRange(pathToFileURL(join(dir, "fav.mjs")).href, repo, 0, cases);
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    check(`A-36 お気に入りの札 = 押して開いた計算のタブ (道・名前・収支・回数・予算・字・売るソケット 5 / 2、開いても覚えが替わらない。${cases} 件・種固定・${sec} 秒)`, ng.length === 0, ng.length === 0 ? `${ok}/${cases} 件同じ (全部は node scripts/check-gem-fav.mjs all)` : `ずれ ${ng.length} 件\n    ${say(ng, cases)}`);
  } catch (e) {
    check("A-36 お気に入りの札 = 計算のタブ (読み込み)", false, String(e).slice(0, 300));
  }
}

// ---- 単独で回す ----
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const require_ = createRequire(join(HOME, "package.json"));
  const findEsbuild = () => { try { return require_.resolve("esbuild"); } catch { const store = join(HOME, "node_modules/.pnpm"); const d = readdirSync(store).find((x) => x.startsWith("esbuild@")); return require_.resolve("esbuild", { paths: [join(store, d, "node_modules")] }); } };
  const { build } = await import(pathToFileURL(findEsbuild()).href);
  const dir = mkdtempSync(join(tmpdir(), "gemfav-"));
  process.on("exit", () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* 消せなくても結果は変えない */ } }); // 自分の作業の場所だけ、終わり・落ちた時に消す (12-28)
  // 速さ (12-28): JSON (mods-bundle など 数 MB) を JS の値として束に埋めると、1 件ごとの読み直しで毎回 V8 が組み立て直して重い (1 件 230ms の大半)。
  // 文字のまま子の中で 1 回だけ読み、読み直しごとに JSON.parse で新しく作る = 1 件ごとに新しい物なのは前と同じ (src の JSON は default の読み込みだけ)
  const jsonText = new Map();
  globalThis.__gemFavJson = (p) => { if (!jsonText.has(p)) jsonText.set(p, readFileSync(p, "utf8")); return jsonText.get(p); };
  const jsonOnce = { name: "json-once", setup(b) { b.onLoad({ filter: /\.json$/ }, (x) => ({ contents: `export default JSON.parse(globalThis.__gemFavJson(${JSON.stringify(x.path)}));`, loader: "js" })); } };
  const bundle = async (entry, name) => { const out = join(dir, name); await build({ entryPoints: [entry], outfile: out, bundle: true, format: "esm", platform: "neutral", logLevel: "error", plugins: [jsonOnce], nodePaths: [join(HOME, "node_modules")], define: { "import.meta.env.DEV": "false", "import.meta.env": "{}" } }); return import(pathToFileURL(out).href); };
  if (a[0] === "--batch") { // 子: from to repo → 1 行の JSON
    const [, from, to, repo] = a;
    process.chdir(repo);
    await makeBundle(bundle, dir, repo);
    const r = await runRange(pathToFileURL(join(dir, "fav.mjs")).href, repo, Number(from), Number(to));
    process.stdout.write(JSON.stringify(r) + "\n");
    process.exit(0);
  }
  const n = a[0] === "all" || a[0] == null ? ALL : Number(a[0]);
  const repo = resolve(a[1] ?? HOME);
  const t0 = Date.now();
  let ok = 0;
  const ng = [];
  for (let f = 0; f < n; f += 250) { // 1 つの node で何千も読み直すと溢れるので 250 件ずつ
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--batch", String(f), String(Math.min(n, f + 250)), repo], { encoding: "utf8", maxBuffer: 1 << 28 });
    const line = (r.stdout || "").trim().split("\n").pop();
    if (r.status !== 0 || !line) { console.log(`[NG]   ${f}〜 の回しが落ちた\n    ${(r.stderr || "").slice(0, 400)}`); process.exit(1); }
    const x = JSON.parse(line);
    ok += x.ok; ng.push(...x.ng);
  }
  const by = {};
  for (const x of ng) for (const d of x.d) { const k = d.split(":")[0]; by[k] = (by[k] ?? 0) + 1; }
  console.log(`${ng.length === 0 ? "[OK]  " : "[NG]  "} A-36 お気に入りの札 = 計算のタブ ${ok}/${n} 件同じ (${((Date.now() - t0) / 1000).toFixed(1)} 秒、${repo})`);
  if (ng.length) console.log(`    ずれ ${ng.length} 件 ${JSON.stringify(by)}\n    ${say(ng, n)}`);
  process.exit(ng.length === 0 ? 0 : 1);
}
