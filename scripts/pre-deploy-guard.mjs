#!/usr/bin/env node
/**
 * pre-deploy-guard.mjs — 出す前の見張りの入口 1 本 (shared-ui U-88。12-04 デザイン部長、オーナー「たてて」= ブラック 263 の案)。
 * ○/× は台本が数字で決める (AI が絵や数を見て通す道は作らない)。回すのは build:web の後・deploy の前 (作り直さない。R-06 版上げの手順の deploy:web の中の 1 段)。
 *   node scripts/pre-deploy-guard.mjs                 … ① 前後の比べ (scripts/pre-deploy-table.mjs。行ごとに読むファイルが前の出しから変わった時だけ = pre-deploy-scope.mjs、--force-compare で全部) ② dist-web を 1462 で立てて a 入口の確かめ (毎回。開く・JS 0・点くスイッチ = RELEASED)
 *                                                        b 見た目の見張り U-87 (前の出しから画面のファイルが変わった時だけ = visual-guard-scope.mjs、4 本の窓で並べて = visual-guard-split.mjs)。× で止める
 *   ⓪ main 全体 (check-all) は、前の結果が赤 0・12 時間以内・その HEAD から版上げのファイルしか変わっていない時は回さず使う (12-11 ④ A)
 *   --force-visual   … ②b を変わりに関わらず回す (手で回す口)
 *   --force-check-all … ⓪ を前の結果に関わらず回す
 *   node scripts/pre-deploy-guard.mjs --check         … commit ごと (フック commit-more.cjs、G-65): 見た目の見張りの表の印 (visual-guard --check)・許しの px を変えていないか (変えるのは G-48 の印の下)・比べの表の入口が揃っているかだけ (Chrome なし、数秒)
 *   node scripts/pre-deploy-guard.mjs --compare-only [id …] … ① だけ (行を足した時に控えを作る)
 *   node scripts/pre-deploy-guard.mjs --visual-only   … ② だけ
 *   --dist <置き場>  … ② で見る本番の作りの置き場 (既定 dist-web。vite.web.config の WEB_OUT と同じ。出しの最中の dist-web を触らずに試す時)
 * 止める物: 見た目の見張りの × ・比べの strict の行の違い・入口が落ちた。知らせだけ: strict でない行の違い。
 * 区切りごとに progress/pre-deploy-guard-run.log へ 1 行、最後に「済み: 止め n・知らせ m」。止めが 1 つでもあれば終わりの番号 1
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";
import { markWhy } from "./_marks.mjs";
import { COMPARES, RELEASE_MARKS } from "./pre-deploy-table.mjs";
import { prevRelease, screenScope } from "./visual-guard-scope.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const LOG = resolve(ROOT, "progress/pre-deploy-guard-run.log");
const t0 = Date.now();
const log = (s) => { const line = `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19)} ${s} (${Math.round((Date.now() - t0) / 1000)} 秒)`; mkdirSync(dirname(LOG), { recursive: true }); appendFileSync(LOG, `${line}\n`); console.log(line); };
const stops = [], notes = [];
// release.md の印の置き場 (表 RELEASE_MARKS)。無い行は知らせるだけ (置くのは各持ち主、ブラック 263 の表 1)
const marksMissing = () => RELEASE_MARKS.filter((m) => !m.files.some((f) => {
  const p = resolve(ROOT, f);
  return existsSync(p) && new RegExp(`${m.row.replace("-", "\\-")}(?![\\w-])`).test(readFileSync(p, "utf8"));
}));
const marksNote = () => { const miss = marksMissing(); return miss.length ? `release の印 ${RELEASE_MARKS.length - miss.length} / ${RELEASE_MARKS.length} 行 (無い: ${miss.map((m) => `${m.row} ${m.owner}`).join("・")})` : null; };
/**
 * 入口の確かめ (②a、毎回): 本番の作りの / を窓なし Chrome で 1 回開き、開くか・JS のエラー 0・<html> の点くスイッチ (data-flag-*) = RELEASED を数字で見る。
 * 出す直前に 1460 を立てて人が見ていた中身 (R-09) と同じ。外の口 (exiledesk-live・/boot.json) は見張りの見本と同じく手元で返す (本番のサーバーに触らない)
 */
