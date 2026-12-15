#!/usr/bin/env node
/**
 * check-file-lines.mjs — 「コードは 1 ファイル 500 行まで」(README G-26d) の見張り。締めるだけの形 (scripts/lint-hex-ratchet.mjs と同じ、1215-D-14 ①)。
 * 今 500 行を超えているファイルは控え (scripts/check-file-lines.baseline.json) に行数つきで持ち、
 *   新しく 500 行を超えたファイル・控えの行数より増えたファイルがあれば赤。減るのは通す (500 行以下になったら控えから外す)。
 * 数える物: コードの置き場 (src・server・scripts・.claude/hooks・admin・tests) と根の設定 (vite・vitest の config) の ts・tsx・vue・mjs・cjs・js・css。
 * 除く物: 外から持ってきたコード (src/vendor)・作った物 (node_modules・dist・public など)・型の宣言 (.d.ts)。データ (json)・紙 (md) は拡張子で入らない。
 *   node scripts/check-file-lines.mjs [--root <dir>] [--check]   … 赤があれば終わりの値 1 (何も付けなくても同じ)
 *   node scripts/check-file-lines.mjs --write   … 締める向きだけ控えを書き直す (減った行数へ下げる・500 行以下と消えたファイルを外す)。増えた物・新しい物は書かない
 *   node scripts/check-file-lines.mjs --init    … 控えが無い時だけ今の数で作る (上げる道は作らない)
 * 控えを下げる (締める) のは印なしで commit できる形 (数が減る・鍵が減るだけ)。上げる・足すのは G-48 の印。
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LIMIT = 500;
const DIRS = ["src", "server", "scripts", ".claude/hooks", "admin", "tests"];
const EXT = /\.(ts|tsx|vue|mjs|cjs|js|css)$/;
const SKIP_DIR = /^(node_modules|dist|dist-web|dist-admin|\.git|\.wrangler|\.vite|progress|public|data-cache|coverage)$/;
const SKIP_FILE = /^src\/vendor\/|\.d\.ts$|\.min\.(js|css)$/;
const TAG = "[行数]";

const argv = process.argv.slice(2);
const has = (k) => argv.includes(k);
const ri = argv.indexOf("--root");
const root = resolve(ri >= 0 ? argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const BASE = join(root, "scripts", "check-file-lines.baseline.json");

/** コードのファイル (root からの / 区切り) → 行数 */
export function countLines(dir) {
  const out = {};
  const walk = (d) => {
    for (const n of readdirSync(join(dir, d))) {
      const rel = `${d}/${n}`, st = statSync(join(dir, rel));
      if (st.isDirectory()) { if (!SKIP_DIR.test(n)) walk(rel); continue; }
      if (!EXT.test(n) || SKIP_FILE.test(rel)) continue;
      const t = readFileSync(join(dir, rel), "utf8");
      out[rel] = t.length ? t.split("\n").length - (t.endsWith("\n") ? 1 : 0) : 0;
    }
  };
  for (const d of DIRS) if (existsSync(join(dir, d))) walk(d);
  for (const n of readdirSync(dir)) if (/^(vite|vitest)(\.[\w-]+)?\.config\.(ts|mjs|js)$/.test(n)) { const t = readFileSync(join(dir, n), "utf8"); out[n] = t.split("\n").length - (t.endsWith("\n") ? 1 : 0); }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!DIRS.some((d) => existsSync(join(root, d)))) { console.log(`${TAG} 回らなかった: コードの置き場が 1 つも無い (${root})`); process.exit(2); }
  const now = countLines(root);
  const over = Object.fromEntries(Object.entries(now).filter(([, n]) => n > LIMIT).sort(([a], [b]) => (a < b ? -1 : 1)));
  if (has("--init")) {
    if (existsSync(BASE)) { console.log(`${TAG} 控えはもう在る (${BASE})。--init は控えが無い時だけ (上げる道は作らない)。締めるのは --write`); process.exit(1); }
    writeFileSync(BASE, JSON.stringify({ limit: LIMIT, files: over }, null, 1) + "\n");
    console.log(`${TAG} 控えを作った (${Object.keys(over).length} ファイル)`);
    process.exit(0);
  }
  if (!existsSync(BASE)) { console.log(`${TAG} 控え ${BASE} が無い (今 ${LIMIT} 行を超えるファイル ${Object.keys(over).length})。初めは --init`); process.exit(1); }
  let base;
  try { base = JSON.parse(readFileSync(BASE, "utf8")); } catch (e) { console.log(`${TAG} 回らなかった: 控えが読めない (${String(e.message).slice(0, 80)})`); process.exit(2); }
  const was = base.files;
  if (base.limit !== LIMIT || !was || typeof was !== "object" || Array.isArray(was) || Object.values(was).some((n) => typeof n !== "number")) { console.log(`${TAG} 回らなかった: 控えの形が違う (limit ${LIMIT}・files = ファイル → 行数)`); process.exit(2); }
  const stop = [], down = [];
  for (const [f, n] of Object.entries(over)) {
    if (!(f in was)) stop.push(`${TAG} ${f} が新しく ${LIMIT} 行を超えた (${n} 行)。部品のファイルに分ける (G-26d)`);
    else if (n > was[f]) stop.push(`${TAG} ${f} が控えより増えた (${was[f]} → ${n} 行)。${LIMIT} 行を超えているファイルは増やさない。足す分は別のファイルに分ける (G-26d)`);
    else if (n < was[f]) down.push(f);
  }
  const gone = Object.keys(was).filter((f) => !(f in over));
  if (has("--write")) {
    // 締める向きだけ: 控えにある物を、今の行数 (小さい方) に下げる・500 行以下と消えた物を外す。新しい物・増えた物は書かない
    const next = Object.fromEntries(Object.entries(was).filter(([f]) => f in over).map(([f, n]) => [f, Math.min(n, over[f])]));
    writeFileSync(BASE, JSON.stringify({ limit: LIMIT, files: next }, null, 1) + "\n");
    console.log(`[知らせ] 行数の控えを締めた (下げた ${down.length}・外した ${gone.length}。一緒に commit する)`);
  } else if (down.length || gone.length) console.log(`[知らせ] 行数が減った (下がった ${down.length}・${LIMIT} 行以下か消えた ${gone.length})。node scripts/check-file-lines.mjs --write で控えを締める (印なし)`);
  for (const l of stop) console.log(l);
  console.log(stop.length ? `${TAG} × ${stop.length} 件 (${LIMIT} 行を超えるファイル ${Object.keys(over).length}・控え ${Object.keys(was).length})` : `${TAG} ○ ${LIMIT} 行を超えるファイル ${Object.keys(over).length} (控え ${Object.keys(was).length})`);
  process.exit(stop.length ? 1 : 0);
}
