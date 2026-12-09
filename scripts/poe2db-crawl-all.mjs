#!/usr/bin/env node
/**
 * poe2db-crawl-all.mjs — poe2db を取る → 前と比べる → エミュのデータと突き合わせる を 1 本で回す (2026-12-09)
 *
 *   pnpm poe2db:crawl                     (今日の日付。既にある頁は取らない = 途中で止まっても続きから)
 *   pnpm poe2db:crawl -- --date 2026-12-09 --prev 2026-12-08 --refresh
 *
 * 区切り:
 *   1. scripts/poe2db-crawl.mjs        一覧から辿って品の頁を取る (カレンシー・お告げ・エッセンス・ルーン / 遺産・感情・新しい版)
 *   2. scripts/audit-poe2db.mjs        部位の頁 (MOD の置き場・ベース) を jp・us で取って置き場を照らす → poe2db-audit[-us]-<日付>.json
 *   3. scripts/audit-poe2db-mods.mjs   MOD の段・数値・重みの照らし (--check、控えに無い食い違いで exit 1)
 *   4. scripts/poe2db-crawl-diff.mjs   前の写しとの差 → poe2db-crawl-<日付>/diff.json・diff.md
 *   5. scripts/poe2db-crawl-match.mjs  エミュのデータとの突き合わせ → poe2db-crawl-<日付>/match.json・match.md
 * 区切りごとの 1 行は progress/poe2db-crawl-run.log、各台本の出力は data-cache/poe2db-crawl-<日付>/logs/。
 * 1 頁ごとに 1.2 秒あける (--wait で変える)。src は書き換えない。
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { argOf } from "./_poe2db-common.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATE = argOf("date", new Date().toLocaleDateString("sv-SE")) // 手元 (日本) の日付;
const PREV = argOf("prev", "");
const WAIT = argOf("wait", "1200");
const REFRESH = process.argv.includes("--refresh");
const LOG = resolve(ROOT, "progress/poe2db-crawl-run.log");
const LOGS = resolve(ROOT, `data-cache/poe2db-crawl-${DATE}/logs`);
mkdirSync(LOGS, { recursive: true });
mkdirSync(dirname(LOG), { recursive: true });
const say = (s) => { const line = `${new Date().toTimeString().slice(0, 8)} ${s}`; console.log(line); writeFileSync(LOG, line + "\n", { flag: "a" }); };
const lastLine = (s) => String(s ?? "").trim().split("\n").filter(Boolean).at(-1)?.slice(0, 200) ?? "";

function step(name, script, args) {
  say(`${name} 始め`);
  const r = spawnSync(process.execPath, [resolve(ROOT, script), ...args], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
  writeFileSync(resolve(LOGS, `${name}.log`), (r.stdout ?? "") + (r.stderr ? `\n--- stderr\n${r.stderr}` : ""));
  say(`${name} 終わり exit ${r.status} | ${lastLine(r.stdout) || lastLine(r.stderr)}`);
  return r.status;
}

say(`poe2db:crawl ${DATE} 始め${PREV ? ` (前 = ${PREV})` : ""}`);
step("1-crawl", "scripts/poe2db-crawl.mjs", ["--date", DATE, "--wait", WAIT, "--log", LOG, ...(REFRESH ? ["--refresh"] : [])]);
step("2-pool-jp", "scripts/audit-poe2db.mjs", ["--cache", `data-cache/poe2db-pages-${DATE}`, "--out", `data-cache/poe2db-audit-${DATE}.json`, "--wait", WAIT, ...(REFRESH ? ["--refresh"] : [])]);
step("2-pool-us", "scripts/audit-poe2db.mjs", ["--us", "--cache", `data-cache/poe2db-pages-us-${DATE}`, "--out", `data-cache/poe2db-audit-us-${DATE}.json`, "--wait", WAIT, ...(REFRESH ? ["--refresh"] : [])]);
step("3-mods-check", "scripts/audit-poe2db-mods.mjs", ["--check", "--cache", `data-cache/poe2db-pages-${DATE}`, "--out", `data-cache/poe2db-crawl-${DATE}/mod-audit.json`]);
step("4-diff", "scripts/poe2db-crawl-diff.mjs", ["--date", DATE, ...(PREV ? ["--prev", PREV] : [])]);
step("5-match", "scripts/poe2db-crawl-match.mjs", ["--date", DATE]);
say(`poe2db:crawl ${DATE} 済み → data-cache/poe2db-crawl-${DATE}/ (manifest.json・diff.md・match.md)`);
