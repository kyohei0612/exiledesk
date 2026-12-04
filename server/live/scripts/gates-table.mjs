// gates-table.mjs — 受け口の表 → 紙の節 (段 3、12-04 決まりの機械管理。オーナー 12-03「機械的に管理しようルールを全て」)。
//   表 = server/live/src/gates.ts (LIMITS・ROUTES) と server/web/limits.js (WEB_LIMITS)。紙 = docs/spec/system.md の「受け口の表」の節 (印の間)。
//   G1 紙の節が表から作った物と違う → 止める (表を直したら --write で作り直す。紙を手で直さない)
//   G2 コードの道 (index.ts・daily/routes.ts の "/…" と .match(/^…$/)) が表に無い・表の道がコードに無い → 止める
//   G3 コードで鍵 (keyOk) を見る道と、表の access (key・sim) が違う → 止める (Y-93)
//   G4 表の数の行がどこからも使われていない → 止める (使わない数を表に残さない)
// 使い方: node server/live/scripts/gates-table.mjs [--root <dir>] [--write] [--check]
//   何も付けなければ数えと差だけ。--write = 紙の節を作り直す。--check = G1〜G4 (止める行は「[受け口]」、あれば exit 1)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const ROOT = argv.includes("--root") ? path.resolve(argv[argv.indexOf("--root") + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SPEC = "docs/spec/system.md";
const BEGIN = "<!-- 受け口の表から作る (server/live/scripts/gates-table.mjs --write)。手で直さない -->";
const END = "<!-- ここまで 受け口の表 -->";
const LIVE = "server/live/src";
const ROUTE_FILES = [`${LIVE}/index.ts`, `${LIVE}/daily/routes.ts`];

const read = (rel) => readFileSync(path.join(ROOT, rel), "utf8");

/** gates.ts は TS なので typescript で JS にしてから読む (import の無いデータだけのファイル) */
async function loadGates() {
  const ts = createRequire(path.join(ROOT, "package.json"))("typescript");
  const js = ts.transpileModule(read(`${LIVE}/gates.ts`), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
}

const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString("en-US") : String(n));
/** 値を人の読む形に (ms・秒・バイトは大きい単位も添える) */
function show({ v, unit }) {
  if (unit === "ms") return v % 3600e3 === 0 ? `${v / 3600e3} 時間` : v % 60e3 === 0 ? `${v / 60e3} 分` : `${v / 1000} 秒`;
  if (unit === "秒") return v % 86400 === 0 ? `${v / 86400} 日` : v % 3600 === 0 ? `${v / 3600} 時間` : `${v} 秒`;
  if (unit === "バイト") return v >= 1e9 ? `${v / 1e9} GB` : v % 1024 === 0 ? `${v / 1024} KB` : `${fmt(v)} バイト`;
  if (unit === "字" && v % 1024 === 0 && v >= 1024 * 64) return `${v / 1024} K 字`;
  return `${fmt(v)} ${unit}`;
}
const cell = (s) => String(s).replace(/\|/g, "\\|");
const ACCESS = { key: "鍵 (ヘッダー)", open: "誰でも", sim: "試しの Worker + 鍵 (ほかは 404)" };

export function render({ LIMITS, ROUTES }, WEB_LIMITS) {
  const out = [BEGIN, "", "#### 数の決まり (live の Worker = `server/live/src/gates.ts` の LIMITS、web の Worker = `server/web/limits.js` の WEB_LIMITS)", "", "| 中身 | 値 | 決まり | 表の名前 |", "|---|---|---|---|"];
  const rows = [...Object.entries(LIMITS).map(([k, r]) => [k, r, "live"]), ...Object.entries(WEB_LIMITS).map(([k, r]) => [k, r, "web"])];
  rows.sort((a, b) => a[1].rule.localeCompare(b[1].rule, "en", { numeric: true }));
  for (const [k, r, w] of rows) out.push(`| ${cell(r.what)} | ${show(r)} | ${r.rule} | ${w} ${k} |`);
  out.push("", "#### 道 (live の Worker = `server/live/src/gates.ts` の ROUTES。鍵の口 = Y-93、誰でも書ける口 = Y-94)", "", "| 道 | 方法 | 鍵 | 誰でも書ける | 数・大きさ | 中身 | 持ち主 |", "|---|---|---|---|---|---|---|");
  for (const [p, r] of Object.entries(ROUTES)) {
    const lim = Array.isArray(r.limit) ? r.limit.map((n) => `${LIMITS[n].what.replace(/^[^:]+: /, "")} ${show(LIMITS[n])}`).join("・") : r.limit;
    out.push(`| \`${p}\` | ${r.method} | ${ACCESS[r.access]} | ${r.write ? "○" : ""} | ${cell(lim)} | ${cell(r.what)} | ${r.owner} |`);
  }
  out.push("", "web の Worker の書ける口: `/r/new` (数は上の Y-32・Y-35・Y-35b)・`/s/new` (code の長さだけ)。", "", END);
  return out.join("\n");
}

