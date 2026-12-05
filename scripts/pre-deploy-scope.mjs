#!/usr/bin/env node
/**
 * pre-deploy-scope.mjs — 出す前の見張り (shared-ui U-88 ①) の前後の比べの行を回すかを決める (ブラック 263 の表 1、12-05 デザイン部長)。
 * 回すかは台本だけが決める (手本 = R-06e の recipe-guards.mjs・U-87 の visual-guard-scope.mjs。出しを 5 分以内に保つ、オーナー 12-05)。
 *   ① 前の出し = visual-guard-scope.mjs の prevRelease (今の版でない一番新しい「release: v」の commit)
 *   ② その行の読むファイル = 入口 (表の entry) を pre-deploy-guard と同じ形で束ねた時の取り込みの一覧 (esbuild の metafile、手で選ばない)
 *      + 表の reads (import で読まない物があれば) + 見張りの台本そのもの (SELF)
 *   ③ 前の出しから今の作業中のファイルまでに ② が 1 つでも変わっていれば回す。0 なら飛ばす (控えは前の版のまま。次に回した時はそれと比べる)
 *   迷う所は回す側に倒す: 前の出しが無い・一覧が作れない・その行の控えが 1 つも無い
 *   node scripts/pre-deploy-scope.mjs [--since <commit>] [id …]   … 行ごとに決めた 1 行を出す (回さない。確かめ用 = --dry)
 *   import { compareScope } from "./pre-deploy-scope.mjs"          … pre-deploy-guard.mjs が使う ({ run, why })
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { COMPARES } from "./pre-deploy-table.mjs";
import { esbuildOf, prevRelease } from "./visual-guard-scope.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
/** どの行でも読む物 (比べ方・束ね方が変われば全部の行を回す) */
const SELF = ["scripts/pre-deploy-guard.mjs", "scripts/pre-deploy-table.mjs", "scripts/pre-deploy-scope.mjs", "scripts/_bundle-ts.mjs", "pnpm-lock.yaml"];
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });

/** 入口の取り込みの一覧 (repo の中の道、/ 区切り)。束ね方は _bundle-ts.mjs の bundleEntry と同じ */
async function inputsOf(entry) {
  const r = await esbuildOf().build({
    absWorkingDir: ROOT, entryPoints: [entry], bundle: true, write: false, outdir: "out", format: "esm", platform: "neutral",
    logLevel: "silent", metafile: true, loader: { ".json": "json" },
    define: { "import.meta.env.DEV": "false", "import.meta.env.VITE_WEB_API": "undefined", "import.meta.env.VITE_DEV_PREVIEW": "undefined" },
  });
  return new Set(Object.keys(r.metafile.inputs).map((f) => f.replace(/\\/g, "/")).filter((f) => !f.startsWith("..") && !/^[a-z-]+:/.test(f)));
}

/** 前の出しから変わったファイル (作業中・まだ git に無い物も) */
const touchedSince = (prev) => [...new Set([...git("diff", "--name-only", prev).split(/\r?\n/), ...git("ls-files", "--others", "--exclude-standard").split(/\r?\n/)].map((f) => f.trim()).filter(Boolean))];

/** その行を回すか。cacheDir = その行の控えの置き場 (versions/)。{ run, why } */
export async function compareScope(row, { since, cacheDir, touched } = {}) {
  if (cacheDir && !(existsSync(cacheDir) && readdirSync(cacheDir).some((f) => f.endsWith(".json")))) return { run: true, why: "控えが 1 つも無い → 回す" };
  const prev = prevRelease(since);
  if (!prev) return { run: true, why: "前の出しの commit が見つからない → 回す" };
  let files;
  try { files = await inputsOf(row.entry); } catch (e) {
    return { run: true, why: `回す: 読むファイルの一覧が作れない (${String(e?.errors?.[0]?.text ?? e?.message ?? e).split("\n")[0].slice(0, 160)})` };
  }
  for (const f of [...SELF, ...(row.reads ?? [])]) files.add(f);
  const changed = (touched ?? touchedSince(prev)).filter((f) => files.has(f));
  const short = prev.slice(0, 9);
  if (!changed.length) return { run: false, why: `飛ばした: 前の出し ${short} から読むファイル ${files.size} の変わり 0` };
  return { run: true, why: `回す: 前の出し ${short} から読むファイルの変わり ${changed.length} (${changed.slice(0, 5).join("・")}${changed.length > 5 ? " ほか" : ""})` };
}

// 直に呼ばれた時: 行ごとに決めた 1 行を出すだけ (--dry)
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const at = a.indexOf("--since");
  const since = at >= 0 ? a[at + 1] : undefined;
  const pick = a.filter((x, i) => !x.startsWith("--") && i !== at + 1);
  const common = execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" }).trim();
  const CACHE = join(dirname(resolve(common)), "data-cache", "pre-deploy-guard");
  for (const row of COMPARES.filter((c) => !pick.length || pick.includes(c.id))) {
    const t = Date.now();
    const s = await compareScope(row, { since, cacheDir: join(CACHE, row.id, "versions") });
    console.log(`[比べの範囲] ${row.id}: ${s.why} (${Date.now() - t} ms、--dry なので回さない)`);
  }
}
