#!/usr/bin/env node
/**
 * check-css-force.mjs — 「直しは元の所で (上書きの紙を足さない)」(shared-ui U-54e) の見張り。締めるだけの形 (scripts/lint-hex-ratchet.mjs と同じ、1215-D-14 ④)。
 * 強さで押さえる書き方 `:root:root` と `!important` の数 (src の .css と .vue の <style>、コメントの中は数えない) を控え (scripts/check-css-force.baseline.json) に持ち、
 *   どちらかが控えより増えたら赤。減るのは通す (上書きを元の所へ畳めば減る)。
 *   node scripts/check-css-force.mjs [--root <dir>] [--check]   … 赤があれば終わりの値 1 (何も付けなくても同じ)
 *   node scripts/check-css-force.mjs --write   … 今の数が控え以下の物だけ控えを下げる (締める向きだけ)
 *   node scripts/check-css-force.mjs --init    … 控えが無い時だけ今の数で作る (上げる道は作らない)
 *   node scripts/check-css-force.mjs --list    … ファイルごとの数 (増えた所を探す時)
 * 控えを下げる (締める) のは印なしで commit できる形 (数が減るだけ)。上げるのは G-48 の印。
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TAG = "[上書きの強さ]";
const KINDS = { rootRoot: /:root:root/g, important: /!\s*important/gi };
const SKIP_DIR = /^(node_modules|dist|vendor)$/;
const argv = process.argv.slice(2);
const has = (k) => argv.includes(k);
const ri = argv.indexOf("--root");
const root = resolve(ri >= 0 ? argv[ri + 1] : join(dirname(fileURLToPath(import.meta.url)), ".."));
const BASE = join(root, "scripts", "check-css-force.baseline.json");

/** CSS の字 (コメントを抜いた物)。.vue は <style> の中だけ */
const cssOf = (f, text) => (f.endsWith(".vue") ? [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n") : text).replace(/\/\*[\s\S]*?\*\//g, "");
/** ファイル (root からの / 区切り) → { rootRoot, important } (0 の物は入れない) */
export function countForce(dir) {
  const out = {};
  const walk = (d) => {
    for (const n of readdirSync(join(dir, d))) {
      const rel = `${d}/${n}`, st = statSync(join(dir, rel));
      if (st.isDirectory()) { if (!SKIP_DIR.test(n)) walk(rel); continue; }
      if (!/\.(css|vue)$/.test(n)) continue;
      const css = cssOf(n, readFileSync(join(dir, rel), "utf8"));
      const c = Object.fromEntries(Object.entries(KINDS).map(([k, re]) => [k, (css.match(re) || []).length]));
      if (c.rootRoot || c.important) out[rel] = c;
    }
  };
  if (existsSync(join(dir, "src"))) walk("src");
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(join(root, "src"))) { console.log(`${TAG} 回らなかった: src が無い (${root})`); process.exit(2); }
  const files = countForce(root);
  const now = Object.fromEntries(Object.keys(KINDS).map((k) => [k, Object.values(files).reduce((s, c) => s + c[k], 0)]));
  if (has("--list")) { for (const [f, c] of Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1))) console.log(`${f}\t:root:root ${c.rootRoot}\t!important ${c.important}`); }
  if (has("--init")) {
    if (existsSync(BASE)) { console.log(`${TAG} 控えはもう在る (${BASE})。--init は控えが無い時だけ (上げる道は作らない)。締めるのは --write`); process.exit(1); }
    writeFileSync(BASE, JSON.stringify(now, null, 1) + "\n");
    console.log(`${TAG} 控えを作った (:root:root ${now.rootRoot}・!important ${now.important})`);
    process.exit(0);
  }
  if (!existsSync(BASE)) { console.log(`${TAG} 控え ${BASE} が無い (今 :root:root ${now.rootRoot}・!important ${now.important})。初めは --init`); process.exit(1); }
  let base;
  try { base = JSON.parse(readFileSync(BASE, "utf8")); } catch (e) { console.log(`${TAG} 回らなかった: 控えが読めない (${String(e.message).slice(0, 80)})`); process.exit(2); }
  if (Object.keys(KINDS).some((k) => typeof base?.[k] !== "number")) { console.log(`${TAG} 回らなかった: 控えの形が違う (rootRoot・important の数)`); process.exit(2); }
  const name = { rootRoot: ":root:root", important: "!important" };
  const stop = Object.keys(KINDS).filter((k) => now[k] > base[k]).map((k) => `${TAG} ${name[k]} が増えた: ${now[k]} か所 (控え ${base[k]})。見た目の直しは部品の元の CSS / class で (上書きの紙を足して強さで押さえない、U-54e)。場所は --list`);
  const down = Object.keys(KINDS).filter((k) => now[k] < base[k]);
  if (has("--write")) {
    // 締める向きだけ: 数ごとに小さい方
    writeFileSync(BASE, JSON.stringify(Object.fromEntries(Object.keys(KINDS).map((k) => [k, Math.min(base[k], now[k])])), null, 1) + "\n");
    console.log(`[知らせ] 上書きの強さの控えを締めた (${down.map((k) => `${name[k]} ${base[k]} → ${now[k]}`).join("・") || "変わり無し"}。一緒に commit する)`);
  } else if (down.length) console.log(`[知らせ] 上書きの強さが減った (${down.map((k) => `${name[k]} ${base[k]} → ${now[k]}`).join("・")})。node scripts/check-css-force.mjs --write で控えを締める (印なし)`);
  for (const l of stop) console.log(l);
  console.log(`${TAG} ${stop.length ? "×" : "○"} :root:root ${now.rootRoot} (控え ${base.rootRoot})・!important ${now.important} (控え ${base.important})`);
  process.exit(stop.length ? 1 : 0);
}
