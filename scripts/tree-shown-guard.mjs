/**
 * tree-shown-guard.mjs — 見張り「最終チェックの知らせが指す箱は画面で行ける」(run B11・run B9・layout C11、12-04 オーナー「1」= ア。要望 ea0d6afb・e5cb3f11 ごめんねさん
 * 「要確認が出るも、その後の対処が見当たらない」)。最終チェックの数え (未設定・要確認) と描く側の数え (完成まで隠す外れ・畳み・兄弟の重ね) が食い違い、
 * 要確認が描かない箱を指して直す所が無かった穴を、置き場の木ごとに突き合わせて見る (中身は tree-shown-guard.probe.ts)。
 * 木の置き場 (repo の外、人の木なので公開のリポジトリに入れない): data-cache/tree-shown-guard/ (この見張りの木) と data-cache/tree-reopen-guard/ (開き直しの見張りの木、読むだけ)。
 * node scripts/tree-shown-guard.mjs [--check] [--root <作業場>] [木の名前の一部 …]。× があれば「[知らせが指す箱]」で始まる行を出して終わりの値 1
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const HEAD = "[知らせが指す箱]";
const argv = process.argv.slice(2);
const rootAt = argv.indexOf("--root");
const root = resolve(rootAt >= 0 ? argv[rootAt + 1] : process.cwd());
const only = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--root");
const say = (s) => console.log(`${HEAD} ${s}`);

// 作業場で回しても本体の置き場を見る (git の共通の .git の上)
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
const dirs = ["tree-shown-guard", "tree-reopen-guard"].map((d) => join(CACHE, d)).filter((d) => existsSync(d));
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(txt|json)$/.test(f) && (!only.length || only.some((o) => f.includes(o)))).map((f) => join(d, f)));
if (!files.length) { console.log(`[知らせ] 知らせが指す箱の見張り: 見る木が無い (${CACHE} の tree-shown-guard・tree-reopen-guard)。見ずに通す`); process.exit(0); }

// 木を大きさで釣り合う組に分けて同時に回す (commit の見張りの 30 秒に収める)
const GROUPS = Math.max(1, Math.min(8, files.length, availableParallelism() - 2));
const groups = Array.from({ length: GROUPS }, () => ({ size: 0, files: [] }));
for (const f of [...files].sort((a, b) => statSync(b).size - statSync(a).size)) { const g = groups.reduce((m, x) => (x.size < m.size ? x : m)); g.files.push(f); g.size += statSync(f).size; }
const t0 = Date.now();
const runOne = (g, i) => new Promise((done) => {
  const out = join(tmpdir(), `tree-shown-guard-${process.pid}-${Date.now()}-${i}.json`);
  const c = spawn("pnpm -s exec vitest run -c scripts/tree-shown-guard.config.ts --reporter=dot", { cwd: root, stdio: ["ignore", "ignore", "pipe"], shell: true, windowsHide: true, env: { ...process.env, SG_TREES: g.files.join(";"), SG_OUT: out } });
  let err = ""; c.stderr.on("data", (b) => { err += b; });
  c.on("close", (code) => {
    if (!existsSync(out)) return done({ code, err });
    const rows = JSON.parse(readFileSync(out, "utf8")); rmSync(out, { force: true }); done({ rows });
  });
});
const parts = await Promise.all(groups.filter((g) => g.files.length).map(runOne));
const failed = parts.find((p) => !p.rows);
if (failed) { console.error(`知らせが指す箱の見張りが最後まで回らなかった (終わりの値 ${failed.code}): ${String(failed.err).split(/\r?\n/).filter(Boolean).slice(-1)[0] ?? ""}`); process.exit(2); }
const rows = parts.flatMap((p) => p.rows).sort((a, b) => a.name.localeCompare(b.name));
let n = 0;
for (const x of rows) {
  if (x.error) { say(`${x.name}: 途中で落ちた ${x.error.split("\n")[0]}`); n++; continue; }
  for (const b of x.bad) { if (n < 12) say(`${x.name}: ${b}`); n++; }
}
const sec = ((Date.now() - t0) / 1000).toFixed(0);
if (n) { say(`× ${n} 件 (${rows.length} 本・${sec} 秒)。最終チェックの知らせが、描かない箱を指している = 直す所が画面に出ない (run B11・run B9・layout C11)`); process.exit(1); }
console.log(`[知らせ] 知らせが指す箱の見張り ○ (${rows.length} 本・${sec} 秒・未設定 ${rows.reduce((s, x) => s + (x.unset ?? 0), 0)}・要確認 ${rows.reduce((s, x) => s + (x.confirm ?? 0), 0)})`);
