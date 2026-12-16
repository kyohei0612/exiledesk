/**
 * tree-shown-guard.mjs — 見張り「最終チェックの知らせが指す箱は画面で行ける」(run B11・run B9・layout C11、12-04 オーナー「1」= ア。要望 ea0d6afb・e5cb3f11 ごめんねさん
 * 「要確認が出るも、その後の対処が見当たらない」)。最終チェックの数え (未設定・要確認) と描く側の数え (完成まで隠す外れ・畳み・兄弟の重ね) が食い違い、
 * 要確認が描かない箱を指して直す所が無かった穴を、置き場の木ごとに突き合わせて見る (中身は tree-shown-guard.probe.ts)。
 * 木の置き場 (repo の外、人の木なので公開のリポジトリに入れない): data-cache/tree-shown-guard/ (この見張りの木) と data-cache/tree-reopen-guard/ (開き直しの見張りの木、読むだけ)。
 * node scripts/tree-shown-guard.mjs [--check] [--root <作業場>] [木の名前の一部 …]。× があれば「[知らせが指す箱]」で始まる行を出して終わりの値 1。
 * recipe E20 (置き場の木の数え): 箱と手の形が同じなのに未設定・要確認・描く箱が控え (scripts/tree-count-baseline.json、HEAD の物。試しは --base <file>) より減った木があれば「[数えが甘くなった]」の行を出して終わりの値 3 (--write-baseline で控えを書く)
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const HEAD = "[知らせが指す箱]";
const argv = process.argv.slice(2);
const rootAt = argv.indexOf("--root");
const root = resolve(rootAt >= 0 ? argv[rootAt + 1] : process.cwd());
const only = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--root" && argv[i - 1] !== "--base");
const say = (s) => console.log(`${HEAD} ${s}`);

// 作業場で回しても本体の置き場を見る (git の共通の .git の上)
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
const dirs = ["tree-shown-guard", "tree-reopen-guard"].map((d) => join(CACHE, d)).filter((d) => existsSync(d));
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(txt|json)$/.test(f) && (!only.length || only.some((o) => f.includes(o)))).map((f) => join(d, f)));
// 1215-D-8: 名前で絞らない回し (check-all・commit) で見る木が 0 本なら「回らなかった」で止める (木は git の外。置き場が消えても ○ にしない)。名前で絞った手回しは見ずに通す
if (!files.length && !only.length) { console.error(`${HEAD} 回らなかった: 見る木が 1 本も無い (${CACHE} の tree-shown-guard・tree-reopen-guard)。木の置き場を戻す`); process.exit(2); }
if (!files.length) { console.log(`[知らせ] 知らせが指す箱の見張り: 見る木が無い (${CACHE} の tree-shown-guard・tree-reopen-guard)。見ずに通す`); process.exit(0); }

// 木を大きさで釣り合う組に分けて同時に回す。組は 2 まで (出しの check-all で vitest 全部と同時に回り、組 5 + tree-step-same の 5 でメモリが詰まり vitest が時間切れになった。
// 単独の秒は組 5 で 9 秒・組 2 で 6 秒と変わらない = 立ち上げの重さが大半。オーナー 12-16「木の同時の組を減らす」)
const GROUPS = Math.max(1, Math.min(2, files.length, availableParallelism() - 2));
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

// (穴の案 v3.1 の 4、12-05 オーナー「作ろう」) 数えが甘くなった時だけ止める: 控え scripts/tree-count-baseline.json (git の中。鍵は木の名前の指紋 = 人の名前を入れない) と比べ、
// 箱と手の形 (shape) が同じなのに未設定・要確認・描く箱が減った木があれば止める。形が違う木・控えに無い木は比べない (知らせだけ)。
// --write-baseline で今の数を手元の控えに書く (甘くなった時に書き直すのはオーナーの印の後。控えだけ先に commit してからコードを commit。印の口はフックの所 = ブラック、G-48)。名前で絞った回しは比べも書きもしない
const BASE = join(root, "scripts", "tree-count-baseline.json");
const keyOf = (name) => createHash("sha1").update(name).digest("hex").slice(0, 12);
let lax = 0;
if (!only.length) {
  // 比べるのは HEAD の控え (手元で --write-baseline しても、控えを印 hooks で commit するまでは前の控えで比べる、G-48)。HEAD に無ければ手元の控え
  // --base <file> = 試しだけ: HEAD の代わりにこの控えと比べる (穴を外す / 戻すの試し)
  const baseAt = argv.indexOf("--base");
  let headBase = baseAt >= 0 ? readFileSync(resolve(argv[baseAt + 1]), "utf8") : null;
  if (!headBase) try { headBase = execFileSync("git", ["-C", root, "show", "HEAD:scripts/tree-count-baseline.json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { /* まだ HEAD に無い */ }
  const base = (headBase ? JSON.parse(headBase).trees : existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")).trees : null) ?? {};
  const now = Object.fromEntries(rows.filter((x) => !x.error && x.shape).map((x) => [keyOf(x.name), { shape: x.shape, unset: x.unset, confirm: x.confirm, drawn: x.drawn }]));
  for (const x of rows) {
    const p = base[keyOf(x.name)], c = now[keyOf(x.name)];
    if (!p || !c || p.shape !== c.shape) continue;
    // 描く箱が減った = 隠す箱が増えた (穴 a = tree-fold-frac-chaos の「分けた先の決まらない箱」を外すと 11-13 hard p48 で描く箱 42 → 39、未設定・要確認は同じ。12-05 試し)
    const why = [c.unset < p.unset ? `未設定 ${p.unset} → ${c.unset}` : "", c.confirm < p.confirm ? `要確認 ${p.confirm} → ${c.confirm}` : "", p.drawn != null && c.drawn < p.drawn ? `描く箱 ${p.drawn} → ${c.drawn}` : ""].filter(Boolean);
    if (why.length) { console.log(`[数えが甘くなった] ${x.name}: 箱と手の形が同じなのに ${why.join("・")}`); lax++; }
  }
  if (argv.includes("--write-baseline")) {
    writeFileSync(BASE, `${JSON.stringify({ note: "tree-shown-guard.mjs の控え (木の名前の指紋 → 箱と手の形・未設定・要確認・描く箱)。書き直しは --write-baseline", trees: Object.fromEntries(Object.entries(now).sort()) }, null, 1)}\n`);
    console.log(`[数えが甘くなった] 控えを書いた (${Object.keys(now).length} 本、${BASE})`);
    lax = 0;
  }
}
if (lax) { console.log(`[数えが甘くなった] × ${lax} 本。箱と手の形が同じなのに未設定・要確認・描く箱が減った = 見張りの逃げ道かもしれない。オーナーの印で控えを書き直すまで止める (穴の案 v3.1 の 4)`); process.exit(3); }
if (n) { say(`× ${n} 件 (${rows.length} 本・${sec} 秒)。最終チェックの知らせが、描かない箱を指している = 直す所が画面に出ない (run B11・run B9・layout C11)`); process.exit(1); }
console.log(`[知らせ] 知らせが指す箱の見張り ○ (${rows.length} 本・${sec} 秒・未設定 ${rows.reduce((s, x) => s + (x.unset ?? 0), 0)}・要確認 ${rows.reduce((s, x) => s + (x.confirm ?? 0), 0)})`);
