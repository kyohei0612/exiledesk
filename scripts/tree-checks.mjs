#!/usr/bin/env node
/**
 * tree-checks.mjs — 木の確かめ (G-66、オーナー 12-07 夜「おｋ」)。木のコードを触った部長・係は、これを最後まで通してから「済」をブラックへ送る。
 *   ① レシピ回し R-06b・R-06c・R-06d (`node scripts/recipe-guards.mjs --force-recipes`)
 *   ② 枝の突き合わせ view G1 (`vitest run -c scripts/sim-watch/branch/vitest.config.ts`。KEY=<鍵> を前に置くと絞れる)
 * 両方通ったら印 data-cache/tree-checks-ok.json に「木のファイルの道と中身の sha256」(指紋) を書く。
 * 指紋の対象 = 木の置き場 (tree-checks-guard.cjs の TREE_DIRS) + recipe-guards.mjs --list-files の一覧。HEAD は控えとして書くだけ (commit だけでは止まらない)。
 * 見張り = .claude/hooks/tree-checks-guard.cjs (送る前に指紋を比べる。指紋の作り方はそこ 1 つ)。
 *   node scripts/tree-checks.mjs           … 回して印を書く (全部で 12 分ほど)
 *   KEY=<鍵> node scripts/tree-checks.mjs  … view G1 を絞る (使った KEY も印に書く)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOG = resolve(ROOT, "progress/tree-checks-run.log");
const guard = createRequire(import.meta.url)(join(ROOT, ".claude/hooks/tree-checks-guard.cjs"));

const say = (s) => {
  console.log(`[木の確かめ] ${s}`);
  mkdirSync(dirname(LOG), { recursive: true });
  appendFileSync(LOG, `${new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 19).replace("T", " ")} ${s}\n`);
};
const step = (name, args, env = process.env) => {
  const t = Date.now();
  const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: "inherit", windowsHide: true, env });
  if (r.status !== 0) { say(`${name} が落ちた (終わりの番号 ${r.status}) 止まり。印は書かない`); process.exit(r.status ?? 1); }
  say(`${name} 通過 ${Math.round((Date.now() - t) / 1000)} 秒`);
};

const t0 = Date.now();
const key = process.env.KEY || "";
say(`始め${key ? ` (KEY=${key})` : ""}`);
step("レシピ回し R-06b・R-06c・R-06d", [resolve(ROOT, "scripts/recipe-guards.mjs"), "--force-recipes"]);
step("枝の突き合わせ view G1", [resolve(ROOT, "node_modules/vitest/vitest.mjs"), "run", "-c", "scripts/sim-watch/branch/vitest.config.ts"]);

const files = execFileSync(process.execPath, [resolve(ROOT, "scripts/recipe-guards.mjs"), "--list-files"], { cwd: ROOT, encoding: "utf8", windowsHide: true })
  .split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const hash = guard.fingerprint(ROOT, [...guard.treeDirFiles(ROOT), ...files]);
const head = execFileSync("git", ["-C", ROOT, "rev-parse", "HEAD"], { encoding: "utf8", windowsHide: true }).trim();
mkdirSync(dirname(join(ROOT, guard.STAMP)), { recursive: true });
writeFileSync(join(ROOT, guard.STAMP), JSON.stringify({ at: new Date().toISOString(), head, key, hash, files }, null, 1) + "\n");
say(`印を書いた ${guard.STAMP} (指紋 ${hash.slice(0, 12)}・HEAD ${head.slice(0, 9)}・木の外の対象 ${files.length}) ${Math.round((Date.now() - t0) / 1000)} 秒 済み`);
