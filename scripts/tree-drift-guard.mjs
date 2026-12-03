/**
 * tree-drift-guard.mjs — 出しの見張り「前の版から結果が大きく動いた木」(R-06d、12-04 オーナー「ならアで一緒に進めて」)。`pnpm deploy:web` で開き直しの見張り (R-06c) の次に回る。
 * 訳: 0.1.863 の低ティアの箱 (lowTierNet) で r/uC0pZjCS が組み直しの道で完成 13% → 2% になったが、R-06c は今の版どうしの比べなので見えなかった。
 * 木ごとに組み直しの道で開き、未設定の箱 (手の無い箱)・100 人回し (25 人 × 種 1〜4) の完成・止まり・打ち止め・失敗を数え (中身は tree-drift-guard.probe.ts)、
 * 前の版の数 (置き場の versions/<版>.json) と比べて大きく動いた木を知らせる。決まりを変えた版では動くのが当たり前なので、知らせだけで出しは止めない
 * (止めたい時は DRIFT_STRICT=1)。落ちた・読めない木は止める。
 * 見る木: data-cache/tree-drift-guard/ (本番の重い木・保存済みの木 r-*.txt) + 開き直しの見張りの置き場 + 速さの見張りの置き場。
 * 1 回ごとの結果は data-cache/tree-drift-guard/history.log に 1 行ずつ足す。
 * node scripts/tree-drift-guard.mjs [木の名前の一部 …] で回す (名前を渡すとその木だけ、版の控えは書かない)
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const say = (s) => console.log(`[結果の動き] ${s}`);
const stop = (s) => { console.error(`[結果の動き] 止めました: ${s}。出しを止めてシミュ部長へ (R-06d)`); process.exit(1); };

// 作業場で回しても本体の置き場を見る (git の共通の .git の上)
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
const DIR = join(CACHE, "tree-drift-guard");
if (!existsSync(DIR)) stop(`見る木の置き場が無い (${DIR})`);
const only = process.argv.slice(2);
const pick = (dir, pre) => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(txt|json)$/.test(f)).map((f) => ({ name: `${pre}${f}`, path: join(dir, f) })) : []);
const trees = [...pick(DIR, ""), ...pick(join(CACHE, "tree-reopen-guard"), ""), ...pick(join(CACHE, "tree-open-speed"), "open-")]
  .filter((t) => !only.length || only.some((o) => t.name.includes(o)))
  .filter((t, i, a) => a.findIndex((u) => readFileSync(u.path, "utf8").trim() === readFileSync(t.path, "utf8").trim()) === i); // 中身が同じ木 (置き場どうしの写し) は 1 回だけ
if (!trees.length) stop("見る木が無い");

// 木を大きさで釣り合う組に分けて同時に回す (R-06c と同じ)
const GROUPS = Math.max(1, Math.min(14, trees.length, availableParallelism() - 2));
const groups = Array.from({ length: GROUPS }, () => ({ size: 0, trees: [] }));
for (const t of [...trees].sort((a, b) => statSync(b.path).size - statSync(a.path).size)) {
  const g = groups.reduce((m, x) => (x.size < m.size ? x : m)); g.trees.push(t); g.size += statSync(t.path).size;
}
const t0 = Date.now();
const runOne = (g, i) => new Promise((done) => {
  const out = join(tmpdir(), `tree-drift-guard-${process.pid}-${Date.now()}-${i}.json`);
  const c = spawn("pnpm -s exec vitest run -c scripts/tree-drift-guard.config.ts --reporter=dot", {
    stdio: ["ignore", "ignore", "inherit"], shell: true,
    env: { ...process.env, DG_TREES: g.trees.map((t) => t.path).join(";"), DG_OUT: out },
  });
  c.on("close", (code) => {
    if (code !== 0 || !existsSync(out)) return done({ code });
    const names = new Map(g.trees.map((t) => [t.path.replace(/^.*[\\/]/, ""), t.name]));
    const rows = JSON.parse(readFileSync(out, "utf8")).map((r) => ({ ...r, name: names.get(r.name) ?? r.name })); rmSync(out, { force: true }); done({ rows });
  });
});
const parts = await Promise.all(groups.filter((g) => g.trees.length).map(runOne));
const failed = parts.find((p) => !p.rows);
if (failed) stop(`台本が最後まで回らなかった (終わりの番号 ${failed.code})`);
const rows = parts.flatMap((p) => p.rows).sort((a, b) => a.name.localeCompare(b.name));
const sec = ((Date.now() - t0) / 1000).toFixed(0);

// 前の版の控え (今の版と違う版のうち一番新しい物)
const version = JSON.parse(readFileSync("package.json", "utf8")).version;
const VDIR = join(DIR, "versions");
mkdirSync(VDIR, { recursive: true });
const vnum = (v) => v.split(".").map(Number).reduce((s, n) => s * 10000 + n, 0);
const prevV = readdirSync(VDIR).map((f) => f.replace(/\.json$/, "")).filter((v) => v !== version && vnum(v) < vnum(version)).sort((a, b) => vnum(b) - vnum(a))[0];
const prev = prevV ? new Map(JSON.parse(readFileSync(join(VDIR, `${prevV}.json`), "utf8")).map((r) => [r.name, r])) : new Map();

// 大きく動いた = 未設定が増えた・完成が 5 人 (100 人のうち) 以上動いた・止まりが 5 人以上増えた・箱の数が 2 割以上動いた
const BIG = 5;
const broken = [];
const moved = [];
for (const x of rows) {
  if (x.skip) { broken.push(`${x.name}: ${x.skip}`); continue; }
  if (x.error) { broken.push(`${x.name}: 途中で落ちた ${x.error.split("\n")[0]}`); continue; }
  const p = prev.get(x.name);
  const why = [];
  if (p && !p.error && !p.skip) {
    if (x.unset > p.unset) why.push(`未設定 ${p.unset} → ${x.unset}`);
    if (Math.abs(x.finished - p.finished) >= BIG) why.push(`完成 ${p.finished}% → ${x.finished}%`);
    if (x.stuck - p.stuck >= BIG) why.push(`止まり ${p.stuck} → ${x.stuck}`);
    if (Math.abs(x.boxes - p.boxes) >= Math.max(5, p.boxes * 0.2)) why.push(`箱 ${p.boxes} → ${x.boxes}`);
  }
  say(`${x.name} (${x.boxes} 箱・未設定 ${x.unset}・完成 ${x.finished}・止まり ${x.stuck}・打ち止め ${x.capped}・失敗 ${x.failed}・${x.ms} ms)${why.length ? ` ★ ${why.join("・")}` : ""}`);
  if (why.length) moved.push(`${x.name} (${why.join("・")})`);
}
if (!only.length && !broken.length) writeFileSync(join(VDIR, `${version}.json`), JSON.stringify(rows.map(({ ms: _m, ...r }) => r)));
const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" });
appendFileSync(join(DIR, "history.log"), `${stamp} v${version} (前 ${prevV ?? "無し"}) ${rows.length} 本・${sec} 秒・動いた ${moved.length}・落ちた ${broken.length}${moved.length ? ` (${moved.join("・")})` : ""}\n`);
if (broken.length) stop(`回せない木 ${broken.length} (${broken.slice(0, 5).join("・")})`);
if (moved.length) {
  console.error(`[結果の動き] 知らせ: 前の版 ${prevV} から大きく動いた木 ${moved.length} 本 — ${moved.join(" / ")}。決まりを変えた版なら当たり前か、シミュ部長が確かめる (R-06d)`);
  if (process.env.DRIFT_STRICT === "1") stop("DRIFT_STRICT=1 なので止める");
}
say(`済み (${rows.length} 本・${sec} 秒・前の版 ${prevV ?? "無し (今回の数を控えにした)"}・動いた ${moved.length})`);