async function entryCheck(origin) {
  const { openChrome, sleep } = await import("./sim-watch/cdp.mjs");
  const src = readFileSync(resolve(ROOT, "src/web/release-flags.ts"), "utf8");
  const want = new Set([...(/const RELEASED[^=]*=\s*new Set<Flag>\(\[([\s\S]*?)\]\)/.exec(src)?.[1] ?? "").replace(/\/\/.*$/gm, "").matchAll(/"(\w+)"/g)].map((m) => m[1].toLowerCase()));
  const boot = readFileSync(resolve(ROOT, "scripts/visual-guard-samples/boot.json"), "utf8");
  const c = await openChrome(9380);
  try {
    c.on("Fetch.requestPaused", (p) => {
      const b = /\/boot\.json(\?|$)/.test(p.request.url) ? boot : null;
      return c.send("Fetch.fulfillRequest", { requestId: p.requestId, responseCode: b ? 200 : 404, responseHeaders: [{ name: "content-type", value: "application/json" }, { name: "access-control-allow-origin", value: "*" }], body: Buffer.from(b ?? "", "utf8").toString("base64") });
    });
    await c.send("Fetch.enable", { patterns: [{ urlPattern: "*exiledesk-live.*" }, { urlPattern: "*/boot.json*" }] });
    await c.size(1920, 1080, false);
    await c.go(`${origin}/?rec=1`);
    const up = await c.until(`document.readyState === "complete" && !/読み込み中/.test(document.body.innerText) && document.querySelectorAll("button").length > 0`, 60000);
    await sleep(2000);
    const lit = new Set(await c.ev(`[...document.documentElement.attributes].map((a) => a.name).filter((n) => n.startsWith("data-flag-")).map((n) => n.slice(10))`).catch(() => []) ?? []);
    const extra = [...lit].filter((f) => !want.has(f)), miss = [...want].filter((f) => !lit.has(f));
    const errs = c.errors.slice();
    const line = `開く ${up ? "○" : "×"}・JS のエラー ${errs.length}${errs.length ? ` (${errs[0].slice(0, 100)})` : ""}・点くスイッチ ${lit.size} / RELEASED ${want.size}${extra.length ? ` 余計 ${extra.join(",")}` : ""}${miss.length ? ` 足りない ${miss.join(",")}` : ""}`;
    const stop = !up ? `画面が開かない (${line})` : errs.length ? `JS のエラー ${errs.length} (${errs[0].slice(0, 120)})` : extra.length || miss.length ? `点くスイッチが RELEASED と違う (${line})` : null;
    return { line, stop };
  } finally { c.close(); }
}
const node =(file, extra = []) => spawnSync(process.execPath, [resolve(ROOT, file), ...extra], { cwd: ROOT, encoding: "utf8", windowsHide: true });