/** コードの道: 文字の道 (case "/x" ・ === "/x") と .match(/^…$/) の道。それぞれの次の 2 行に keyOk があれば鍵の道 */
export function codeRoutes(root = ROOT) {
  const found = [];
  for (const rel of ROUTE_FILES) {
    const lines = readFileSync(path.join(root, rel), "utf8").split(/\r?\n/);
    lines.forEach((ln, i) => {
      // 見るのはこの行と次の 2 行まで。途中に別の道の行があればそこで切る (隣の道の keyOk を拾わない)
      const win = [ln];
      for (const nx of lines.slice(i + 1, i + 3)) { if (/(?:case |=== )"\/|\.match\(\/\^/.test(nx)) break; win.push(nx); }
      const near = win.join("\n");
      const key = /keyOk\(/.test(near);
      const sim = /env\.SIM/.test(near);
      for (const m of ln.matchAll(/(?:case |=== )"(\/[^"]*)"/g)) found.push({ path: m[1], key, sim, rel, line: i + 1 });
      for (const m of ln.matchAll(/\.match\(\/(\^\\\/[^ ]*\$)\/\)/g)) found.push({ re: new RegExp(m[1]), key, sim, rel, line: i + 1 });
      if (/startsWith\("\/api\/poe2scout\/"\)/.test(ln)) found.push({ path: "/api/poe2scout/*", key: false, sim: false, rel, line: i + 1 });
    });
  }
  return found;
}

/** 表の道の見本 (<id> を当てはまる形に) */
const sampleOf = (p) => p.replace("/feedback/image/<id>", "/feedback/image/0123456789ab").replace("<id>", "abcd1234");

export function check(gates, WEB_LIMITS, root = ROOT) {
  const bad = [];
  // G1 紙の節
  const spec = readFileSync(path.join(root, SPEC), "utf8").replace(/\r\n/g, "\n");
  const a = spec.indexOf(BEGIN), b = spec.indexOf(END);
  if (a < 0 || b < 0) bad.push(`G1 紙 ${SPEC} に受け口の表の印が無い (--write で作る)`);
  else if (spec.slice(a, b + END.length) !== render(gates, WEB_LIMITS)) bad.push(`G1 紙 ${SPEC} の受け口の表が表と違う (表を直したら --write。紙を手で直さない)`);
  // G2・G3 道
  const routes = gates.ROUTES, inCode = new Set();
  for (const f of codeRoutes(root)) {
    const name = f.path ?? Object.keys(routes).find((p) => p.includes("<id>") && f.re.test(sampleOf(p)));
    if (!name || !routes[name]) { bad.push(`G2 ${f.rel}:${f.line} の道 ${f.path ?? f.re} が表 gates.ts の ROUTES に無い`); continue; }
    inCode.add(name);
    const want = f.sim ? "sim" : f.key ? "key" : null;
    const has = routes[name].access;
    // 1 つの道が何か所かに出る (前置きの分かれ道) 時は、鍵を見る所が 1 つでもあれば鍵の道
    if (want) { if (has !== want) bad.push(`G3 ${f.rel}:${f.line} の ${name} はコードで${want === "sim" ? "試しの Worker と" : ""}鍵を見るのに表は ${has}`); }
    else f.open = name;
  }
  for (const [p, r] of Object.entries(routes)) {
    if (!inCode.has(p)) { bad.push(`G2 表の道 ${p} がコード (${ROUTE_FILES.join("・")}) に無い`); continue; }
    if (r.access !== "open") {
      const any = codeRoutes(root).some((f) => (f.path === p || (f.re && p.includes("<id>") && f.re.test(sampleOf(p)))) && (f.key || f.sim));
      if (!any) bad.push(`G3 表の ${p} は ${r.access} なのにコードのその道の近くに keyOk が無い`);
    }
  }
  // G4 使われない数
  const src = [];
  const walk = (dir) => { for (const e of readdirSync(path.join(root, dir), { withFileTypes: true })) { const rel = `${dir}/${e.name}`; if (e.isDirectory()) { if (!/node_modules|\.wrangler/.test(e.name)) walk(rel); } else if (/\.(ts|js|mjs)$/.test(e.name) && !/gates\.ts$|limits\.js$/.test(e.name)) src.push(readFileSync(path.join(root, rel), "utf8")); } };
  walk("server/live/src"); walk("server/web");
  const all = src.join("\n");
  for (const k of Object.keys(gates.LIMITS)) if (!new RegExp(`LIMITS\\.${k}\\b`).test(all)) bad.push(`G4 LIMITS.${k} がどこからも使われていない`);
  for (const k of Object.keys(WEB_LIMITS)) if (!new RegExp(`(WEB_LIMITS|L)\\.${k}\\b`).test(all)) bad.push(`G4 WEB_LIMITS.${k} がどこからも使われていない`);
  return bad;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const gates = await loadGates();
  const { WEB_LIMITS } = await import(pathToFileURL(path.join(ROOT, "server/web/limits.js")).href);
  if (flag("--write")) {
    const p = path.join(ROOT, SPEC), raw = readFileSync(p, "utf8"), crlf = raw.includes("\r\n"), spec = raw.replace(/\r\n/g, "\n");
    const a = spec.indexOf(BEGIN), b = spec.indexOf(END);
    if (a < 0 || b < 0) { console.error(`[受け口] ${SPEC} に印 (${BEGIN} … ${END}) を先に置く`); process.exit(1); }
    const next = spec.slice(0, a) + render(gates, WEB_LIMITS) + spec.slice(b + END.length);
    if (next !== spec) { writeFileSync(p, crlf ? next.replace(/\n/g, "\r\n") : next); console.log(`書いた: ${SPEC} の受け口の表`); } else console.log("紙の受け口の表は今のまま");
  }
  const bad = check(gates, WEB_LIMITS);
  console.log(`受け口の表: 数 ${Object.keys(gates.LIMITS).length + Object.keys(WEB_LIMITS).length} 行・道 ${Object.keys(gates.ROUTES).length} 本 (鍵 ${Object.values(gates.ROUTES).filter((r) => r.access !== "open").length}・誰でも書ける ${Object.values(gates.ROUTES).filter((r) => r.write).length})・ずれ ${bad.length}`);
  for (const x of bad) console.log(`${flag("--check") ? "[受け口]" : "[知らせ 受け口]"} ${x}`);
  if (flag("--check") && bad.length) process.exit(1);
}
