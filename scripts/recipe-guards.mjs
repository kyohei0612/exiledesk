#!/usr/bin/env node
/**
 * recipe-guards.mjs — 出しの頭のレシピ回し 3 本 (速さ R-06b・開き直し R-06c・結果の動き R-06d) を、前の出しから木のコードが変わった時だけ回す
 * (release.md R-06e。12-05 オーナー「レシピは別に最終チェックで回さんでええよ、だから遅いんよ」→ ブラック 263 の案「変わった時だけ・台本が決める」に「おすすめで。決まり機械管理して」)。
 * 回すかは台本だけが決める (AI が決める道は無い):
 *   ① 前の出し = git log の「release: v」の commit のうち、今の版 (package.json) でない一番新しい物 (pre-deploy-guard.mjs の prevRel と同じ探し方)
 *   ② 木のコード = 3 本の probe と setup が読み込む物全部 (esbuild の metafile で機械で出す。手で選ばない) + 下の表 RUNNERS の台本と設定
 *   ③ 前の出しから今の作業中のファイルまでに ② が 1 つでも変わっていれば 3 本を今までどおり順に回す。0 なら 3 本とも飛ばす
 *   ただし スイッチの表 2 つ (IGNORE_LINES) は、変わった行が全部「スイッチの名前の行・RELEASED の名前の行・注釈」だけなら数えない
 *   (probe は vitest = 開発版の作りで回るのでスイッチは全部入っている。出しの commit が毎回 RELEASED に 1 行足すたびに回さないため)
 *   node scripts/recipe-guards.mjs                   … 決めて回す (deploy:web の頭)
 *   node scripts/recipe-guards.mjs --force-recipes   … 変わりに関わらず回す (手で回す口)
 *   node scripts/recipe-guards.mjs --dry             … 決めるだけ (回さない)。--since <commit> で前の出しを替える (確かめ用)
 * 決めた 1 行は画面と progress/recipe-guards-run.log に出す。3 本のどれかが落ちたら同じ終わりの番号で終わる (deploy:web が止まる)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const LOG = resolve(ROOT, "progress/recipe-guards-run.log");

/** 回す台本 (この順)。probe・config は ② の木のコードに入る */
const RUNNERS = [
  { rule: "R-06b", script: "scripts/tree-open-speed.mjs", config: "scripts/tree-open-speed.config.ts", probe: "scripts/tree-open-speed.probe.ts" },
  { rule: "R-06c", script: "scripts/tree-reopen-guard.mjs", config: "scripts/tree-reopen-guard.config.ts", probe: "scripts/tree-reopen-guard.probe.ts" },
  { rule: "R-06d", script: "scripts/tree-drift-guard.mjs", config: "scripts/tree-drift-guard.config.ts", probe: "scripts/tree-drift-guard.probe.ts" },
];
const SETUP = "scripts/_tree-field-probe.setup.ts";
/** 変わった行がこの形だけなら数えないファイル (スイッチの表。訳は頭の注釈) */
const IGNORE_LINES = {
  "src/web/release-flags.ts": /^\s*(\/\/.*|(\s*"\w+",?)+\s*(\/\/.*)?)$/,
  "src/web/release-flags-list.ts": /^\s*(\/\/.*|\w+: ".*",\s*(\/\/.*)?)$/,
};

const say = (s) => {
  const line = `[レシピ回し] ${s}`;
  console.log(line);
  mkdirSync(dirname(LOG), { recursive: true });
  appendFileSync(LOG, `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ")} ${s}\n`);
};
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });

function esbuildOf() {
  const req = createRequire(join(ROOT, "package.json"));
  try { return req("esbuild"); } catch {
    const store = join(ROOT, "node_modules/.pnpm");
    const dir = readdirSync(store).find((d) => d.startsWith("esbuild@"));
    if (!dir) throw new Error("esbuild が見つからない (pnpm install)");
    return req(req.resolve("esbuild", { paths: [join(store, dir, "node_modules")] }));
  }
}

/** ② 木のコード: probe と setup の取り込み全部 + 台本と設定 */
async function treeFiles() {
  const r = await esbuildOf().build({
    absWorkingDir: ROOT, entryPoints: [...RUNNERS.map((x) => x.probe), SETUP], bundle: true, write: false, outdir: "out",
    platform: "node", format: "esm", packages: "external", metafile: true, logLevel: "silent",
    loader: { ".vue": "empty", ".css": "empty", ".svg": "empty", ".png": "empty", ".webp": "empty", ".jpg": "empty" },
  });
  return new Set([...Object.keys(r.metafile.inputs), ...RUNNERS.flatMap((x) => [x.script, x.config])].map((f) => f.replace(/\\/g, "/")));
}

/** ① 前の出し */
function prevRelease() {
  const at = args.indexOf("--since");
  if (at >= 0) return args[at + 1];
  const ver = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
  const relRe = new RegExp(`^\\w+ release: v${ver.replace(/\./g, "\\.")}(?![\\d.])`);
  return git("log", "--format=%H %s", "--grep=^release: v", "-20").split(/\r?\n/).find((l) => l && !relRe.test(l))?.split(" ")[0];
}

/** そのファイルの変わりが数えない行だけか */
const onlyIgnorable = (prev, f) => {
  const re = IGNORE_LINES[f];
  if (!re) return false;
  const lines = git("diff", "-U0", prev, "--", f).split(/\r?\n/).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---) /.test(l)).map((l) => l.slice(1));
  return lines.every((l) => l.trim() === "" || re.test(l));
};

const run = () => {
  for (const x of RUNNERS) {
    const r = spawnSync(process.execPath, [resolve(ROOT, x.script)], { cwd: ROOT, stdio: "inherit", windowsHide: true });
    if (r.status !== 0) { say(`${x.rule} ${x.script} が落ちた (終わりの番号 ${r.status}) 止め`); process.exit(r.status ?? 1); }
  }
  say("3 本とも通過 済み");
};

const prev = prevRelease();
if (args.includes("--force-recipes")) { say("手で回す (--force-recipes)"); run(); process.exit(0); }
if (!prev) { say("前の出しの commit が見つからない → 回す"); if (!args.includes("--dry")) run(); process.exit(0); }
const files = await treeFiles();
const touched = [...git("diff", "--name-only", prev).split(/\r?\n/), ...git("ls-files", "--others", "--exclude-standard").split(/\r?\n/)]
  .map((f) => f.trim()).filter((f) => f && files.has(f));
const changed = [...new Set(touched)].filter((f) => !onlyIgnorable(prev, f));
const short = prev.slice(0, 9);
if (!changed.length) {
  const ign = touched.length ? ` (スイッチの表の名前の行だけの変わり ${touched.length} は数えない)` : "";
  say(`飛ばした: 前の出し ${short} からツリーのコードの変わり 0 (見たファイル ${files.size})${ign} 済み`);
  process.exit(0);
}
say(`回す: 前の出し ${short} からツリーのコードの変わり ${changed.length} (${changed.slice(0, 8).join("・")}${changed.length > 8 ? " ほか" : ""})`);
if (args.includes("--dry")) { say("--dry なので回さない 済み"); process.exit(0); }
run();