// --- --check: 表と入口が揃っているか (commit ごと) ---
if (args.includes("--check")) {
  const v = node("scripts/visual-guard.mjs", ["--check"]);
  if (v.status !== 0) stops.push(`見た目の見張りの表: ${(v.stdout + v.stderr).trim().split("\n").pop()}`);
  // 許しの px (表の tol) を変える・決まりを消すのは G-48 の印の下 (オーナーの OK の後にブラックが置く ~/.claude/exiledesk-hooks-ok)。比べ元は HEAD
  const TBL = "src/web/visual-scene-table.ts";
  const tolOf = (t) => Object.fromEntries([...String(t || "").matchAll(/^\s{2}(\w+): \{ type: \d+,.*\btol: ([\d.]+) \}/gm)].map((m) => [m[1], Number(m[2])]));
  let head = "";
  try { head = execFileSync("git", ["-C", ROOT, "show", `HEAD:${TBL}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], windowsHide: true }); } catch { /* 表がまだ無い */ }
  const was = tolOf(head), now = tolOf(readFileSync(resolve(ROOT, TBL), "utf8"));
  const moved = Object.keys(was).filter((k) => now[k] !== was[k]).map((k) => `${k} ${was[k]} → ${now[k] ?? "消した"}`);
  if (moved.length && markWhy("hooks")) stops.push(`見た目の見張りの許しを変えた・決まりを消した (${moved.join("・")})。G-48 の印 (オーナーの OK の後にブラックが引用を入れて置く、G-38b) が要る: ${markWhy("hooks")}`);
  const ids = new Set();
  for (const c of COMPARES) {
    if (ids.has(c.id)) stops.push(`比べの表: id が重なっている ${c.id}`);
    ids.add(c.id);
    const f = resolve(ROOT, c.entry);
    if (!existsSync(f)) stops.push(`比べの表: ${c.id} の入口が無い (${c.entry})`);
    else if (!/export\s+(async\s+)?function\s+run\b|export\s+const\s+run\b/.test(readFileSync(f, "utf8"))) stops.push(`比べの表: ${c.id} の入口に run が無い (${c.entry})`);
  }
  // release の印の表の行 = release.md の種類が 印 の行みな (〔口〕 = 紙だけの行は入れない)。紙と表がずれたら止める
  const { paperRows } = await import("./rule-map.mjs");
  const markRows = paperRows(ROOT, "release", ["R"]).rows.filter((r) => r.kind === "印").map((r) => r.id);
  const inTable = new Set(RELEASE_MARKS.map((m) => m.row));
  const noRow = markRows.filter((id) => !inTable.has(id)), extraRow = [...inTable].filter((id) => !markRows.includes(id));
  if (noRow.length || extraRow.length) stops.push(`release の印の表 (pre-deploy-table.mjs の RELEASE_MARKS) が release.md の 印 の行と違う${noRow.length ? ` (表に無い: ${noRow.join("・")})` : ""}${extraRow.length ? ` (紙で 印 でない・無い: ${extraRow.join("・")})` : ""}`);
  const mk = marksNote();
  if (mk) console.log(`[出す前の見張り] 知らせ: ${mk}`);
  for (const s of stops) console.error(`[出す前の見張り] 止めました: ${s}`);
  if (!stops.length) console.log(`[出す前の見張り] 済み: 見た目の表の印・比べの表 ${COMPARES.length} 行とも揃っている`);
  process.exit(stops.length ? 1 : 0);
}

const only = (flag) => args.includes(flag);
const doCompare = !only("--visual-only");
const doVisual = !only("--compare-only");
const distAt = args.indexOf("--dist");
const DIST_ARG = distAt >= 0 ? args[distAt + 1] : null;
const pick = args.filter((a, i) => !a.startsWith("--") && (distAt < 0 || i !== distAt + 1));

// --- ⓪ main 全体の見張り (12-10 監査の直し B1、G-65 ④): HEAD を丸ごと回し (scripts/check-all.mjs = 地図・表・G-40・spec-tidy・poe2db・golden・型・vitest 全部)、
//     赤が 1 本でもあれば出しを止める。--compare-only・--visual-only (手で一部を回す口) の時は回さない ---
//     前の結果が使える時は回さない (12-11 テストの片付け ④ A、オーナー 12-11「あてて」= 最終チェック長は通った見張りを回し直さない):
//     check-all-last.json (本体と作業場の data-cache の新しい方) が (a) 赤 0・--quick / --only でない・既知の赤は今日も札が効く
//     (b) その HEAD が今の HEAD の祖先で、間の差が版上げのファイルだけ (RELEASE_ONLY。package.json は version の行だけ) (c) 12 時間以内
const RELEASE_ONLY = /^(src\/data\/changelog(-notes(-en)?|-popup)?\.json|src\/web\/release-flags\.ts|docs\/pending-release\.md|src-tauri\/(Cargo\.toml|tauri\.conf\.json)|package\.json)$/;
function reuseCheckAll() {
  const git = (a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
  const common = dirname(resolve(git(["rev-parse", "--path-format=absolute", "--git-common-dir"]).trim()));
  const lasts = [resolve(common, "data-cache/check-all-last.json"), resolve(ROOT, "data-cache/check-all-last.json")].filter(existsSync).map((f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } }).filter(Boolean).sort((a, b) => (a.at < b.at ? 1 : -1));
  const last = lasts[0];
  if (!last) return { no: "前の結果が無い" };
  if (last.red?.length || last.quick || last.only) return { no: `前の結果が使えない形 (赤 ${last.red?.length ?? "?"}${last.quick ? "・quick" : ""}${last.only ? "・only" : ""})` };
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  let tags = []; try { tags = JSON.parse(readFileSync(resolve(ROOT, "docs/org/audit/known-red.json"), "utf8")); } catch { /* 札なし */ }
  const lapsed = (last.results || []).filter((r) => !r.ok && !(last.notices || []).includes(r.name) && !tags.some((t) => t.name === r.name && today <= t.until)).map((r) => r.name);
  if (lapsed.length) return { no: `既知の赤の札が今日は効かない (${lapsed.join("・")})` };
  const ageH = (Date.now() - Date.parse(`${last.at.replace(" ", "T")}:00+09:00`)) / 3600e3;
  if (!(ageH <= 12)) return { no: `前の結果が 12 時間より古い (${last.at})` };
  const head = git(["rev-parse", "HEAD"]).trim();
  if (last.head !== head) {
    try { git(["merge-base", "--is-ancestor", last.head, head]); } catch { return { no: `前の結果の HEAD ${last.head.slice(0, 9)} が今の HEAD の祖先でない` }; }
    const files = git(["diff", "--name-only", last.head, head]).split(/\r?\n/).filter(Boolean);
    const other = files.filter((f) => !RELEASE_ONLY.test(f));
    if (other.length) return { no: `前の結果の HEAD ${last.head.slice(0, 9)} から版上げの外のファイルが変わった (${other.slice(0, 3).join("・")}${other.length > 3 ? " …" : ""})` };
    if (files.includes("package.json")) {
      const lines = git(["diff", "-U0", last.head, head, "--", "package.json"]).split(/\r?\n/).filter((l) => /^[+-](?![+-])/.test(l));
      if (lines.some((l) => !/^[+-]\s*"version":/.test(l))) return { no: "package.json の version の外の行が変わった" };
    }
  }
  return { yes: `reused check-all from ${last.head.slice(0, 9)} = 前の結果を使った (HEAD ${last.head.slice(0, 9)}・${last.at}・赤 0${last.known?.length ? `・既知の赤 ${last.known.length}` : ""}。間は版上げのファイルだけ)` };
}
const reuse = doCompare && doVisual && !args.includes("--force-check-all") ? reuseCheckAll() : { no: "--force-check-all か一部だけ回す口" };
if (reuse.yes) log(`main 全体の見張り (check-all) ○: ${reuse.yes}`);
else if (doCompare && doVisual && existsSync(resolve(ROOT, "scripts/check-all.mjs"))) {
  log(`main 全体の見張り (check-all) 始め (前の結果を使わない訳: ${reuse.no})`);
  const r = spawnSync(process.execPath, [resolve(ROOT, "scripts/check-all.mjs")], { cwd: ROOT, encoding: "utf8", windowsHide: true, timeout: 50 * 60e3, maxBuffer: 1 << 26 });
  const last = `${r.stdout || ""}`.split(/\r?\n/).filter(Boolean).pop() || "";
  if (r.status !== 0) stops.push(`main 全体の見張り (check-all、B1) が赤か回らなかった (終わりの値 ${r.status}): ${last.slice(0, 200)}。中身は progress/check-all-run.log`);
  log(`main 全体の見張り (check-all) ${r.status === 0 ? "○" : "×"}: ${last.slice(0, 160)}`);
}

// --- ① 前後の比べ ---
if (doCompare) {
  // 作業場で回しても本体の置き場 (git の共通の .git の上の data-cache) を見る (R-06d と同じ)
  const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" }).trim();
  const CACHE = join(dirname(resolve(common)), "data-cache", "pre-deploy-guard");
  const version = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8")).version;
  const vnum = (v) => v.split(".").reduce((n, x) => n * 10000 + Number(x), 0);
  // 読み込みの時に location・history を読む画面の部品がある (daily-cost → シミュの木 → web/track・web/page.ts)。daily-roll.mjs と同じ、無い時だけ住所の無い形を置く
  globalThis.location ??= { hostname: "", href: "", search: "", hash: "", pathname: "/" };
  globalThis.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
  // 行ごとに、前の出しからその行の読むファイルが変わった時だけ回す (scripts/pre-deploy-scope.mjs。id を書いた時・--force-compare は回す)
  const { compareScope } = await import("./pre-deploy-scope.mjs");
  const forceCmp = pick.length > 0 || args.includes("--force-compare");
  for (const c of COMPARES.filter((x) => !pick.length || pick.includes(x.id))) {
    const scope = forceCmp ? { run: true, why: "手で回す" } : await compareScope(c, { cacheDir: join(CACHE, c.id, "versions") });
    if (!scope.run) { log(`比べ ${c.id}: ${scope.why}`); continue; }
    let now;
    try { now = (await bundleEntry(resolve(ROOT, c.entry))).run(); } catch (e) { stops.push(`${c.id} が落ちた: ${String(e?.message ?? e).slice(0, 160)}`); log(`比べ ${c.id} 落ちた`); continue; }
    if (!now || typeof now !== "object") { stops.push(`${c.id} の結果が鍵 → 値の形でない`); continue; }
    const dir = join(CACHE, c.id, "versions");
    mkdirSync(dir, { recursive: true });
    const prevV = readdirSync(dir).map((f) => f.replace(/\.json$/, "")).filter((v) => v !== version && vnum(v) < vnum(version)).sort((a, b) => vnum(b) - vnum(a))[0];
    writeFileSync(join(dir, `${version}.json`), JSON.stringify(now));
    if (!prevV) { log(`比べ ${c.id}: 前の版の控えが無い (今の版 ${version} の控えを書いた、${Object.keys(now).length} 鍵)`); continue; }
    const prev = JSON.parse(readFileSync(join(dir, `${prevV}.json`), "utf8"));
    const keys = new Set([...Object.keys(prev), ...Object.keys(now)]);
    const diff = [...keys].filter((k) => JSON.stringify(prev[k]) !== JSON.stringify(now[k]));
    const msg = `比べ ${c.id} (${c.owner}): ${prevV} → ${version} で違い ${diff.length} / ${keys.size} 鍵${diff.length ? ` (${diff.slice(0, 5).join("・")}${diff.length > 5 ? " …" : ""})` : ""}`;
    log(msg);
    if (diff.length) (c.strict ? stops : notes).push(msg);
  }
}

// --- ② 見た目の見張り (本番の作り dist-web を 1462 で立てて回す) ---
if (doVisual) {
  const DIST = resolve(ROOT, DIST_ARG ?? "dist-web");
  if (!existsSync(join(DIST, "index.html"))) stops.push("dist-web/index.html が無い (build:web の後に回す)");
  else {
    const PORT = 1462;
    const srv = spawn("pnpm -s exec vite preview --config vite.web.config.ts --port " + PORT + " --strictPort", { cwd: ROOT, shell: true, stdio: "ignore", windowsHide: true, env: { ...process.env, WEB_OUT: DIST } });
    const kill = () => { try { execFileSync("taskkill", ["/PID", String(srv.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true }); } catch { try { srv.kill("SIGKILL"); } catch { /* もう無い */ } } };
    process.on("exit", kill);
    let up = false;
    for (let i = 0; i < 120 && !up; i++) { try { up = (await fetch(`http://localhost:${PORT}/`)).ok; } catch { await new Promise((r) => setTimeout(r, 500)); } }
    if (!up) stops.push(`本番の作りの見せ口 ${PORT} が立たない`);
    else {
      // ②a 入口の確かめ (毎回。出す直前の 1460 の手の確かめ = 開く・JS 0・点くスイッチ = RELEASED を台本で、R-09 の言い直しはブラックへ)
      const ent = await entryCheck(`http://localhost:${PORT}`);
      if (ent.stop) stops.push(`入口の確かめ: ${ent.stop}`);
      log(`入口の確かめ: ${ent.line}`);
      // ②b 見た目の見張りは前の出しから画面のファイルが変わった時だけ (scripts/visual-guard-scope.mjs が決める。12-05 オーナー「ア」)
      const scope = args.includes("--force-visual") ? { run: true, prev: prevRelease(), why: "手で回す (--force-visual)" } : await screenScope();
      log(`見た目の見張り: ${scope.why}`);
      if (scope.run) {
        // 前の版 = 今の版でない一番新しい release の commit。watch を持つ重い場面は、そこから変わった時だけ回る。場面は 4 本の窓に分けて同時に回す (visual-guard-split.mjs)
        const prevRel = scope.prev;
        log(`見た目の見張り: 本番の作り http://localhost:${PORT}/ で並べて回す (前の版の release の commit ${prevRel?.slice(0, 9) ?? "無し = 全部の場面"})`);
        const r = spawnSync(process.execPath, [resolve(ROOT, "scripts/visual-guard-split.mjs"), `http://localhost:${PORT}`, "--prod", ...(prevRel ? ["--since", prevRel] : [])], { cwd: ROOT, encoding: "utf8", windowsHide: true });
        const last = (r.stdout ?? "").trim().split("\n").pop() ?? "";
        if (r.status !== 0) stops.push(`見た目の見張り: ${last} (progress/visual-guard-run.log)`);
        else log(`見た目の見張り: ${last}`);
      }
    }
    kill();
  }
}

{ const mk = marksNote(); if (mk) { notes.push(mk); log(mk); } }
for (const n of notes) console.log(`[出す前の見張り] 知らせ: ${n}`);
for (const s of stops) console.error(`[出す前の見張り] 止めました: ${s}`);
// 出しの門の通った印 (12-10 B7、scripts/deploy-gate.mjs): 全部 (⓪ main 全体・① 比べ・② 入口と見た目) を手で絞らずに回して止め 0 の時だけ。server/web の deploy の頭の門が見る
if (!stops.length && doCompare && doVisual && !pick.length && !DIST_ARG) {
  const g = spawnSync(process.execPath, [resolve(ROOT, "scripts/deploy-gate.mjs"), "--stamp"], { cwd: ROOT, encoding: "utf8", windowsHide: true });
  log(g.status === 0 ? "出しの門の通った印を書いた (B7)" : `出しの門の通った印を書けなかった: ${String(g.stderr || "").slice(0, 120)}`);
}
log(`済み: 止め ${stops.length}・知らせ ${notes.length}`);
process.exit(stops.length ? 1 : 0);
