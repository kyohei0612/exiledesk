#!/usr/bin/env node
/**
 * lint-hex-ratchet.mjs — 生の色 (hex) の見張り scripts/lint-hex.mjs (shared-ui「生 hex は style.css だけ」、pnpm lint:hex) を main 全体の見張り (check-all) で効かせる口
 * (12-10 監査の直し B11、監査部長 2 代目。オーナー 12-10「できるだけ少数精鋭がいい」= 効かない見張りはつなぐか消す)。
 * 今は 590 か所の古い違反があり、そのままつなぐと毎回赤 = 誰も見ない。ここは数が控え (scripts/lint-hex.baseline.json) より増えたら赤、減ったら知らせ (控えを下げる)。
 * 見る決まり = shared-ui U-46 (生の色は控えから減らすだけ)。地図はここの行の名前で「見張りあり」に数える (1215-D-6)。
 * 控えを下げる (締める) のは印なしで commit できる (commit-index.cjs の TIGHT_ONLY)。上げるのは G-48 の印。
 *   node scripts/lint-hex-ratchet.mjs [--root <dir>] [--write]   … --write = 今の数が控え以下なら控えに書く
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const ri = argv.indexOf("--root");
const root = resolve(ri >= 0 ? argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const BASE = join(root, "scripts", "lint-hex.baseline.json");
const r = spawnSync(process.execPath, [join(root, "scripts", "lint-hex.mjs")], { cwd: root, encoding: "utf8", windowsHide: true, env: { ...process.env, LINT_HEX_STRICT: "0" } });
const m = `${r.stdout || ""}\n${r.stderr || ""}`.match(/(\d+) violations? found/);
const n = m ? Number(m[1]) : /no violations|0 violations/i.test(`${r.stdout}${r.stderr}`) || (r.status === 0 && !m) ? 0 : null;
if (n === null) { console.log(`[lint:hex] 回らなかった (終わりの値 ${r.status}): ${String(r.stderr || r.stdout).split(/\r?\n/).filter(Boolean).pop()?.slice(0, 120)}`); process.exit(2); }
const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")).violations : null;
if (base === null) { console.log(`[lint:hex] 控え ${BASE} が無い (今の数 ${n})`); process.exit(1); }
if (n > base) { console.log(`[lint:hex] 生の色が増えた: ${n} か所 (控え ${base})。色は --exile-color-* の札で (style.css だけが生の色を持つ)`); process.exit(1); }
if (n < base) {
  if (argv.includes("--write")) { writeFileSync(BASE, JSON.stringify({ violations: n }, null, 1) + "\n"); console.log(`[知らせ] lint:hex の控えを ${base} → ${n} に下げた`); }
  else console.log(`[知らせ] lint:hex が ${base} → ${n} に減った。node scripts/lint-hex-ratchet.mjs --write で控えを下げる (印なし)`);
}
console.log(`[lint:hex] ○ ${n} か所 (控え ${base})`);
