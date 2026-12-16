/**
 * tree-step-same.mjs — 見張り「画面が開く道 (レシピ・共有 URL、rebuildInSteps) と一気に組む道 (デイリーの枠・チュートリアル・見張りの probe) の数えが同じ」
 * (12-05 穴の案 v3.1 の 2、オーナー「作ろう」)。中身は tree-step-same.probe.ts。開くのは木を開く口 tree-open-core の openTree だけ。
 * 木の置き場 (repo の外): data-cache/tree-shown-guard/ と data-cache/tree-reopen-guard/ (読むだけ)。
 * node scripts/tree-step-same.mjs [--all] [--save <JSON>] [木の名前の一部 …] (--all = data-cache/leftovers3-daily-trees の提出の木 224 本も)。違う木があれば「[開き方の一致]」で始まる行を出して終わりの値 1 (シミュ部長が見てブラックへ)
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const HEAD = "[開き方の一致]";
const only = process.argv.slice(2).filter((a, i, l) => !a.startsWith("--") && l[i - 1] !== "--save");
const say = (s) => console.log(`${HEAD} ${s}`);
const root = process.cwd();
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: root, encoding: "utf8" }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
const dirs = ["tree-shown-guard", "tree-reopen-guard", ...(process.argv.includes("--all") ? ["leftovers3-daily-trees"] : [])].map((d) => join(CACHE, d)).filter((d) => existsSync(d)); // --all = 本番の提出の木 224 本も (12-05 の調べの置き場、無ければ飛ばす)
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(txt|json)$/.test(f) && (!only.length || only.some((o) => f.includes(o)))).map((f) => join(d, f)))
  .filter((f, i, a) => a.findIndex((g) => readFileSync(g, "utf8").trim() === readFileSync(f, "utf8").trim()) === i); // 置き場どうしの写しは 1 回だけ
// 1215-D-8: 名前で絞らない回し (check-all) で見る木が 0 本なら「回らなかった」で止める (木は git の外。置き場が消えても ○ にしない)。名前で絞った手回しは見ずに通す
if (!files.length && !only.length) { console.error(`${HEAD} 回らなかった: 見る木が 1 本も無い (${CACHE})。木の置き場を戻す`); process.exit(2); }
if (!files.length) { say(`見る木が無い (${CACHE})。見ずに通す`); process.exit(0); }

// 組は 2 まで (出しの check-all で vitest 全部と同時に回るのでメモリを詰まらせない。単独の秒は組 5 で 11 秒・組 2 で 9 秒。オーナー 12-16「木の同時の組を減らす」)
const GROUPS = Math.max(1, Math.min(2, files.length, availableParallelism() - 2));
const groups = Array.from({ length: GROUPS }, () => ({ size: 0, files: [] }));
for (const f of [...files].sort((a, b) => statSync(b).size - statSync(a).size)) { const g = groups.reduce((m, x) => (x.size < m.size ? x : m)); g.files.push(f); g.size += statSync(f).size; }
const t0 = Date.now();
const runOne = (g, i) => new Promise((done) => {
  const out = join(tmpdir(), `tree-step-same-${process.pid}-${Date.now()}-${i}.json`);
  const c = spawn("pnpm -s exec vitest run -c scripts/tree-step-same.config.ts --reporter=dot", { cwd: root, stdio: ["ignore", "ignore", "pipe"], shell: true, windowsHide: true, env: { ...process.env, SS_TREES: g.files.join(";"), SS_OUT: out } });
  let err = ""; c.stderr.on("data", (b) => { err += b; });
  c.on("close", (code) => {
    if (!existsSync(out)) return done({ code, err });
    const rows = JSON.parse(readFileSync(out, "utf8")); rmSync(out, { force: true }); done({ rows });
  });
});
const parts = await Promise.all(groups.filter((g) => g.files.length).map(runOne));
const failed = parts.find((p) => !p.rows);
if (failed) { console.error(`${HEAD} 最後まで回らなかった (終わりの値 ${failed.code}): ${String(failed.err).split(/\r?\n/).filter(Boolean).slice(-1)[0] ?? ""}`); process.exit(2); }
const rows = parts.flatMap((p) => p.rows).sort((a, b) => a.name.localeCompare(b.name));
const saveAt = process.argv.indexOf("--save"); if (saveAt >= 0) writeFileSync(process.argv[saveAt + 1], JSON.stringify(rows)); // 木ごとの数を残す (前後の比べ用)
const show = (c) => `${c.boxes} 箱・未設定 ${c.unset}・要確認 ${c.confirm}・知らせ ${c.kinds || "無し"}`;
let n = 0;
for (const x of rows) {
  if (x.error) { say(`${x.name}: 途中で落ちた ${x.error.split("\n")[0]}`); n++; continue; }
  const a = x.flat, b = x.stepped;
  if (a.boxes !== b.boxes || a.unset !== b.unset || a.confirm !== b.confirm || a.kinds !== b.kinds) { say(`${x.name}: 一気に組む (デイリーの枠・チュートリアル・見張り) ${show(a)} / 画面が開く (レシピ・共有 URL) ${show(b)}`); n++; }
}
const sec = ((Date.now() - t0) / 1000).toFixed(0);
if (n) { say(`× ${n} 本 (${rows.length} 本・${sec} 秒)。開き方で数えが違う = 見張りの数えが画面のどちらかと違う`); process.exit(1); }
console.log(`${HEAD} ○ (${rows.length} 本・${sec} 秒)`);
