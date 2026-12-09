#!/usr/bin/env node
/**
 * tree-100-sweep.mjs — 1.0 の決まり (patch100a) でリポジトリの手元の木を全部回し、0.4 と比べて「止まる・形が変わる・費用が変わる」木を一覧にする
 * (シミュ部長 12-09、ブラック 266 の頼み。中身は scripts/_tree-100-probe.test.ts)。
 * 見る木: data-cache の見張りの置き場 (tree-drift-guard・tree-reopen-guard・tree-open-speed・tree-shown-guard) + デイリーの提出の木 (daily-1205・leftovers3-daily-trees) + 本番のレシピの短い URL (recipe_shares を読みだけで写した tree-100/prod/)。
 * 木の束ごとに PATCH100=0 → 1 で vitest を 1 回ずつ立て、progress/sim-100trees-run.log に 1 行。結果は data-cache/tree-100/ (rows-0.json・rows-1.json・diff.json)。
 *   node scripts/tree-100-sweep.mjs [--only <名前の一部>] [--chunk 12]
 */
import { spawnSync, execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const LOG = resolve(ROOT, "progress/sim-100trees-run.log");
const common = execFileSync("git", ["-C", ROOT, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", windowsHide: true }).trim();
const CACHE = join(dirname(resolve(common)), "data-cache");
// --out <名前> = 結果の置き場を tree-100/<名前>/ に分ける (--only で絞った回しの束の番号が全部の回しとぶつからないように)
const OUT = join(CACHE, "tree-100", ...(args.includes("--out") ? [args[args.indexOf("--out") + 1]] : []));
mkdirSync(OUT, { recursive: true });

const say = (s) => {
  console.log(`[1.0 の木洗い] ${s}`);
  mkdirSync(dirname(LOG), { recursive: true });
  appendFileSync(LOG, `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ")} ${s}\n`);
};

const DIRS = ["tree-drift-guard", "tree-reopen-guard", "tree-open-speed", "tree-shown-guard", "daily-1205", "leftovers3-daily-trees", "tree-100/prod"];
const only = opt("--only", "");
const seen = new Set();
const trees = DIRS.flatMap((d) => {
  const dir = join(CACHE, d);
  return existsSync(dir) ? readdirSync(dir).filter((f) => /\.(txt|json)$/.test(f) && !f.startsWith("_")).map((f) => join(dir, f)) : [];
}).filter((p) => {
  const body = readFileSync(p, "utf8").trim();
  if (seen.has(body)) return false; // 置き場どうしの写しは 1 回
  seen.add(body);
  return !only || only.split(",").some((o) => p.replace(/\\/g, "/").includes(o)); // 名前の一部をコンマで並べてよい
});
const CHUNK = Number(opt("--chunk", "12"));
const chunks = [];
for (let i = 0; i < trees.length; i += CHUNK) chunks.push(trees.slice(i, i + CHUNK));

// --vs 0,1 = 回す版 (PATCH100 の値。スイッチを消した後のコードは "main" = 環境変数なしで 1.0)。--part i/n = 束を n に割った i 番目だけ回す (並べて回す時、比べはしない)。
// 済んだ束 (chunk-<束>-<版>.json がある) は回し直さない。--compare = 回さず束のファイルから比べるだけ (--a 0 --b 1 で比べる版)
const VS = opt("--vs", "0,1").split(",");
const [pi, pn] = opt("--part", "0/1").split("/").map(Number);
const A = opt("--a", "0"), B = opt("--b", "1");
const t0 = Date.now();
if (!args.includes("--compare")) {
  say(`始め 木 ${trees.length} 本・束 ${chunks.length} (版 ${VS.join("・")}、${pi}/${pn})`);
  for (const [ci, ch] of chunks.entries()) {
    if (ci % pn !== pi) continue;
    for (const v of VS) {
      const out = join(OUT, `chunk-${ci}-${v}.json`);
      if (existsSync(out)) continue;
      const env = { ...process.env, T100_TREES: ch.join(";"), T100_OUT: out };
      if (v === "main") delete env.PATCH100; else env.PATCH100 = v;
      const r = spawnSync(process.execPath, [resolve(ROOT, "node_modules/vitest/vitest.mjs"), "run", "-c", "scripts/_tree-100-probe.config.ts"], {
        cwd: ROOT, stdio: ["ignore", "ignore", "pipe"], windowsHide: true, encoding: "utf8", env,
      });
      if (r.status !== 0 || !existsSync(out)) { say(`束 ${ci + 1}/${chunks.length} 版 ${v} が落ちた (番号 ${r.status}) 止まり: ${String(r.stderr).slice(-300).replace(/\s+/g, " ")}`); process.exit(1); }
    }
    say(`束 ${ci + 1}/${chunks.length} 通過 (${pi}/${pn}) ${Math.round((Date.now() - t0) / 1000)} 秒`);
  }
  if (pn > 1) { say(`分け ${pi}/${pn} 済み`); process.exit(0); }
}
// 束の切り方が回しの間で変わっても比べられるよう、その版の束ファイルを全部読んで今の木の名前だけ残す (同じ名前は 1 つ)
const names = new Set(trees.map((p) => p.replace(/^.*data-cache[\\/]/, "").replace(/\\/g, "/")));
const rows = { [A]: [], [B]: [] };
for (const v of [A, B]) {
  const seenName = new Set();
  for (const f of readdirSync(OUT).filter((f) => f.startsWith("chunk-") && f.endsWith(`-${v}.json`))) {
    for (const x of JSON.parse(readFileSync(join(OUT, f), "utf8"))) if (names.has(x.name) && !seenName.has(x.name)) { seenName.add(x.name); rows[v].push(x); }
  }
  if (seenName.size < names.size) { say(`版 ${v} の木が ${names.size - seenName.size} 本足りない 中止`); process.exit(1); }
}
writeFileSync(join(OUT, `rows-${A}.json`), JSON.stringify(rows[A]));
writeFileSync(join(OUT, `rows-${B}.json`), JSON.stringify(rows[B]));

// 比べ
const by1 = new Map(rows[B].map((x) => [x.name, x]));
const diff = rows[A].map((a) => {
  const b = by1.get(a.name);
  if (!b || a.error || b.error || a.skip || b.skip) return { name: a.name, broken: a.error || a.skip || b?.error || b?.skip || "無い" };
  const ka = new Set(a.kinds), kb = new Set(b.kinds);
  const gone = a.kinds.filter((k) => !kb.has(k)), added = b.kinds.filter((k) => !ka.has(k));
  const newStuck = Object.keys(b.stuckAt).filter((k) => !(k in a.stuckAt));
  const costPct = a.perItem && b.perItem ? Math.round((b.perItem / a.perItem - 1) * 100) : null;
  const flags = [];
  if (gone.length || added.length || a.unset !== b.unset) flags.push("形");
  if (b.stuck > a.stuck || newStuck.length) flags.push("止まる");
  if (b.finished !== a.finished) flags.push("完成率");
  if (costPct !== null && Math.abs(costPct) >= 5) flags.push("費用");
  if (a.perItem && !b.perItem) flags.push("完成 0");
  return { name: a.name, flags, boxes: [a.boxes, b.boxes], unset: [a.unset, b.unset], finished: [a.finished, b.finished], stuck: [a.stuck, b.stuck], failed: [a.failed, b.failed], capped: [a.capped, b.capped], perItem: [a.perItem, b.perItem], costPct, gone: gone.slice(0, 8), added: added.slice(0, 8), newStuck: newStuck.map((k) => `${k} (${b.stuckAt[k]}人: ${b.why[k] ?? ""})`) };
});
writeFileSync(join(OUT, `diff-${A}-${B}.json`), JSON.stringify(diff, null, 1));
const moved = diff.filter((d) => d.flags?.length);
say(`比べ 木 ${diff.length}・変わる ${moved.length} (止まる ${moved.filter((d) => d.flags.includes("止まる")).length}・形 ${moved.filter((d) => d.flags.includes("形")).length}・費用 ${moved.filter((d) => d.flags.includes("費用")).length})・読めない ${diff.filter((d) => d.broken).length} ${Math.round((Date.now() - t0) / 1000)} 秒 済み`);
