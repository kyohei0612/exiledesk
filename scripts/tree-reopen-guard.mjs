/**
 * tree-reopen-guard.mjs — 出しの見張り「保存→開き直し」(R-06c、11-30 オーナー「1.2 やろうか」)。`pnpm deploy:web` の頭で木を開く速さ (R-06b) の次に毎回勝手に回る。
 * 置き場の木 (要望で送られた木・デイリーの提出の木・速さの見張りの木) から箱の多い順に 5 本 (R-06e、recipe-pick.mjs) ごとに、保存の打ち方を画面と同じ道で 1 手ずつ置いた「手を置いた直後の木」と、
 * その木をレシピ (写し)・組み直し・共有 URL・デイリーの提出の写しと控えで開き直した木を比べ (中身は tree-reopen-guard.probe.ts)、
 * 未設定が増えた・箱 / 題と数 / 行き先 / 完成と失敗が違う・30 人回しの数が違う木が 1 本でもあれば出しを止める。
 * 見るのは保存の仕組みだけ: 置き場の木は手の並びの元にだけ使い、手は今の版の読み (tree-rebuild の savedPickOf) で置く。前の版の形 (骨の選び pick など) を答えにしない (R-06c、オーナー 12-02)。
 * 木の置き場は本体の data-cache/tree-reopen-guard/ (人のレシピなので公開のリポジトリに入れない。無ければ止める)。新しい要望の木・お題の木は足していく。
 * 1 回ごとの結果は同じ所の history.log に 1 行ずつ足す。
 * node scripts/tree-reopen-guard.mjs [木の名前の一部 …] で回す (名前を渡すとその木だけ)
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { pickRecipes } from "./recipe-pick.mjs";

const say = (s) => console.log(`[開き直し] ${s}`);
const stop = (s) => { console.error(`[開き直し] 止めました: ${s}。出しを止めてシミュ部長へ (R-06c)`); process.exit(1); };

// 作業場で回しても本体の置き場を見る (git の共通の .git の上)
const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8" }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
const DIR = join(CACHE, "tree-reopen-guard");
if (!existsSync(DIR)) stop(`見る木の置き場が無い (${DIR})`);
const only = process.argv.slice(2);
// 回す木は置き場 (R-06d と同じ 3 つ) の箱の多い順に 5 本まで (R-06e)
const files = pickRecipes(CACHE, only).map((t) => t.path);
if (!files.length) stop(`見る木が無い (${DIR})`);
say(`回す木 ${files.map((f) => basename(f)).join("・")}`);

// 木を大きさで釣り合う組に分けて同時に回す
const GROUPS = Math.max(1, Math.min(14, files.length, availableParallelism() - 2));
const groups = Array.from({ length: GROUPS }, () => ({ size: 0, files: [] }));
for (const f of [...files].sort((a, b) => statSync(b).size - statSync(a).size)) {
  const g = groups.reduce((m, x) => (x.size < m.size ? x : m)); g.files.push(f); g.size += statSync(f).size;
}
const t0 = Date.now();
const runOne = (g, i) => new Promise((done) => {
  const out = join(tmpdir(), `tree-reopen-guard-${process.pid}-${Date.now()}-${i}.json`);
  const c = spawn("pnpm -s exec vitest run -c scripts/tree-reopen-guard.config.ts --reporter=dot", {
    stdio: ["ignore", "ignore", "inherit"], shell: true,
    env: { ...process.env, RG_TREES: g.files.join(";"), RG_OUT: out },
  });
  c.on("close", (code) => {
    if (code !== 0 || !existsSync(out)) return done({ code });
    const rows = JSON.parse(readFileSync(out, "utf8")); rmSync(out, { force: true }); done({ rows });
  });
});
const parts = await Promise.all(groups.filter((g) => g.files.length).map(runOne));
const failed = parts.find((p) => !p.rows);
if (failed) stop(`台本が最後まで回らなかった (終わりの番号 ${failed.code})`);
const rows = parts.flatMap((p) => p.rows).sort((a, b) => a.name.localeCompare(b.name));
const sec = ((Date.now() - t0) / 1000).toFixed(0);

const bad = [];
for (const x of rows) {
  if (x.skip) { bad.push(`${x.name}: ${x.skip}`); continue; }
  if (x.error) { bad.push(`${x.name}: 途中で落ちた ${x.error.split("\n")[0]}`); continue; }
  const d = Object.entries(x.diffs);
  say(`${x.name} (${x.boxes} 箱・未設定 ${x.unset}・置けた決め ${x.applied}/${x.total}・${x.run}・${x.ms} ms ${Object.entries(x.lap ?? {}).map(([k, v]) => `${k} ${v}`).join("・")})${d.length ? "" : " 同じ"}`);
  for (const [way, v] of d) { say(`  ${way}: ${v.join(" / ")}`); bad.push(`${x.name} の ${way}`); }
}
const stamp = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Tokyo" });
appendFileSync(join(DIR, "history.log"), `${stamp} ${rows.length} 本・${sec} 秒・違い ${bad.length}${bad.length ? ` (${bad.join("・")})` : ""}\n`);
if (bad.length) stop(`開き直すと違う木 ${bad.length} (${bad.slice(0, 5).join("・")}${bad.length > 5 ? " ほか" : ""})`);
say(`済み (${rows.length} 本・${sec} 秒、どの道で開き直しても手を置いた直後と同じ)`);
