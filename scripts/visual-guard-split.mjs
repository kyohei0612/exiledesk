#!/usr/bin/env node
/**
 * visual-guard-split.mjs — 見た目の見張り (shared-ui U-87) を 3〜4 本の窓なし Chrome に分けて同時に回し、結果を 1 つにまとめる
 * (12-05 オーナー「5 分以内に毎回出したいけど良い塩梅ないかな」→ ブラック 263 の案ア「回す時は 3〜4 本の Chrome で並べて」に「ア」)。
 * ○/× は今までどおり scripts/visual-guard.mjs が数字で決める (許しの px・型・場面は表 src/web/visual-scene-table.ts のまま)。ここは分けて束ねるだけ:
 *   ① 組 = 場面 × 幅。2 場面を比べる決まり (型 ① の barSame = A と B) の場面は同じ幅の同じ組に入れる (表から機械で出す。手で選ばない)
 *   ② 組の重さ = 前の回しで測った秒 (progress/visual-guard-times.json、無い組は下ごしらえの種類の目安)。重い順に一番軽い窓へ入れる (人も AI も選ばない)
 *   ③ 窓ごとに visual-guard.mjs --units <組> --port <窓ごと> --out <窓ごと> を同時に回し、決まり × 幅ごとに ○/× を束ねる (全部 ○ で ○)
 *   node scripts/visual-guard-split.mjs [http://localhost:1462] [--prod] [--since <ref>] [--jobs 4]
 * 終わりの行は visual-guard.mjs と同じ「済み: × n / 決まり m (JS エラー k)」。× か落ちた窓が 1 つでもあれば終わりの番号 1。
 * 形の控えの書き直し (--shape-write) は全部の場面が要るので並べない (visual-guard.mjs を 1 本で回す)。
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleEntry } from "./_bundle-ts.mjs";
import { atPrep } from "./visual-guard-measure.mjs";
import { maintSkip } from "./visual-guard-maint.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const LOG = resolve(ROOT, "progress/visual-guard-run.log");
const TIMES = resolve(ROOT, "progress/visual-guard-times.json");
const t0 = Date.now();
const log = (s) => { const line = `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 19)} [並べ] ${s} (${Math.round((Date.now() - t0) / 1000)} 秒)`; appendFileSync(LOG, `${line}\n`); console.log(line); };
if (args.includes("--shape-write")) { console.error("形の控えの書き直しは並べない (node scripts/visual-guard.mjs --shape-write)"); process.exit(1); }

const JOBS = Math.max(1, Number(opt("--jobs") ?? 4));
const { VG_SCENES, VG_RULES, VG_WIDTHS } = await bundleEntry(resolve(ROOT, "src/web/visual-scene-table.ts"));
const widthsOf = (id) => (VG_SCENES[id].widths ?? VG_WIDTHS).map((x) => x[0]);

// ① 一緒に開く場面のまとまり (場面ごとに ○/× を決める型は分けてよい。2 場面を並べて比べる決まりだけ繋ぐ)
const perScene = (r) => r.type === 7 || r.type === 11 || atPrep(r, r.scenes.length);
const up = Object.fromEntries(Object.keys(VG_SCENES).map((s) => [s, s]));
const root = (s) => (up[s] === s ? s : (up[s] = root(up[s])));
for (const r of Object.values(VG_RULES)) if (r.scenes.length > 1 && !perScene(r)) for (const s of r.scenes.slice(1)) up[root(s)] = root(r.scenes[0]);
const sceneIds = [...new Set(Object.values(VG_RULES).flatMap((r) => r.scenes))];
// 止めるスイッチ (Y-116) で止めているページの場面は開かない (U-87、オーナー 12-09「それスキップのはず」。○ でも × でもなく数えない)
const { skip: maintOff, note: maintNote } = await maintSkip(VG_SCENES, { prod: args.includes("--prod") });
log(maintNote);
for (const [s, p] of maintOff) if (sceneIds.includes(s)) log(`飛ばした: メンテ (${s}、${p}を止めている)`);
const groups = Object.values(Object.groupBy(sceneIds.filter((s) => !maintOff.has(s)), root));
const units = groups.flatMap((g) => [...new Set(g.flatMap(widthsOf))].map((w) => g.filter((s) => widthsOf(s).includes(w)).map((s) => `${s}@${w}`)));

// ② 重さ (秒)。--since で飛ぶ重い場面 (watch) は 0 として数える (開かないので)
const since = opt("--since");
const changed = since ? execFileSync("git", ["-C", ROOT, "diff", "--name-only", since, "HEAD"], { encoding: "utf8", windowsHide: true }).split(/\r?\n/).filter(Boolean) : null;
const quiet = (id) => !!changed && !!VG_SCENES[id].watch && !changed.some((f) => VG_SCENES[id].watch.some((w) => f.startsWith(w)));
const GUESS = { dailyTree: 45, simTree: 40, simHand: 22, simTier: 10, simGoalMods: 10, simTreeHint: 10 };
const past = existsSync(TIMES) ? JSON.parse(readFileSync(TIMES, "utf8")) : {};
const cost = (u) => { const id = u.split("@")[0]; return quiet(id) ? 0 : past[u] ?? GUESS[VG_SCENES[id].prep] ?? 4; };
const bins = Array.from({ length: Math.min(JOBS, units.length) }, () => ({ units: [], sec: 0 }));
for (const u of units.map((x) => ({ x, sec: x.reduce((n, y) => n + cost(y), 0) })).sort((a, b) => b.sec - a.sec)) {
  const b = bins.reduce((m, y) => (y.sec < m.sec ? y : m));
  b.units.push(...u.x); b.sec += u.sec;
}
log(`始め: 窓 ${bins.length} 本 (${bins.map((b, i) => `${i + 1}=${b.units.join(",")} 目安 ${Math.round(b.sec)} 秒`).join(" / ")})`);

// ③ 同時に回す
const pass = args.filter((a, i) => /^https?:\/\//.test(a) || a === "--prod" || ((a === "--since") || args[i - 1] === "--since"));
const outOf = (i) => resolve(ROOT, `progress/.visual-guard-out-${i + 1}.json`);
const runs = bins.map((b, i) => new Promise((done) => {
  rmSync(outOf(i), { force: true });
  const p = spawn(process.execPath, [resolve(ROOT, "scripts/visual-guard.mjs"), ...pass, "--units", b.units.join(","), "--port", String(9381 + i), "--out", outOf(i), "--tag", `窓${i + 1}`], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let tail = "";
  p.stdout.on("data", (d) => { tail = (tail + d).slice(-600); });
  p.stderr.on("data", (d) => { tail = (tail + d).slice(-600); });
  p.on("close", (code) => done({ i, code, last: tail.trim().split("\n").pop() ?? "" }));
}));
const ends = await Promise.all(runs);

// 束ねる: 決まり × 幅 (形の控えは場面 × 幅) ごとに全部 ○ で ○
const merged = new Map(); const took = {}; const jsErrors = []; let errs = 0; const broke = [];
for (const e of ends) {
  if (!existsSync(outOf(e.i))) { broke.push(`窓${e.i + 1} が落ちた (終わりの番号 ${e.code}: ${e.last.slice(0, 160)})`); continue; }
  const o = JSON.parse(readFileSync(outOf(e.i), "utf8"));
  Object.assign(took, o.took ?? {}); jsErrors.push(...(o.jsErrors ?? []));
  errs += Number(/JS エラー (\d+)/.exec(e.last)?.[1] ?? 0);
  for (const r of o.res) {
    const k = `${r.w}|${r.rid}`;
    const m = merged.get(k);
    merged.set(k, m ? { ...m, ok: m.ok && r.ok, val: `${m.val} / ${r.val}` } : { ...r });
  }
}
const res = [...merged.values()];
for (const r of res.filter((x) => !x.ok)) log(`${r.w} ${r.rid} × ${String(r.val).slice(0, 300)}`);
for (const b of broke) log(`中止: ${b}`);
writeFileSync(resolve(ROOT, "progress/.visual-guard-out.json"), JSON.stringify({ origin: pass.find((a) => /^https?:/.test(a)) ?? "", at: new Date().toISOString(), split: bins.map((b) => b.units), res, took, jsErrors: jsErrors.slice(0, 20) }, null, 1));
// 次の回しの重さ = 今回測った秒 (落ちた窓・飛ばした場面の分は前の秒のまま)
writeFileSync(TIMES, `${JSON.stringify({ ...past, ...took }, null, 1)}\n`);
const bad = res.filter((x) => !x.ok).length + broke.length;
const offN = sceneIds.filter((s) => maintOff.has(s)).length;
log(`済み: × ${bad} / 決まり ${res.length} (JS エラー ${errs})${offN ? ` 飛ばした (メンテ) ${offN} 場面 ${sceneIds.filter((s) => maintOff.has(s)).join(",")}` : ""}`);
process.exit(bad ? 1 : 0);
